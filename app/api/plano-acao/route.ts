import Anthropic from "@anthropic-ai/sdk"
import { createClient } from "@/lib/supabase/server"

export const maxDuration = 60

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

  try{
    const formData = await req.formData()
    const nomeEmpresa = formData.get("nomeEmpresa") as string
    const contexto = formData.get("contexto") as string
    const problema = formData.get("problema") as string
    const objetivos = formData.get("objetivos") as string
    const prazo = formData.get("prazo") as string
    const pdfContent = formData.get("pdfContent") as string

    if (!nomeEmpresa || !problema) {
      return Response.json({ error: "Nome da empresa e descrição do problema são obrigatórios" }, { status: 400 })
    }

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return Response.json(
        { error: "ANTHROPIC_API_KEY não configurada. Adicione na seção Vars." },
        { status: 500 },
      )
    }

    const client = new Anthropic({ apiKey })

    const prompt = `Você é um consultor estratégico especializado em resolução de problemas empresariais. Crie um plano de ação detalhado, prático e executável.

**Cliente:** ${nomeEmpresa}
${contexto ? `**Contexto:** ${contexto}` : ""}
**Problema:** ${problema}
${objetivos ? `**Objetivos:** ${objetivos}` : ""}
${prazo ? `**Prazo:** ${prazo}` : ""}
${pdfContent ? `\n**Documento fornecido:**\n${pdfContent}` : ""}

---

## Desenvolva um plano de ação em markdown com este formato:

### 1. 📋 RESUMO EXECUTIVO
- Síntese do problema em 2-3 linhas
- Impacto atual (números se possível)
- Resultado esperado

### 2. 🔍 ANÁLISE DO PROBLEMA
- **Causa raiz:** Qual é a verdadeira origem
- **Fatores contribuintes:** 2-3 fatores principais
- **Stakeholders:** Quem é afetado

### 3. 🎯 ESTRATÉGIA DE SOLUÇÃO
- **Abordagem recomendada:** Resumo da estratégia
- **Recursos necessários:** (pessoas, orçamento, ferramentas)
- **Critérios de sucesso:** Como vamos medir

### 4. 🚀 PLANO DE AÇÃO DETALHADO

Organize em fases assim:

#### FASE 1: [Nome da Fase]
- **Objetivo:** [Resultado específico desta fase]
- **Ações:**
  1. **Ação específica**
     - Responsável sugerido: [Perfil]
     - Prazo: [X dias/semanas]
     - Entregável: [O que será produzido]
  2. **Próxima ação**
     [Repetir...]

#### FASE 2: [Nome da Fase]
[Repetir estrutura...]

### 5. ⏰ CRONOGRAMA SUGERIDO
Crie tabela com:
| Fase | Duração | Data Início | Data Fim | Marco |
| --- | --- | --- | --- | --- |

### 6. 📊 MÉTRICAS DE ACOMPANHAMENTO
- KPI 1: [Descrição e unidade]
- KPI 2: [Descrição e unidade]
- Frequência de medição: [Semanal/Mensal]

### 7. ⚠️ RISCOS E MITIGAÇÃO
| Risco | Impacto | Probabilidade | Mitigação |
| --- | --- | --- | --- |

### 8. ✅ PRÓXIMOS PASSOS IMEDIATOS
- Esta semana:
  1. [Ação 1]
  2. [Ação 2]
  3. [Ação 3]

---

**Importante:** Use markdown com emojis, **negrito**, tabelas, e listas. Seja extremamente prático e focado em EXECUÇÃO.`

    const result = await client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    })

    const text = result.content[0].type === "text" ? result.content[0].text : ""

    return Response.json({ plano: text })
  } catch (error) {
    console.error("[v0] Error in plano-acao:", error)
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Erro ao gerar plano de ação",
      },
      { status: 500 },
    )
  }
}
