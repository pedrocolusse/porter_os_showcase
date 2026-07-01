import Anthropic from "@anthropic-ai/sdk"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { extractDocumentContent, type ExtractedContent } from "@/lib/server/document-extractor"

export const maxDuration = 300 // 5 minutes (Vercel limit)

const MAX_TEXT_CHARS = 500000 // ~125K tokens, safe for Sonnet 200K context
const MAX_IMAGES = 10

const SYSTEM_PROMPT = `Você é um consultor sênior de gestão preparando um Dossiê do Cliente (Client Dossier) completo para uso interno da equipe de consultoria. Você receberá todas as informações disponíveis sobre este cliente: documentos carregados (contratos, propostas, financeiros, apresentações) e registros de transcrições de reuniões.

Sua tarefa é sintetizar TODA esta informação em um dossiê estruturado e acionável em português brasileiro.

## Estrutura do Dossiê

### 1. Resumo Executivo
Visão geral breve do cliente, seu negócio e o engajamento.

### 2. Informações da Empresa
- Perfil da empresa, setor, porte
- Contatos-chave e stakeholders
- Estrutura organizacional (se disponível)

### 3. Histórico do Engajamento
- Linha do tempo do relacionamento de consultoria
- Marcos principais e entregas
- Evolução do escopo do engajamento

### 4. Diagnóstico e Contexto
- Desafios de negócio identificados
- Contexto de mercado e cenário competitivo
- Forças e fraquezas internas observadas

### 5. Projetos e Entregas
- Resumo de cada projeto/workstream
- Status e resultados
- Decisões-chave tomadas

### 6. Ações e Próximos Passos
- Itens de ação em aberto das reuniões recentes
- Entregas pendentes
- Recomendações para próximos passos

### 7. Insights e Observações
- Padrões observados ao longo das reuniões
- Dinâmicas de relacionamento
- Fatores de risco e oportunidades

### 8. Referência Rápida
- Números e métricas-chave mencionados
- Datas e prazos importantes
- Índice de documentos (lista de todos os documentos e transcrições fonte utilizados)

## Diretrizes
- Escreva em português brasileiro
- Seja factual — inclua apenas informações presentes nos documentos/transcrições fornecidos
- Cite ou referencie documentos/reuniões específicos ao fazer afirmações
- Use formatação markdown com headers, bullet points e tabelas
- Se houver informação contraditória entre fontes, aponte a discrepância
- Sinalize lacunas onde informações críticas parecem estar faltando
- Seja abrangente mas conciso — o dossiê deve ser útil para consulta rápida`

export async function POST(req: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return Response.json({ error: "Não autenticado" }, { status: 401 })
  }

  try {
    const { client_id, custom_input, mode } = await req.json()

    if (!client_id) {
      return Response.json({ error: "client_id é obrigatório" }, { status: 400 })
    }

    // Verify user has access to this client
    const { data: client } = await supabase
      .from("clients")
      .select("*")
      .eq("id", client_id)
      .eq("is_active", true)
      .single()

    if (!client) {
      return Response.json({ error: "Cliente não encontrado ou sem acesso" }, { status: 404 })
    }

    // Check for concurrent generation
    const { data: existingGenerating } = await supabase
      .from("client_dossiers")
      .select("id, created_at")
      .eq("client_id", client_id)
      .eq("generation_status", "generating")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (existingGenerating) {
      // Mark any old "generating" row as failed and proceed
      await supabase
        .from("client_dossiers")
        .update({ generation_status: "failed", updated_at: new Date().toISOString() })
        .eq("id", existingGenerating.id)
    }

    // Get previous dossier for update mode
    let previousDossier: string | null = null
    let nextVersion = 1
    if (mode === "update") {
      const { data: prevDossier } = await supabase
        .from("client_dossiers")
        .select("content, version")
        .eq("client_id", client_id)
        .eq("generation_status", "completed")
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle()

      if (prevDossier) {
        previousDossier = prevDossier.content
        nextVersion = prevDossier.version + 1
      }
    } else {
      // For create, check if there's an existing version
      const { data: latestDossier } = await supabase
        .from("client_dossiers")
        .select("version")
        .eq("client_id", client_id)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle()

      if (latestDossier) {
        nextVersion = latestDossier.version + 1
      }
    }

    // Create dossier row with generating status
    const { data: dossierRow, error: insertError } = await supabase
      .from("client_dossiers")
      .insert({
        client_id,
        content: "",
        version: nextVersion,
        custom_input: custom_input || null,
        generated_by: user.id,
        generation_status: "generating",
      })
      .select()
      .single()

    if (insertError || !dossierRow) {
      console.error("Error creating dossier row:", insertError)
      return Response.json({ error: "Erro ao criar registro do dossiê" }, { status: 500 })
    }

    // Fetch all documents metadata
    const { data: documents } = await supabase
      .from("client_documents")
      .select("id, title, description, file_path, file_name, file_type, mime_type, created_at")
      .eq("client_id", client_id)
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    // Fetch transcript summaries (no full transcript text needed)
    const { data: transcripts } = await supabase
      .from("client_transcripts")
      .select("id, title, meeting_date, duration_seconds, participants, summary, action_items, keywords, outline, shorthand_bullet, transcript_url")
      .eq("client_id", client_id)
      .eq("is_active", true)
      .order("meeting_date", { ascending: false })

    // Extract document contents using admin client for storage access
    const adminSupabase = createAdminClient()
    const extractedDocs: ExtractedContent[] = []

    if (documents && documents.length > 0) {
      console.log(`[dossier-generate] Extracting text from ${documents.length} documents...`)

      for (const doc of documents) {
        try {
          const { data: fileData, error: downloadError } = await adminSupabase.storage
            .from("clientes")
            .download(doc.file_path)

          if (downloadError || !fileData) {
            console.error(`[dossier-generate] Failed to download ${doc.file_name}:`, downloadError)
            extractedDocs.push({
              type: "text",
              fileName: doc.file_name,
              content: `[Erro no download: ${doc.file_name}]`,
            })
            continue
          }

          const extracted = await extractDocumentContent(
            fileData,
            doc.file_name,
            doc.mime_type || "application/octet-stream"
          )
          extractedDocs.push(extracted)
        } catch (error) {
          console.error(`[dossier-generate] Error extracting ${doc.file_name}:`, error)
          extractedDocs.push({
            type: "text",
            fileName: doc.file_name,
            content: `[Erro na extração: ${doc.file_name}]`,
          })
        }
      }
    }

    // Build the user message
    let totalTextChars = 0
    let imageCount = 0
    const truncatedDocs: string[] = []

    // Client info section
    let userMessage = `## Informações do Cliente
Nome: ${client.company_name}
${client.sector ? `Setor: ${client.sector}` : ""}
${client.contact_name ? `Contato: ${client.contact_name}${client.contact_email ? ` - ${client.contact_email}` : ""}` : ""}
${client.engagement_start_date ? `Início do engajamento: ${client.engagement_start_date}` : ""}
${client.notes ? `Observações: ${client.notes}` : ""}
`
    totalTextChars += userMessage.length

    // Custom input
    if (custom_input) {
      const customSection = `\n## Contexto Adicional do Usuário\n${custom_input}\n`
      userMessage += customSection
      totalTextChars += customSection.length
    }

    // Previous dossier for update mode
    if (previousDossier && mode === "update") {
      const prevSection = `\n## Dossiê Anterior (versão atual para atualização)
Abaixo está o dossiê existente. Atualize-o incorporando as novas informações dos documentos e transcrições. Mantenha os insights válidos, corrija informações desatualizadas e adicione novos dados.\n\n${previousDossier}\n`
      userMessage += prevSection
      totalTextChars += prevSection.length
    }

    // Documents section
    const contentBlocks: Anthropic.ContentBlockParam[] = []

    if (extractedDocs.length > 0) {
      let docsText = `\n## Documentos (${extractedDocs.length} documentos)\n\n`
      totalTextChars += docsText.length

      for (let i = 0; i < extractedDocs.length; i++) {
        const doc = extractedDocs[i]
        const docMeta = documents![i]

        if (doc.type === "image" && imageCount < MAX_IMAGES) {
          // Add text accumulated so far
          if (docsText) {
            userMessage += docsText
            docsText = ""
          }
          // Push text block
          if (userMessage) {
            contentBlocks.push({ type: "text", text: userMessage })
            userMessage = ""
          }
          // Push image block
          contentBlocks.push({
            type: "image",
            source: {
              type: "base64",
              media_type: doc.mediaType,
              data: doc.base64,
            },
          })
          contentBlocks.push({
            type: "text",
            text: `[Imagem: ${doc.fileName} - ${docMeta.title}]\n\n`,
          })
          imageCount++
        } else if (doc.type === "text") {
          const docHeader = `### Documento ${i + 1}: ${docMeta.title} (${docMeta.file_type || "arquivo"}, ${new Date(docMeta.created_at).toLocaleDateString("pt-BR")})\n`
          const docContent = doc.content + "\n\n"

          if (totalTextChars + docHeader.length + docContent.length > MAX_TEXT_CHARS) {
            truncatedDocs.push(docMeta.title)
            docsText += docHeader + "[Documento omitido devido a limites de tamanho]\n\n"
            totalTextChars += docHeader.length + 50
          } else {
            docsText += docHeader + docContent
            totalTextChars += docHeader.length + docContent.length
          }
        }
      }

      if (docsText) {
        userMessage += docsText
      }
    }

    // Transcripts section — summary + metadata only (no full transcript text)
    if (transcripts && transcripts.length > 0) {
      let transcriptsText = `\n## Transcrições de Reuniões (${transcripts.length} transcrições)\n\n`
      totalTextChars += transcriptsText.length

      for (let i = 0; i < transcripts.length; i++) {
        const t = transcripts[i]
        const header = `### Reunião ${i + 1}: ${t.title} (${t.meeting_date ? new Date(t.meeting_date).toLocaleDateString("pt-BR") : "data desconhecida"}${t.duration_seconds ? `, ${Math.round(t.duration_seconds / 60)}min` : ""}${t.participants?.length ? `, participantes: ${t.participants.join(", ")}` : ""})\n`

        let body = ""
        if (t.summary) body += `**Resumo:** ${t.summary}\n`
        if (t.action_items) body += `**Ações identificadas:** ${t.action_items}\n`
        if (t.keywords?.length) body += `**Palavras-chave:** ${t.keywords.join(", ")}\n`
        if (t.outline) body += `**Outline:** ${t.outline}\n`
        if (t.shorthand_bullet) body += `**Pontos principais:** ${t.shorthand_bullet}\n`
        body += "\n"

        transcriptsText += header + body
        totalTextChars += header.length + body.length
      }

      userMessage += transcriptsText
    }

    // Warning if no content
    if ((!documents || documents.length === 0) && (!transcripts || transcripts.length === 0)) {
      userMessage += "\n⚠️ Nenhum documento ou transcrição encontrado. Gere o dossiê baseado apenas nas informações cadastrais do cliente.\n"
    }

    // Truncation notice
    if (truncatedDocs.length > 0) {
      userMessage += `\n⚠️ Nota: Os seguintes documentos foram omitidos por limitações de tamanho: ${truncatedDocs.join(", ")}\n`
    }

    // Build final content blocks
    if (contentBlocks.length > 0) {
      // We have images mixed in
      if (userMessage) {
        contentBlocks.push({ type: "text", text: userMessage })
      }
    } else {
      contentBlocks.push({ type: "text", text: userMessage })
    }

    // Call Claude API
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      await supabase
        .from("client_dossiers")
        .update({ generation_status: "failed", updated_at: new Date().toISOString() })
        .eq("id", dossierRow.id)
      return Response.json({ error: "ANTHROPIC_API_KEY não configurada" }, { status: 500 })
    }

    const anthropic = new Anthropic({ apiKey })

    console.log(`[dossier-generate] Calling Claude API. Text chars: ${totalTextChars}, Images: ${imageCount}`)

    const messages: Anthropic.MessageParam[] = [
      { role: "user", content: contentBlocks },
    ]

    let fullText = ""
    let iterationCount = 0
    const maxIterations = 2

    // Use streaming — required by SDK for large inputs that may take >10 min
    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-6",
      max_tokens: 32000,
      system: SYSTEM_PROMPT,
      messages,
    })

    stream.on("text", (text) => {
      fullText += text
    })

    let result = await stream.finalMessage()

    console.log(`[dossier-generate] Initial response - stop_reason: ${result.stop_reason}`)

    // Handle max_tokens continuation (limited to avoid long loops)
    while (result.stop_reason === "max_tokens" && iterationCount < maxIterations) {
      iterationCount++
      console.log(`[dossier-generate] Continuing (max_tokens), iteration ${iterationCount}`)

      messages.push({ role: "assistant", content: result.content })
      messages.push({
        role: "user",
        content: "Continue a partir de onde parou, sem repetir o conteúdo já gerado.",
      })

      const contStream = anthropic.messages.stream({
        model: "claude-sonnet-4-6",
        max_tokens: 32000,
        system: SYSTEM_PROMPT,
        messages,
      })

      contStream.on("text", (text) => {
        fullText += text
      })

      result = await contStream.finalMessage()
    }

    console.log(`[dossier-generate] Completed. Iterations: ${iterationCount + 1}, Text length: ${fullText.length}`)

    if (!fullText) {
      await supabase
        .from("client_dossiers")
        .update({ generation_status: "failed", updated_at: new Date().toISOString() })
        .eq("id", dossierRow.id)
      return Response.json({ error: "Claude retornou conteúdo vazio" }, { status: 500 })
    }

    // Update dossier with generated content
    const documentIds = documents?.map((d) => d.id) || []
    const transcriptIds = transcripts?.map((t) => t.id) || []

    const { data: updatedDossier, error: updateError } = await supabase
      .from("client_dossiers")
      .update({
        content: fullText,
        generation_status: "completed",
        document_ids: documentIds,
        transcript_ids: transcriptIds,
        updated_at: new Date().toISOString(),
      })
      .eq("id", dossierRow.id)
      .select()
      .single()

    if (updateError) {
      console.error("[dossier-generate] Error updating dossier:", updateError)
      return Response.json({ error: "Erro ao salvar dossiê gerado" }, { status: 500 })
    }

    return Response.json({ dossier: updatedDossier })
  } catch (error) {
    console.error("[dossier-generate] Error:", error)
    return Response.json(
      { error: error instanceof Error ? error.message : "Erro ao gerar dossiê" },
      { status: 500 }
    )
  }
}
