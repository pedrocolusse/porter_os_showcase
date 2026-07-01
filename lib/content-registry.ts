import {
  DollarSign,
  TrendingUp,
  Search,
  ClipboardList,
  FileText,
  Award,
  Users,
  Presentation,
  FileSpreadsheet,
  BookOpen,
  LucideIcon,
  GitCompareArrows,
  Layers,
  BarChart3,
  Mic,
  ListTree,
} from "lucide-react"
import { IconColor } from "@/components/icons/ThemedIcon"

export type ItemType = "tool" | "process" | "template" | "knowledge"

export interface ContentItem {
  id: string
  type: ItemType
  title: string
  description: string
  icon: LucideIcon
  iconColor: IconColor
  href?: string
  category?: string
  subpage?: string
}

// =============================================
// TOOLS (Ferramentas)
// =============================================
export const TOOLS: ContentItem[] = [
  {
    id: "analise-mercado",
    type: "tool",
    title: "Analise de Mercado",
    description: "Gere analises completas de mercado usando IA para seus clientes",
    icon: Search,
    iconColor: "rose",
    href: "/ferramentas/analise-mercado",
    subpage: "estrategia",
  },
  {
    id: "plano-acao",
    type: "tool",
    title: "Plano de Acao",
    description: "Crie planos de acao detalhados para resolver problemas dos clientes",
    icon: ClipboardList,
    iconColor: "teal",
    href: "/ferramentas/plano-acao",
    subpage: "estrategia",
  },
  {
    id: "conversor-ofx",
    type: "tool",
    title: "Conversor OFX → XLSX",
    description: "Converta arquivos OFX (extrato bancário) para planilhas Excel editáveis",
    icon: FileSpreadsheet,
    iconColor: "green",
    href: "/ferramentas/conversor-ofx",
    subpage: "financas",
  },
  {
    id: "conciliacao",
    type: "tool",
    title: "Conferir Conciliação",
    description: "Compare extratos bancários OFX com bases do ERP para conferência de conciliação",
    icon: GitCompareArrows,
    iconColor: "blue",
    href: "/ferramentas/conciliacao",
    subpage: "financas",
  },
  {
    id: "fuzzy-clustering",
    type: "tool",
    title: "Fuzzy Clustering",
    description: "Agrupe textos similares usando correspondência fuzzy para padronizar descrições",
    icon: Layers,
    iconColor: "purple",
    href: "/ferramentas/fuzzy-clustering",
    subpage: "financas",
  },
  {
    id: "analise-cohort",
    type: "tool",
    title: "Análise de Cohort",
    description: "Analise retenção de clientes e receita recorrente com análise de coortes",
    icon: BarChart3,
    iconColor: "orange",
    href: "/ferramentas/analise-cohort",
    subpage: "financas",
  },
  {
    id: "plano-contas",
    type: "tool",
    title: "Plano de Contas Gerencial",
    description: "Analise a base financeira e gere um Plano de Contas Gerencial com mapeamento DE-PARA usando IA",
    icon: ListTree,
    iconColor: "teal",
    href: "/ferramentas/plano-contas",
    subpage: "financas",
  },
  {
    id: "fireflies-transcripts",
    type: "tool",
    title: "Transcrições Fireflies",
    description: "Busque e baixe transcrições de reuniões do Fireflies por cliente, data e formato",
    icon: Mic,
    iconColor: "orange",
    href: "/ferramentas/fireflies-transcripts",
    subpage: "estrategia",
  },
]

// =============================================
// PROCESSES (Processos)
// =============================================
export const PROCESSES: ContentItem[] = [
  {
    id: "onboarding-clientes",
    type: "process",
    title: "Processo de Onboarding de Clientes",
    description: "Fluxo completo de integração de novos clientes",
    icon: FileText,
    iconColor: "rose",
    href: "/processos",
    category: "Operacional",
  },
  {
    id: "aprovacao-propostas",
    type: "process",
    title: "Aprovação de Propostas Comerciais",
    description: "Workflow de criação e aprovação de propostas",
    icon: DollarSign,
    iconColor: "blue",
    href: "/processos",
    category: "Financeiro",
  },
  {
    id: "gestao-qualidade",
    type: "process",
    title: "Gestão de Qualidade de Projetos",
    description: "Checklist de qualidade e revisão de entregas",
    icon: Award,
    iconColor: "purple",
    href: "/processos",
    category: "Qualidade",
  },
  {
    id: "reunioes-diagnostico",
    type: "process",
    title: "Reuniões de Diagnóstico",
    description: "Roteiro para reuniões iniciais com clientes",
    icon: Users,
    iconColor: "green",
    href: "/processos",
    category: "Operacional",
  },
  {
    id: "relatorios-executivos",
    type: "process",
    title: "Elaboração de Relatórios Executivos",
    description: "Guia para criação de relatórios para C-Level",
    icon: FileText,
    iconColor: "orange",
    href: "/processos",
    category: "Comunicação",
  },
]

// =============================================
// TEMPLATES (Modelos)
// =============================================
export const TEMPLATES: ContentItem[] = [
  {
    id: "comite-estrategico",
    type: "template",
    title: "Comitê Estratégico",
    description: "Template PowerPoint para agenda de Comitê Estratégico",
    icon: Presentation,
    iconColor: "orange",
    href: "/modelos/estrategia",
    subpage: "estrategia",
  },
  {
    id: "tracker-orcamentos",
    type: "template",
    title: "Tracker de Orçamentos",
    description: "Planilha Excel pronta para aplicação da metodologia Tracker de Orçamentos",
    icon: FileSpreadsheet,
    iconColor: "green",
    href: "/modelos/financas",
    subpage: "financas",
  },
  {
    id: "relatorio-diagnostico",
    type: "template",
    title: "Relatório Diagnóstico",
    description: "Documento Word para relatórios de diagnóstico empresarial",
    icon: FileText,
    iconColor: "blue",
    href: "/modelos/estrategia",
    subpage: "estrategia",
  },
  {
    id: "business-plan",
    type: "template",
    title: "Business Plan",
    description: "Template completo de plano de negócios em PowerPoint",
    icon: Presentation,
    iconColor: "purple",
    href: "/modelos/estrategia",
    subpage: "estrategia",
  },
  {
    id: "dashboard-kpis",
    type: "template",
    title: "Dashboard de KPIs",
    description: "Planilha interativa para monitoramento de indicadores",
    icon: FileSpreadsheet,
    iconColor: "rose",
    href: "/modelos/financas",
    subpage: "financas",
  },
  {
    id: "contrato-consultoria",
    type: "template",
    title: "Contrato de Consultoria",
    description: "Modelo de contrato de prestação de serviços",
    icon: FileText,
    iconColor: "indigo",
    href: "/modelos/estrategia",
    subpage: "estrategia",
  },
]

// =============================================
// KNOWLEDGE (Base de Conhecimento)
// =============================================
export const KNOWLEDGE: ContentItem[] = [
  // Metodologias
  {
    id: "analise-swot",
    type: "knowledge",
    title: "Análise SWOT Completa",
    description: "Framework de análise estratégica",
    icon: BookOpen,
    iconColor: "rose",
    href: "/conhecimento",
    category: "Metodologias",
  },
  {
    id: "framework-porter",
    type: "knowledge",
    title: "Framework de Porter",
    description: "Análise das cinco forças competitivas",
    icon: BookOpen,
    iconColor: "rose",
    href: "/conhecimento",
    category: "Metodologias",
  },
  {
    id: "balanced-scorecard",
    type: "knowledge",
    title: "Balanced Scorecard",
    description: "Sistema de gestão estratégica",
    icon: BookOpen,
    iconColor: "rose",
    href: "/conhecimento",
    category: "Metodologias",
  },
  {
    id: "okrs-metas",
    type: "knowledge",
    title: "OKRs e Metas",
    description: "Objetivos e resultados-chave",
    icon: BookOpen,
    iconColor: "rose",
    href: "/conhecimento",
    category: "Metodologias",
  },
  // Guias Práticos
  {
    id: "conduzir-entrevistas",
    type: "knowledge",
    title: "Como conduzir entrevistas",
    description: "Guia para entrevistas com stakeholders",
    icon: FileText,
    iconColor: "blue",
    href: "/conhecimento",
    category: "Guias Práticos",
  },
  {
    id: "mapeamento-processos",
    type: "knowledge",
    title: "Mapeamento de processos",
    description: "Como mapear processos organizacionais",
    icon: FileText,
    iconColor: "blue",
    href: "/conhecimento",
    category: "Guias Práticos",
  },
  {
    id: "apresentacao-resultados",
    type: "knowledge",
    title: "Apresentação de resultados",
    description: "Como apresentar resultados de projetos",
    icon: FileText,
    iconColor: "blue",
    href: "/conhecimento",
    category: "Guias Práticos",
  },
  {
    id: "gestao-stakeholders",
    type: "knowledge",
    title: "Gestão de stakeholders",
    description: "Como gerenciar stakeholders do projeto",
    icon: FileText,
    iconColor: "blue",
    href: "/conhecimento",
    category: "Guias Práticos",
  },
  // Estudos de Caso
  {
    id: "reestruturacao-empresa-x",
    type: "knowledge",
    title: "Reestruturação Empresa X",
    description: "Case de reestruturação organizacional",
    icon: TrendingUp,
    iconColor: "green",
    href: "/conhecimento",
    category: "Estudos de Caso",
  },
  {
    id: "transformacao-digital-y",
    type: "knowledge",
    title: "Transformação Digital Y",
    description: "Case de transformação digital",
    icon: TrendingUp,
    iconColor: "green",
    href: "/conhecimento",
    category: "Estudos de Caso",
  },
  {
    id: "expansao-comercial-z",
    type: "knowledge",
    title: "Expansão Comercial Z",
    description: "Case de expansão de mercado",
    icon: TrendingUp,
    iconColor: "green",
    href: "/conhecimento",
    category: "Estudos de Caso",
  },
  // Melhores Práticas
  {
    id: "gestao-projetos-pmi",
    type: "knowledge",
    title: "Gestão de Projetos PMI",
    description: "Melhores práticas do PMI",
    icon: Award,
    iconColor: "purple",
    href: "/conhecimento",
    category: "Melhores Práticas",
  },
  {
    id: "metodologias-ageis",
    type: "knowledge",
    title: "Metodologias Ágeis",
    description: "Scrum, Kanban e outras metodologias",
    icon: Award,
    iconColor: "purple",
    href: "/conhecimento",
    category: "Melhores Práticas",
  },
  {
    id: "governanca-corporativa",
    type: "knowledge",
    title: "Governança Corporativa",
    description: "Princípios de governança",
    icon: Award,
    iconColor: "purple",
    href: "/conhecimento",
    category: "Melhores Práticas",
  },
]

// =============================================
// HELPER FUNCTIONS
// =============================================

export function getAllItems(): ContentItem[] {
  return [...TOOLS, ...PROCESSES, ...TEMPLATES, ...KNOWLEDGE]
}

export function findItem(type: ItemType, id: string): ContentItem | undefined {
  const items = getAllItems()
  return items.find((item) => item.type === type && item.id === id)
}

export function getItemsByType(type: ItemType): ContentItem[] {
  switch (type) {
    case "tool":
      return TOOLS
    case "process":
      return PROCESSES
    case "template":
      return TEMPLATES
    case "knowledge":
      return KNOWLEDGE
    default:
      return []
  }
}

export function getItemTypeLabel(type: ItemType): string {
  const labels: Record<ItemType, string> = {
    tool: "Ferramenta",
    process: "Processo",
    template: "Modelo",
    knowledge: "Conhecimento",
  }
  return labels[type]
}

export function getItemTypePluralLabel(type: ItemType): string {
  const labels: Record<ItemType, string> = {
    tool: "Ferramentas",
    process: "Processos",
    template: "Modelos",
    knowledge: "Base de Conhecimento",
  }
  return labels[type]
}
