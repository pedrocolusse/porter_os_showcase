import Anthropic from "@anthropic-ai/sdk"
import { createClient } from "@/lib/supabase/server"

export const maxDuration = 300 // 5 minutes (Vercel Hobby plan limit)

export async function POST(req: Request) {
  // Check authentication first
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.json(
      { error: "Não autenticado. Faça login para usar esta ferramenta." },
      { status: 401 }
    )
  }

  try {
    const formData = await req.formData()
    const setor = formData.get("setor") as string
    const nicho = formData.get("nicho") as string
    const modelo = formData.get("modelo") as string
    const produtoPrincipal = formData.get("produtoPrincipal") as string
    const publicoAlvo = formData.get("publicoAlvo") as string
    const geografia = formData.get("geografia") as string
    const descricaoAdicional = formData.get("descricaoAdicional") as string
    const concorrentesDiretos = formData.get("concorrentesDiretos") as string
    const concorrentesIndiretos = formData.get("concorrentesIndiretos") as string
    const pdfContent = formData.get("pdfContent") as string

    if (!setor || !nicho || !modelo || !produtoPrincipal || !publicoAlvo || !geografia) {
      return Response.json({ error: "Todos os campos obrigatórios devem ser preenchidos" }, { status: 400 })
    }

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return Response.json(
        { error: "ANTHROPIC_API_KEY não configurada. Adicione na seção Vars." },
        { status: 500 },
      )
    }

    const client = new Anthropic({ apiKey })

    const prompt = `# PESQUISA DE MERCADO EMPRESARIAL ESTRUTURADA

## DADOS DA EMPRESA

**Setor:** ${setor}
**Nicho:** ${nicho}
**Modelo:** ${modelo}
**Produto principal:** ${produtoPrincipal}
**Público-alvo:** ${publicoAlvo}
**Geografia:** ${geografia}

${pdfContent ? `**Documento fornecido:**\n${pdfContent}\n` : ""}
${descricaoAdicional ? `**Descrição Adicional da Empresa:**\n${descricaoAdicional}\n` : ""}
**Concorrentes diretos:** ${concorrentesDiretos || "Não informado"}
**Concorrentes indiretos:** ${concorrentesIndiretos || "Não informado"}

---

## ESTRUTURA OBRIGATÓRIA DE RETORNO DA PESQUISA

### 1. SÍNTESE EXECUTIVA

**Mercado:**
- Tamanho total e do nicho (R$ + CAGR)
- Estágio: nascente/crescimento/maduro/declínio
- Taxa de penetração atual

**Competição:**
- Total de players mapeados (diretos + indiretos)
- Top 5 competidores
- Fragmentação: alto/médio/baixo

**Cliente:**
- Principal job-to-be-done
- Faixa de preço praticada (mín-máx)
- Ciclo de venda típico

**Tendência mais relevante:**
[Apresente as tendências com maior impacto nos próximos anos]
[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]

---

### 2. MAPA COMPETITIVO

**Tabela Competitiva:**

| Empresa | Posicionamento | Preço (R$/ano) | Público | Diferencial-chave |
|---------|----------------|----------------|---------|-------------------|
[Preencher com dados reais do mercado]

**Faixas de Preço:**

| Categoria | Ticket/ano | Players (top 3) | % Mercado |
|-----------|------------|-----------------|-----------|
| Premium | >R$[X] | | ~% |
| Médio | R$[X]-[Y] | | ~% |
| Econômico | <R$[Y] | | ~% |

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]

---

### 3. SIZING DO MERCADO

**Setor Amplo:**
- Tamanho total (R$ e CAGR últimos 3 anos)
- Projeção próximos 3-5 anos
- Principais drivers de crescimento

**Nicho Específico:**
- Tamanho do nicho (R$ e % do mercado total)
- Taxa de crescimento vs. setor amplo
- Penetração atual estimada

**Segmentação:**

Tabela comparativa por segmentos relevantes:

| Segmento | Tamanho | Crescimento | Ticket Médio | Margem Típica |
|----------|---------|-------------|--------------|---------------|
[Preencher com análise de segmentos geográficos, demográficos, psicográficos, comportamentais, etc.]

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]

---

### 4. DINÂMICA COMPETITIVA

**Concentração de Mercado:**
- Market share dos top 5 players
- Número estimado de competidores ativos
- Nível de concentração (alto/médio/baixo)

**Posicionamento Concorrentes:**

| Empresa | Proposta Valor | Preço | Público-Alvo | Diferencial |
|---------|----------------|-------|--------------|-------------|
[Analisar os principais concorrentes]

**Barreiras de Entrada/Saída:**
- Principais barreiras: [listar e classificar por intensidade]
- Movimentos recentes: fusões, novos entrantes, exits

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]
---

### 5. COMPORTAMENTO DO CLIENTE

**Perfil e Necessidades:**
- Jobs-to-be-done principais
- Atributos de valor / Critérios de decisão (ranqueados)
- Jornada de compra típica (duração, etapas)

**Precificação:**
- Faixa de preço praticada no nicho
- Modelo de precificação dominante
- Sensibilidade a preço (alta/média/baixa)

**Padrões de Consumo:**
- Sazonalidade (se houver)
- Frequência de compra/renovação
- Ticket médio e LTV estimado

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]
---

### 6. TENDÊNCIAS (3-5 anos)

**Macrotendências:**
- Tecnológicas
- Regulatórias
- Comportamentais

**Sinais de Mudança:**
- Canais: [migração entre canais]
- Proposta de valor: [shifts no que é valorizado]
- Modelo de negócio: [novos modelos emergentes]

**Ameaças Potenciais:**
- Substitutos indiretos
- Desintermediação
- Consolidação

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]
---

### 7. OPORTUNIDADES IDENTIFICADAS

Ranquear por atratividade (1-5):

| Oportunidade | Tamanho | Competição | Fit com Empresa | Score |
|--------------|---------|------------|-----------------|-------|
[Identificar e ranquear 3-5 oportunidades principais]

Para cada oportunidade top 3, detalhar:

**#[N]: [Nome da oportunidade]**
- **Tamanho:** R$[X] | [Y] empresas potenciais | Ticket: R$[Z]/ano
- **Competição:** Alta/Média/Baixa | Principais players: [X]
- **Gap identificado:** [o que não está sendo atendido]
- **Principal risco:** [1 risco crítico]

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]
---

### 8. AMEAÇAS CRÍTICAS (Próximos 12 meses)

| Ameaça | Probabilidade | Impacto | Ação Recomendada |
|--------|---------------|---------|------------------|
[Incluir: consolidação, entrada de big tech, mudança regulatória, disrupção tecnológica]

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]
---

### 9. DADOS-CHAVE

**Sizing:**
- Mercado total: R$[X] | CAGR: [Y%]
- Nicho específico: R$[Z] ([W]% do total)
- Projeção 3 anos: R$[X]

**Cliente:**
- Jornada de compra: [X] dias/meses
- Critérios de decisão: [top 3, ranqueados]
- LTV médio: R$[X] | CAC típico: R$[Y]

**Tendências (3-5 anos):**
[Tendência + implicação]

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]
---

### 10. NÍVEL DE CONFIANÇA

| Área | Confiança | Justificativa |
|------|-----------|---------------|
| Sizing | 🟢/🟡/🔴 | |
| Competição | 🟢/🟡/🔴 | |
| Pricing | 🟢/🟡/🔴 | |
| Tendências | 🟢/🟡/🔴 | |

**Limitações:** [2-3 principais gaps desta pesquisa]
**Aprofundar:** [1-2 áreas que precisam pesquisa adicional]

[Apresente as fontes utilizadas para todos os dados quantitativos e qualitativos]
---

## REQUISITOS METODOLÓGICOS

### Descoberta de Concorrentes (executar ANTES de preencher seções competitivas):

**Fase 1 - Busca Ampla (5-7 pesquisas):**
- "${nicho} Brasil empresas"
- "soluções ${nicho} SaaS Brasil"
- "top ${setor} startups Brasil 2024"
- "${setor} tecnologia líderes mercado"
- "alternativas ${produtoPrincipal}"

**Fase 2 - Validação Cruzada:**
- Verificar G2/Capterra para alternativas listadas
- Checar funding rounds e acquisitions no setor

**Fase 3 - Long Tail:**
- Players regionais específicos
- Soluções verticalizadas por indústria
- Micro-SaaS especializados

**Meta:** Mapear entre 5 e 15 concorrentes diretos + entre 2 e 10 indiretos

### Fontes (citar sempre)
**Prioridade 1:** Consultorias (McKinsey, BCG, Bain, Gartner), Associações setoriais, Dados governamentais e dados abertos de empresas de capital aberto (Relatórios anuais, relação com investidores)
**Prioridade 2:** Imprensa especializada (Valor, Bloomberg, publicações acadêmicas)
**Prioridade 3:** Análises de analistas financeiros, relatórios de empresas públicas

### Tratamento de Dados
- Se houver divergência entre fontes: apresentar intervalo e indicar fonte mais conservadora
- Dados indisponíveis: indicar claramente e sugerir proxies
- Estimativas: explicitar metodologia e nível de confiança

### Formatação
- Usar tabelas markdown para dados comparativos
- Destacar números-chave em **negrito**
- Incluir sempre: valor + período + fonte entre [colchetes]
- Sinalizar com ⚠️ dados com baixa confiabilidade

---

## VALIDAÇÕES FINAIS

Antes de entregar, verificar:
- [ ] Todos os números têm fonte citada?
- [ ] Há distinção clara entre setor amplo e nicho?
- [ ] As comparações são entre segmentos equivalentes?
- [ ] Existem pelo menos 3 insights acionáveis?
- [ ] As oportunidades e ameaças estão priorizadas?

---

**IMPORTANTE:**
- Use markdown com tabelas, **negrito**, e listas bem formatadas
- Seja específico e prático com dados reais do mercado brasileiro
- Cite fontes para todos os números e estatísticas
- Foque em insights acionáveis e estratégicos`

    console.log("[analise-mercado] Starting Claude API call with web search enabled...")

    // Web search tool configuration
    const webSearchTool = {
      type: "web_search_20250305",
      name: "web_search",
      max_uses: 15, // Allow up to 15 searches for comprehensive market research
    } as const

    // Messages array for multi-turn handling
    const messages: Anthropic.MessageParam[] = [
      {
        role: "user",
        content: prompt,
      },
    ]

    // Accumulate all text across multiple responses
    let fullText = ""
    let totalWebSearches = 0
    let iterationCount = 0
    const maxIterations = 10 // Safety limit

    // Initial API call with web search tool
    let result = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 16000,
      tools: [webSearchTool],
      messages,
    })

    console.log("[analise-mercado] Initial response - stop_reason:", result.stop_reason)
    console.log("[analise-mercado] Web searches used:", result.usage?.server_tool_use?.web_search_requests || 0)
    totalWebSearches += result.usage?.server_tool_use?.web_search_requests || 0

    // Extract text from this response
    for (const block of result.content) {
      if (block.type === "text") {
        fullText += block.text
      }
    }

    // Handle pause_turn and max_tokens - continue to get complete response
    while ((result.stop_reason === "pause_turn" || result.stop_reason === "max_tokens") && iterationCount < maxIterations) {
      iterationCount++
      console.log(`[analise-mercado] Response incomplete (${result.stop_reason}), continuing... (iteration ${iterationCount})`)

      // Add assistant's partial response to messages
      messages.push({
        role: "assistant",
        content: result.content,
      })

      // Add continuation prompt for max_tokens case
      if (result.stop_reason === "max_tokens") {
        messages.push({
          role: "user",
          content: "Continue a partir de onde parou, sem repetir o conteúdo já gerado.",
        })
      }

      // Continue the conversation
      result = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 16000,
        tools: [webSearchTool],
        messages,
      })

      console.log(`[analise-mercado] Continuation ${iterationCount} - stop_reason:`, result.stop_reason)
      totalWebSearches += result.usage?.server_tool_use?.web_search_requests || 0

      // Extract text from this response and append
      for (const block of result.content) {
        if (block.type === "text") {
          fullText += block.text
        }
      }
    }

    console.log("[analise-mercado] Claude API call completed successfully")
    console.log("[analise-mercado] Total iterations:", iterationCount + 1)
    console.log("[analise-mercado] Total text length:", fullText.length)

    // Log usage for monitoring
    console.log("[analise-mercado] Final stats:", {
      input: result.usage?.input_tokens,
      output: result.usage?.output_tokens,
      totalWebSearches,
      iterations: iterationCount + 1,
    })

    return Response.json({ analise: fullText })
  } catch (error) {
    console.error("[v0] Error in analise-mercado:", error)
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Erro ao gerar pesquisa de mercado",
      },
      { status: 500 },
    )
  }
}
