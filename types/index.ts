// Form types
export interface AnaliseMercadoForm {
  setor: string
  nicho: string
  modelo: string
  produtoPrincipal: string
  publicoAlvo: string
  geografia: string
  descricaoAdicional: string
  concorrentesDiretos: string
  concorrentesIndiretos: string
}

export interface PlanoAcaoForm {
  nomeEmpresa: string
  contexto: string
  problema: string
  objetivos: string
  prazo: string
}

// API Response types
export interface AnaliseMercadoResponse {
  analise: string
}

export interface PlanoAcaoResponse {
  plano: string
}

export interface ErrorResponse {
  error: string
}

// === Finance Tool Types ===

export interface OFXTransaction {
  date: string
  type: string
  description: string
  amount: number
  id: string
}

export interface ReconciliationConfig {
  dateColumn: string
  valueColumn: string
  categoryColumn: string
  bankAccountColumn: string
  selectedBankAccount: string
  dateStart: string
  dateEnd: string
}

export interface ComparisonRow {
  date: string
  ofxValue: number
  erpValue: number
  difference: number
  status: "CHECK" | "DIFF"
}

export interface StrongKeyRow {
  date: string
  value: number
  strongKey: string
  descriptionOFX: string
  descriptionERP: string
  status: string
}

export interface CohortConfig {
  dateColumn: string
  clientColumn: string
  valueColumn: string
  period: "monthly" | "quarterly" | "yearly"
  dateStart: string
  dateEnd: string
}

// View types
export type View = "inicio" | "ferramentas" | "processos" | "modelos" | "conhecimento"
export type ToolView = null | "analise-mercado" | "plano-acao" | "conversor-ofx" | "conciliacao" | "fuzzy-clustering" | "analise-cohort" | "fireflies-transcripts"

// === Client Management Types ===

export interface Client {
  id: string
  company_name: string
  contact_name: string | null
  contact_email: string | null
  phone: string | null
  sector: string | null
  engagement_start_date: string | null
  notes: string | null
  drive_folder_path: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  created_by: string | null
}

export interface ClientDocument {
  id: string
  client_id: string
  title: string
  description: string | null
  file_path: string
  file_name: string
  file_size: number | null
  file_type: string | null
  mime_type: string | null
  version: number
  is_active: boolean
  created_at: string
  updated_at: string
  created_by: string | null
  tags?: ClientDocumentTag[]
}

export interface ClientDocumentTag {
  id: string
  document_id: string
  tag: string
  created_at: string
}

export interface ClientTranscript {
  id: string
  client_id: string
  fireflies_id: string | null
  title: string
  meeting_date: string | null
  duration_seconds: number | null
  participants: string[] | null
  transcript_text: string | null
  summary: string | null
  action_items: string | null
  keywords: string[] | null
  outline: string | null
  shorthand_bullet: string | null
  transcript_url: string | null
  audio_url: string | null
  is_active: boolean
  synced_at: string
  created_at: string
}

export interface Squad {
  id: string
  name: string
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  created_by: string | null
  members?: SquadMember[]
  member_count?: number
}

export interface SquadMember {
  id: string
  squad_id: string
  user_id: string
  created_at: string
}

export interface ClientSquad {
  id: string
  client_id: string
  squad_id: string
  created_at: string
}

export interface ClientUser {
  id: string
  client_id: string
  user_id: string
  created_at: string
}

export interface ClientDossier {
  id: string
  client_id: string
  content: string
  version: number
  custom_input: string | null
  document_ids: string[]
  transcript_ids: string[]
  generated_by: string | null
  generation_status: 'generating' | 'completed' | 'failed'
  created_at: string
  updated_at: string
}
