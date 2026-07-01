// Fireflies.ai GraphQL API client
// API: POST https://api.fireflies.ai/graphql
// Auth: Bearer token from FIREFLIES_API_KEY env var
// Docs: https://docs.fireflies.ai/graphql-api/query/transcript

const FIREFLIES_API_URL = "https://api.fireflies.ai/graphql"

function getApiKey(): string {
  const key = process.env.FIREFLIES_API_KEY
  if (!key) {
    throw new Error("FIREFLIES_API_KEY não configurada. Adicione ao .env.local")
  }
  return key
}

async function graphqlRequest<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const apiKey = getApiKey()
  const maxRetries = 3

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 30000)

      const response = await fetch(FIREFLIES_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ query, variables }),
        signal: controller.signal,
      })

      clearTimeout(timeout)

      if (!response.ok) {
        const text = await response.text()
        throw new Error(`Fireflies API error (${response.status}): ${text}`)
      }

      const json = await response.json()

      if (json.errors) {
        throw new Error(`Fireflies GraphQL error: ${JSON.stringify(json.errors)}`)
      }

      return json.data as T
    } catch (error: unknown) {
      const isRetryable =
        error instanceof Error &&
        (error.message.includes("ECONNRESET") ||
          error.message.includes("fetch failed") ||
          error.message.includes("abort") ||
          error.message.includes("ETIMEDOUT") ||
          error.message.includes("ENOTFOUND"))

      if (isRetryable && attempt < maxRetries) {
        console.warn(`Fireflies API attempt ${attempt} failed, retrying in ${attempt * 2}s...`)
        await new Promise((r) => setTimeout(r, attempt * 2000))
        continue
      }
      throw error
    }
  }

  throw new Error("Fireflies API: max retries exceeded")
}

// =============================================
// Types — reflect actual Fireflies API responses
// =============================================

export interface FirefliesTranscriptListItem {
  id: string
  title: string
  date: number | null
  duration: number | null
  organizer_email: string | null
  participants: string[] | null
  meeting_attendees: { displayName: string; email: string; name: string }[] | null
  transcript_url: string | null
}

// Summary fields are all strings in the Fireflies API
export interface FirefliesSummary {
  keywords: string[] | string | null // API may return either
  action_items: string | string[] | null // API may return either
  outline: string | null
  shorthand_bullet: string | null
  overview: string | null
  short_summary: string | null
}

export interface FirefliesSentence {
  index: number
  speaker_name: string
  speaker_id: number
  text: string
  raw_text: string
  start_time: number
  end_time: number
}

export interface FirefliesTranscriptDetail {
  id: string
  title: string
  date: number | null
  duration: number | null
  sentences: FirefliesSentence[] | null
  summary: FirefliesSummary | null
  transcript_url: string | null
  audio_url: string | null
  participants: string[] | null
  meeting_attendees: { displayName: string; email: string; name: string }[] | null
}

// =============================================
// Queries — match actual Fireflies GraphQL schema
// =============================================

const LIST_TRANSCRIPTS_QUERY = `
  query ListTranscripts($limit: Int, $skip: Int, $keyword: String) {
    transcripts(limit: $limit, skip: $skip, keyword: $keyword) {
      id
      title
      date
      duration
      organizer_email
      participants
      meeting_attendees {
        displayName
        email
        name
      }
      transcript_url
    }
  }
`

const GET_TRANSCRIPT_QUERY = `
  query GetTranscript($id: String!) {
    transcript(id: $id) {
      id
      title
      date
      duration
      sentences {
        index
        speaker_name
        speaker_id
        text
        raw_text
        start_time
        end_time
      }
      summary {
        keywords
        action_items
        outline
        shorthand_bullet
        overview
        short_summary
      }
      transcript_url
      audio_url
      participants
      meeting_attendees {
        displayName
        email
        name
      }
    }
  }
`

// Summary-only query — no sentences, much lighter for sync operations
const GET_TRANSCRIPT_SUMMARY_QUERY = `
  query GetTranscriptSummary($id: String!) {
    transcript(id: $id) {
      id
      title
      date
      duration
      summary {
        keywords
        action_items
        outline
        shorthand_bullet
        overview
        short_summary
      }
      transcript_url
      audio_url
      participants
      meeting_attendees {
        displayName
        email
        name
      }
    }
  }
`

// =============================================
// API Functions
// =============================================

export async function listTranscripts(
  limit: number = 50,
  skip: number = 0,
  keyword?: string
): Promise<FirefliesTranscriptListItem[]> {
  const variables: Record<string, unknown> = { limit, skip }
  if (keyword) variables.keyword = keyword

  const data = await graphqlRequest<{ transcripts: FirefliesTranscriptListItem[] | null }>(
    LIST_TRANSCRIPTS_QUERY,
    variables
  )
  return data.transcripts || []
}

export async function getTranscriptDetail(id: string): Promise<FirefliesTranscriptDetail> {
  const data = await graphqlRequest<{ transcript: FirefliesTranscriptDetail | null }>(
    GET_TRANSCRIPT_QUERY,
    { id }
  )
  if (!data.transcript) {
    throw new Error(`Transcript ${id} not found`)
  }
  return data.transcript
}

/**
 * Fetch transcript summary + metadata only (no sentences).
 * Much lighter API call — use for sync operations where full transcript text is not needed.
 */
export async function getTranscriptSummaryOnly(id: string): Promise<FirefliesTranscriptDetail> {
  const data = await graphqlRequest<{ transcript: FirefliesTranscriptDetail | null }>(
    GET_TRANSCRIPT_SUMMARY_QUERY,
    { id }
  )
  if (!data.transcript) {
    throw new Error(`Transcript ${id} not found`)
  }
  return data.transcript
}

// =============================================
// Data Extraction Helpers
// =============================================

/**
 * Safely extract participant names from a Fireflies transcript detail.
 * Prefers meeting_attendees (displayName or name or email), falls back to participants array.
 */
export function extractParticipants(detail: FirefliesTranscriptDetail): string[] {
  if (detail.meeting_attendees && detail.meeting_attendees.length > 0) {
    return detail.meeting_attendees.map(
      (a) => a.displayName || a.name || a.email
    ).filter(Boolean)
  }
  return detail.participants || []
}

/**
 * Safely extract summary text. Prefers short_summary, falls back to overview.
 */
export function extractSummary(detail: FirefliesTranscriptDetail): string | null {
  const s = detail.summary
  if (!s) return null
  return s.short_summary || s.overview || s.shorthand_bullet || null
}

/**
 * Safely extract action items as a single string.
 * Handles both string and array responses from API.
 */
export function extractActionItems(detail: FirefliesTranscriptDetail): string | null {
  const raw = detail.summary?.action_items
  if (!raw) return null
  if (Array.isArray(raw)) return raw.join("\n")
  if (typeof raw === "string") return raw
  return null
}

/**
 * Safely extract outline text from the summary.
 */
export function extractOutline(detail: FirefliesTranscriptDetail): string | null {
  return detail.summary?.outline || null
}

/**
 * Safely extract shorthand bullet summary from the summary.
 */
export function extractShorthandBullet(detail: FirefliesTranscriptDetail): string | null {
  return detail.summary?.shorthand_bullet || null
}

/**
 * Safely extract keywords as an array of strings.
 * Handles both array and string responses from API.
 */
export function extractKeywords(detail: FirefliesTranscriptDetail): string[] {
  const raw = detail.summary?.keywords
  if (!raw) return []
  if (Array.isArray(raw)) return raw.filter((k): k is string => typeof k === "string")
  if (typeof raw === "string") return raw.split(",").map((k) => k.trim()).filter(Boolean)
  return []
}

// =============================================
// Client Name Matching (with fuzzy/Levenshtein support)
// =============================================

/**
 * Meeting name pattern: [ClientName | VPx] Meeting Description
 * Extracts "ClientName" from the title.
 * Returns null if the pattern doesn't match.
 */
export function extractClientName(title: string): string | null {
  const match = title.match(/^\[(.+?)\s*\|\s*VPx\]/i)
  if (!match) return null
  return match[1].trim()
}

/**
 * Levenshtein distance between two strings.
 */
function levenshteinDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))

  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      )
    }
  }
  return dp[m][n]
}

/**
 * Similarity ratio between two strings (0 to 1).
 * 1 = identical, 0 = completely different.
 */
function similarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
  return 1 - levenshteinDistance(a, b) / maxLen
}

/**
 * Fuzzy client match: returns true if the extracted client name is
 * similar enough to the filter string.
 *
 * Strategy (in order):
 * 1. Exact match (normalized) → true
 * 2. One contains the other → true
 * 3. Levenshtein similarity >= threshold → true
 */
const FUZZY_THRESHOLD = 0.55

export function fuzzyClientMatch(extracted: string, filter: string): boolean {
  const a = extracted.toLowerCase().trim()
  const b = filter.toLowerCase().trim()

  // Exact
  if (a === b) return true

  // Containment (e.g. filter="Blocks" matches extracted="Blocks RVT")
  if (a.includes(b) || b.includes(a)) return true

  // Levenshtein similarity on full strings
  if (similarity(a, b) >= FUZZY_THRESHOLD) return true

  // Also compare the first word / prefix of extracted against filter
  // e.g. extracted="Block RVT" first word "Block" vs filter "Blocks"
  const firstWordExtracted = a.split(/\s+/)[0]
  const firstWordFilter = b.split(/\s+/)[0]
  if (similarity(firstWordExtracted, firstWordFilter) >= FUZZY_THRESHOLD) return true

  return false
}

/**
 * Cluster client names by fuzzy similarity.
 * Returns a map: canonical name → list of variant names.
 * The canonical name is the most frequently occurring variant.
 */
export function clusterClientNames(names: string[]): Map<string, string[]> {
  const clusters: { canonical: string; variants: string[] }[] = []

  for (const name of names) {
    let matched = false
    for (const cluster of clusters) {
      if (fuzzyClientMatch(name, cluster.canonical)) {
        cluster.variants.push(name)
        matched = true
        break
      }
    }
    if (!matched) {
      clusters.push({ canonical: name, variants: [name] })
    }
  }

  // Pick the most frequent variant as canonical
  const result = new Map<string, string[]>()
  for (const cluster of clusters) {
    const freq = new Map<string, number>()
    for (const v of cluster.variants) {
      const lower = v.toLowerCase().trim()
      freq.set(lower, (freq.get(lower) || 0) + 1)
    }
    let bestName = cluster.variants[0]
    let bestCount = 0
    for (const [lower, count] of freq) {
      if (count > bestCount) {
        bestCount = count
        bestName = cluster.variants.find((v) => v.toLowerCase().trim() === lower) || bestName
      }
    }
    result.set(bestName, cluster.variants)
  }

  return result
}

/**
 * Match a Fireflies transcript title to a client company_name.
 * Uses fuzzy matching for resilience to naming variations.
 */
export function matchClientByTitle(
  title: string,
  clients: { id: string; company_name: string }[]
): { id: string; company_name: string } | null {
  const extracted = extractClientName(title)
  if (!extracted) return null

  return clients.find((c) => fuzzyClientMatch(extracted, c.company_name)) || null
}

/**
 * Concatenate Fireflies sentences into full transcript text with speaker attribution.
 */
export function buildTranscriptText(
  sentences: FirefliesSentence[]
): string {
  return sentences
    .map((s) => `${s.speaker_name}: ${s.text}`)
    .join("\n")
}

/**
 * Format duration in seconds to a human-readable string.
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (hours > 0) {
    return `${hours}h ${minutes}min`
  }
  return `${minutes}min`
}
