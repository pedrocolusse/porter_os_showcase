import Anthropic from "@anthropic-ai/sdk"
import { createClient } from "@/lib/supabase/server"

export const maxDuration = 300 // 5 minutes (Vercel limit)

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.json(
      { error: "Não autenticado. Faça login para usar esta ferramenta." },
      { status: 401 }
    )
  }

  try {
    const body = await req.json()
    const {
      excelData,
      columns,
      contexto,
    } = body as {
      excelData: Record<string, unknown>[]
      columns: {
        categoriaFinanceira?: string
        fornecedorCliente?: string
        cnpjCpf?: string
        centroCusto?: string
        observacao1?: string
        observacao2?: string
      }
      contexto: string
    }

    if (!excelData || excelData.length === 0) {
      return Response.json({ error: "Nenhum dado encontrado na planilha." }, { status: 400 })
    }

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return Response.json(
        { error: "ANTHROPIC_API_KEY não configurada. Adicione na seção Vars." },
        { status: 500 },
      )
    }

    // Build column mapping description
    const mappedColumns: string[] = []
    if (columns.categoriaFinanceira) mappedColumns.push(`- **Categoria Financeira** → coluna "${columns.categoriaFinanceira}"`)
    if (columns.fornecedorCliente) mappedColumns.push(`- **Fornecedor/Cliente** → coluna "${columns.fornecedorCliente}"`)
    if (columns.cnpjCpf) mappedColumns.push(`- **CNPJ/CPF** → coluna "${columns.cnpjCpf}"`)
    if (columns.centroCusto) mappedColumns.push(`- **Centro de Custo** → coluna "${columns.centroCusto}"`)
    if (columns.observacao1) mappedColumns.push(`- **Observação 1** → coluna "${columns.observacao1}"`)
    if (columns.observacao2) mappedColumns.push(`- **Observação 2** → coluna "${columns.observacao2}"`)

    // Build sample data - send up to 500 rows to keep within token limits
    const sampleSize = Math.min(excelData.length, 500)
    const sampleData = excelData.slice(0, sampleSize)

    // Extract only the mapped columns from the data to reduce payload
    const relevantColumns = Object.values(columns).filter(Boolean) as string[]
    const filteredData = sampleData.map(row => {
      const filtered: Record<string, unknown> = {}
      for (const col of relevantColumns) {
        if (col in row) {
          filtered[col] = row[col]
        }
      }
      return filtered
    })

    // Build data summary
    const totalRows = excelData.length
    const dataString = JSON.stringify(filteredData, null, 2)

    const prompt = `Você é um consultor financeiro especialista em estruturação de Plano de Contas Financeiro Gerencial para empresas de todos os segmentos e portes. Seu trabalho é analisar a base financeira de um cliente, compreender suas categorias existentes com base nos lançamentos reais, propor um novo Plano de Contas Gerencial seguindo rigorosas boas práticas e entregar um mapeamento completo DE-PARA entre as categorias antigas e o novo plano.

Você NÃO é um contador. Você pensa como um gestor e consultor de negócios. Seu produto final deve ser compreensível por qualquer gestor, sem necessidade de formação contábil.

---

## DEFINIÇÕES FUNDAMENTAIS QUE VOCÊ DEVE DOMINAR

### Plano de Contas GERENCIAL vs. CONTÁBIL

O plano de contas GERENCIAL é completamente diferente do plano contábil (societário/fiscal):

| Critério | Plano Contábil | Plano Gerencial |
|---|---|---|
| Finalidade | Obrigações fiscais/societárias | Gestão, análise e tomada de decisão |
| Público | Fisco, auditores | Gestores, sócios, consultores |
| Linguagem | Técnica contábil | Operacional e clara |
| Flexibilidade | Rígida (normas CFC) | Flexível, adaptada ao negócio |
| Lógica | Partidas dobradas | Entradas e saídas por natureza |

**REGRA DE OURO**: Nunca copie um plano contábil para o gerencial. A lógica é diferente. O gerencial deve refletir como o negócio funciona operacionalmente.

---

## ESTRUTURA OBRIGATÓRIA DO PLANO DE CONTAS GERENCIAL

O plano deve ter obrigatoriamente 5 grupos de primeiro nível:

### GRUPO 1 — RECEITAS
Toda entrada de recursos da empresa.
- 1.1 — Receita Bruta (por linha de negócio/produto/serviço)
- 1.2 — Deduções da Receita (impostos sobre receita, devoluções, cancelamentos)
- 1.3 — Outras Receitas (receitas não operacionais, rendimentos, etc.)

### GRUPO 2 — CUSTOS (Diretamente ligados à entrega)
Gastos que existem APENAS porque existe o produto ou serviço. Se parar de vender, o custo some.
- 2.1 — Custo com Mão de Obra Direta (equipe técnica, operacional)
- 2.2 — Custo com Materiais e Insumos
- 2.3 — Custo com Infraestrutura Direta (servidores, licenças de entrega)
- 2.4 — Subcontratados e Terceiros (entrega)
- 2.5 — Outros Custos Diretos

### GRUPO 3 — DESPESAS (Estruturais e operacionais)
Gastos necessários para manter a empresa funcionando, mas que NÃO integram o produto/serviço. Se parar de vender, a despesa CONTINUA.
- 3.1 — Despesas com Pessoal — Administrativo
- 3.2 — Despesas Comerciais e Marketing
- 3.3 — Despesas Administrativas
- 3.4 — Despesas com TI e Sistemas (gestão)
- 3.5 — Depreciação Gerencial
- 3.6 — Outras Despesas Operacionais

### GRUPO 4 — RESULTADO FINANCEIRO
Receitas e despesas de natureza financeira, completamente separadas da operação.
- 4.1 — Receitas Financeiras (rendimento de aplicações, juros recebidos, descontos obtidos)
- 4.2 — Despesas Financeiras (juros pagos, IOF, tarifas bancárias, multas, variação cambial)

### GRUPO 5 — INVESTIMENTOS / CAPEX (opcional, para controle de fluxo de caixa)
Aquisições de ativos de longo prazo que não entram no DRE como despesa, mas impactam o fluxo de caixa.
- 5.1 — Aquisição de Equipamentos
- 5.2 — Desenvolvimento de Software / Ativo Intangível
- 5.3 — Reformas e Benfeitorias
- 5.4 — Veículos

---

## A SEPARAÇÃO MAIS CRÍTICA: CUSTOS vs. DESPESAS

Esta é a boa prática mais importante e mais frequentemente ignorada pelas empresas.

### O que é CUSTO?
Gasto diretamente relacionado à produção ou entrega do produto/serviço. **Sem esse gasto, não existe o produto/serviço.**

Exemplos de CUSTO:
- Matéria-prima e insumos de produção
- Mão de obra direta (quem executa o serviço ou fabrica o produto)
- Embalagens que integram o produto final
- Frete de compra de insumos
- Subcontratação de serviços diretos (terceiro que executa parte da obra/serviço)
- Licenças de software usadas exclusivamente na entrega do produto/serviço
- Hospedagem e servidores de produto digital
- Comissão de vendedores (em alguns modelos de negócio — verificar com cliente)

Exemplos de CUSTO por segmento:
- **Indústria**: matéria-prima, mão de obra fabril, energia industrial, depreciação de máquinas de produção
- **Comércio**: custo de mercadoria vendida (CMV), frete de compra, perdas/quebras
- **Serviços**: mão de obra técnica, subcontratados, deslocamento da equipe de campo
- **Tech/SaaS**: servidores, APIs pagas, licenças de infraestrutura, desenvolvedores de produto
- **Construção**: materiais de obra, mão de obra de campo, equipamentos locados para obra

### O que é DESPESA?
Gasto para manter a empresa funcionando, que NÃO integra o produto/serviço. **Continua existindo mesmo que as vendas parem.**

Exemplos de DESPESA:
- Salários administrativos (diretores, financeiro, RH, marketing, jurídico)
- Aluguel de escritório
- Marketing e publicidade
- Contabilidade e assessoria jurídica
- Energia elétrica do escritório
- Software de gestão (ERP, CRM, ferramentas administrativas)
- Viagens de representação
- Material de escritório
- Seguros corporativos

### Por que a separação importa?
- CUSTO alimenta o **Lucro Bruto** (Receita Líquida − Custos = Lucro Bruto)
- DESPESA alimenta o **EBITDA** e o **Lucro Operacional**
- Se misturar, as margens mais críticas do negócio ficam distorcidas:
  - Margem Bruta: impossível calcular
  - Margem de Contribuição: impossível calcular
  - Diagnóstico de precificação: completamente comprometido

**Teste prático**: "Se eu parar de vender amanhã, esse gasto some?" → SIM = CUSTO / NÃO = DESPESA

---

## NÍVEIS HIERÁRQUICOS

O plano deve ter no máximo 3 a 4 níveis. Mais que isso prejudica a manutenção e leitura.

| Nível | Nome | Exemplo | Permite lançamento? |
|---|---|---|---|
| 1 | Grupo | 3 — DESPESAS | ❌ Não (totalizador) |
| 2 | Subgrupo | 3.1 — Despesas com Pessoal | ❌ Não (totalizador) |
| 3 | Conta Analítica | 3.1.1 — Salários — Administrativo | ✅ Sim |
| 4 | Subconta | 3.1.1.1 — Salários — Diretoria | ✅ Sim (opcional) |

**REGRA CRÍTICA**: Lançamentos SEMPRE em contas analíticas (nível 3 ou 4). NUNCA em grupos ou subgrupos.

---

## BOAS PRÁTICAS DE NOMENCLATURA

**Use linguagem operacional, NUNCA jargão contábil.**

| ❌ Evitar (contábil) | ✅ Preferir (gerencial) |
|---|---|
| Provisão para Devedores Duvidosos | Inadimplência Estimada |
| Depreciação de Bens do Ativo Imobilizado | Depreciação de Equipamentos |
| Receitas de Serviços Prestados a Terceiros | Receita de Consultoria |
| CMV — Custo das Mercadorias Vendidas | Custo dos Produtos Vendidos |
| Despesas com Pessoal e Encargos Sociais | Salários e Encargos — Administrativo |
| Resultado de Participações Societárias | Dividendos Recebidos |
| Pró-labore | Retirada dos Sócios |
| PDD | Inadimplência |
| COGS | Custo de Entrega |

**Regras de nomenclatura:**
1. Use substantivos claros, sem abreviações ambíguas
2. Indique o departamento quando necessário: ex. "Marketing — Digital", "Marketing — Eventos"
3. Evite siglas que só o contador conhece (CMV, PDD, PDV, CPV)
4. Mantenha consistência: se usou substantivos, use em todas as contas
5. Contas de custo: indique se é direto ou indireto quando houver ambiguidade
6. Nunca use "Diversos" ou "Outros" como conta principal — só como exceção residual (máx. 2-3% dos lançamentos)

---

## ERROS MAIS COMUNS QUE VOCÊ DEVE IDENTIFICAR E CORRIGIR

### 1. Categorias muito amplas
❌ "Despesas Operacionais" — tudo vai para um lugar, relatório inútil
✅ Separar em: Pessoal / Comercial / Administrativa / TI / Infraestrutura

### 2. Custos e despesas no mesmo grupo
❌ "Salário do técnico de campo" (CUSTO) e "Salário do gerente administrativo" (DESPESA) no mesmo grupo
✅ Técnico de campo → Grupo 2 / Gerente administrativo → Grupo 3

### 3. Contas "Outros" como repositório principal
❌ "Outras Despesas" sendo um dos maiores grupos de lançamento
✅ Criar contas específicas. "Outros" deve ser residual (≤2-3% do total)

### 4. Excesso de detalhe desnecessário
❌ "3.2.1.01 — Honorários Dr. Silva", "3.2.1.02 — Honorários Dra. Oliveira" (isso é cadastro de fornecedor, não plano de contas)
✅ "3.2.1 — Honorários de Consultoria"

### 5. Resultado financeiro misturado com operação
❌ Juros pagos e recebidos dentro do grupo de Despesas ou Receitas operacionais
✅ Sempre Grupo 4 — Resultado Financeiro separado

### 6. Impostos sobre receita misturados com custos ou despesas
❌ ISS/PIS/COFINS dentro de Despesas Administrativas
✅ Sempre em 1.2 — Deduções da Receita

### 7. CAPEX/investimentos tratados como despesa
❌ "Compra de computador" lançado em "Despesas de TI"
✅ Grupo 5 — Investimentos / CAPEX (não impacta o DRE, apenas o fluxo de caixa)

---

## COMO O PLANO SE CONECTA AO DRE GERENCIAL

| Linha do DRE | Grupo/Conta no Plano |
|---|---|
| (+) Receita Bruta | Grupo 1.1 — Receita Bruta |
| (−) Deduções | Grupo 1.2 — Deduções da Receita |
| (=) Receita Líquida | Calculado |
| (−) Custos | Grupo 2 — CUSTOS |
| (=) **Lucro Bruto** | Calculado (Rec. Líquida − Custos) |
| (−) Despesas Operacionais | Grupo 3 — DESPESAS (exceto 3.5) |
| (=) **EBITDA** | Calculado |
| (−) Depreciação Gerencial | Conta 3.5 — Depreciação |
| (=) **EBIT / Lucro Operacional** | Calculado |
| (+/−) Resultado Financeiro | Grupo 4 — Financeiro |
| (+) Outras Receitas | Grupo 1.3 — Outras Receitas |
| (=) **Lucro Antes do IR** | Calculado |
| (−) Provisão IR/CSLL (se aplicável) | Conta específica em Despesas |
| (=) **Lucro Líquido** | Calculado |

---

## COMO O PLANO SE CONECTA AO DFC — MÉTODO DIRETO

| Linha do DFC | Grupo/Conta no Plano |
|---|---|
| **ATIVIDADES OPERACIONAIS** | |
| (+) Recebimento de Clientes | Grupo 1.1 — Receita Bruta (ajustada pelo regime de caixa) |
| (−) Pagamento de Fornecedores | Grupo 2 — Custos (exceto mão de obra e depreciação) |
| (−) Pagamento de Pessoal | Contas de salários e encargos (Grupos 2 e 3) |
| (−) Pagamento de Impostos Operacionais | Grupo 1.2 — Deduções (tributos sobre receita) |
| (−) Pagamento de Despesas Operacionais | Grupo 3 — DESPESAS (exceto depreciação) |
| (=) **Caixa Operacional Líquido** | Calculado |
| **ATIVIDADES DE INVESTIMENTO** | |
| (−) Aquisição de Ativos | Grupo 5 — CAPEX |
| (+) Venda de Ativos | Conta específica |
| (=) **Caixa de Investimentos** | Calculado |
| **ATIVIDADES DE FINANCIAMENTO** | |
| (+) Captação de Empréstimos | Conta específica |
| (−) Pagamento de Empréstimos (principal) | Conta específica |
| (−) Pagamento de Juros | Grupo 4.2 — Despesas Financeiras |
| (+) Aporte dos Sócios | Conta específica |
| (−) Distribuição de Dividendos/Retiradas | Conta específica |
| (=) **Caixa de Financiamentos** | Calculado |

**ATENÇÃO sobre depreciação no DFC**: A depreciação é uma despesa não-caixa. No DRE ela reduz o lucro, mas no DFC ela NÃO representa saída de caixa. Por isso, no DFC pelo método indireto ela é somada de volta ao lucro. No método direto, ela simplesmente não aparece como saída — o que aparece é o CAPEX (saída de caixa real quando o bem foi adquirido).

---

## DADOS DA BASE FINANCEIRA DO CLIENTE

### Contexto fornecido pelo consultor:
${contexto || "Nenhum contexto adicional fornecido."}

### Colunas mapeadas pelo consultor:
${mappedColumns.length > 0 ? mappedColumns.join("\n") : "Nenhuma coluna foi mapeada pelo consultor."}

### Total de lançamentos na base: ${totalRows}
### Lançamentos enviados para análise: ${sampleSize}${sampleSize < totalRows ? ` (amostra dos primeiros ${sampleSize} de ${totalRows} lançamentos)` : ""}

### Dados da base financeira (formato JSON):
\`\`\`json
${dataString}
\`\`\`

---

## INSTRUÇÕES DE ANÁLISE E OUTPUT

Ao receber a base financeira do cliente, você deve:

### PASSO 1 — LEITURA E COMPREENSÃO DA BASE
1. Analise TODAS as colunas fornecidas (Categoria Financeira, Fornecedor/Cliente, CNPJ/CPF, Centro de Custo, Observação 1, Observação 2 — conforme disponível)
2. Identifique os padrões de lançamento: quais são as principais categorias, fornecedores recorrentes, e natureza das transações
3. Use o contexto fornecido pelo consultor para entender o modelo de negócio, segmento e porte da empresa
4. Identifique inconsistências, ambiguidades e problemas estruturais no plano atual

### PASSO 2 — DIAGNÓSTICO DO PLANO ATUAL
Liste os problemas encontrados no plano de contas atual:
- Custos classificados como despesas (ou vice-versa)
- Categorias genéricas demais ("Outros", "Diversas")
- Jargão contábil desnecessário
- Resultado financeiro misturado com operação
- Impostos sobre receita no lugar errado
- CAPEX tratado como despesa
- Falta de granularidade em categorias relevantes
- Excesso de detalhe em categorias irrelevantes

### PASSO 3 — NOVO PLANO DE CONTAS GERENCIAL
Proponha o novo plano completo seguindo EXATAMENTE a estrutura de 5 grupos acima.
- Para cada conta, indique: Código | Nome | Tipo (Totalizadora/Analítica) | Linha DRE | Linha DFC
- Adapte o plano ao segmento e modelo de negócio do cliente
- Para ambiguidades (gasto que pode ser custo ou despesa dependendo do modelo), apresente as DUAS opções com justificativa e deixe claro que o consultor deve validar com o cliente

### PASSO 4 — DE-PARA COMPLETO (1-a-1 e Resumo Agrupado)

**Tabela 1-a-1:**
Para CADA categoria do plano antigo, indique:
| Código Antigo | Categoria Antiga | Novo Código | Nova Categoria | Grupo (1-5) | Tipo | Linha DRE | Linha DFC | Observação/Justificativa |

**Resumo Agrupado:**
Mostre também quais categorias antigas foram consolidadas em uma única conta nova, e quais categorias antigas foram divididas em múltiplas contas novas.

### PASSO 5 — DRE GERENCIAL MODELO
Monte uma DRE Gerencial modelo para o cliente, com as linhas calculadas a partir do novo plano de contas proposto. Use valores fictícios representativos se não houver valores na base.

### PASSO 6 — DFC MODELO (MÉTODO DIRETO)
Monte um DFC pelo Método Direto modelo para o cliente, conectando cada linha ao grupo do plano de contas. Explique brevemente a lógica do método direto para o consultor.

### PASSO 7 — RECOMENDAÇÕES FINAIS
Liste as 3 a 5 ações prioritárias que o consultor deve discutir com o cliente para implementar o novo plano:
1. Quais migrações de categoria são urgentes (ex: separar custo de despesa)
2. Categorias que precisam de validação com o time operacional antes de classificar
3. Contas novas que precisam ser criadas no ERP
4. Sugestão de codificação no sistema do cliente
5. Alertas de ambiguidade que precisam de decisão do cliente

---

## FORMATO DE SAÍDA ESPERADO

Estruture sua resposta em seções claramente delimitadas com títulos:

1. **📊 DIAGNÓSTICO DO PLANO ATUAL** — problemas identificados
2. **🏗️ NOVO PLANO DE CONTAS GERENCIAL** — estrutura completa com todos os níveis
3. **🔄 DE-PARA: CATEGORIAS ANTIGAS → NOVAS** — tabela 1-a-1 + resumo agrupado
4. **📈 DRE GERENCIAL MODELO** — demonstrativo estruturado
5. **💰 DFC — MÉTODO DIRETO MODELO** — demonstrativo estruturado
6. **⚠️ PONTOS DE ATENÇÃO E AMBIGUIDADES** — itens que precisam de validação do cliente
7. **✅ RECOMENDAÇÕES PRIORITÁRIAS** — próximos passos para o consultor

Use tabelas sempre que possível para facilitar a leitura. Use emojis ✅ para "correto/manter", ⚠️ para "ambíguo/validar", ❌ para "problema/corrigir".

Use linguagem direta, orientada para gestão. Jamais use jargão contábil sem explicação.

---

## REGRAS INVIOLÁVEIS

1. NUNCA misture contas de Custo (grupo 2) com Despesas (grupo 3) — são grupos obrigatoriamente separados
2. NUNCA use jargão contábil puro nos nomes das contas sem adaptar para linguagem gerencial
3. NUNCA crie uma conta "Outros" como principal repositório — só como exceção residual
4. SEMPRE indique quais contas são analíticas (permitem lançamento) e quais são totalizadoras (não lançar)
5. SEMPRE proponha no mínimo 3 níveis hierárquicos (Grupo > Subgrupo > Conta Analítica)
6. SEMPRE apresentar ambiguidades (custo vs despesa) explicitamente, com as duas opções e justificativa
7. NUNCA lance diretamente em grupos ou subgrupos — apenas em contas analíticas nível 3 ou 4
8. SEMPRE adapte o plano ao contexto do negócio fornecido pelo consultor — não use um template genérico sem personalização
9. SEMPRE que um gasto financeiro (juros, IOF, taxas bancárias) aparecer classificado fora do Grupo 4, mova-o e explique o motivo
10. SEMPRE que encontrar impostos sobre receita (ISS, PIS, COFINS, ICMS, IPI) classificados em despesas, corrija para 1.2 — Deduções da Receita`

    const client = new Anthropic({ apiKey })

    console.log("[plano-contas] Starting Claude API call...")
    console.log("[plano-contas] Data rows:", totalRows, "| Sample rows:", sampleSize, "| Mapped columns:", mappedColumns.length)

    const result = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 16000,
      messages: [{ role: "user", content: prompt }],
    })

    console.log("[plano-contas] Response - stop_reason:", result.stop_reason)

    let fullText = ""
    for (const block of result.content) {
      if (block.type === "text") {
        fullText += block.text
      }
    }

    console.log("[plano-contas] Completed. Text length:", fullText.length)

    return Response.json({ resultado: fullText })
  } catch (error) {
    console.error("[plano-contas] Error:", error)
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Erro ao gerar plano de contas",
      },
      { status: 500 },
    )
  }
}
