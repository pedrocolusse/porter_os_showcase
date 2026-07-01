import { OFXTransaction } from "@/types"

export function parseOFX(rawContent: ArrayBuffer): OFXTransaction[] {
  // Try windows-1252 (cp1252) first - most Brazilian bank OFX files use this
  let text: string
  try {
    const decoder = new TextDecoder("windows-1252")
    text = decoder.decode(rawContent)
  } catch {
    const decoder = new TextDecoder("utf-8")
    text = decoder.decode(rawContent)
  }

  // Check if OFX 2.x (XML-based)
  const trimmed = text.trimStart()
  if (trimmed.startsWith("<?xml") || trimmed.startsWith("<OFX")) {
    return parseOFXXml(text)
  }

  // OFX 1.x (SGML-based)
  return parseOFXSgml(text)
}

function parseOFXSgml(text: string): OFXTransaction[] {
  const transactions: OFXTransaction[] = []
  const stmtTrnRegex = /<STMTTRN>([\s\S]*?)(<\/STMTTRN>|(?=<STMTTRN>))/gi
  let match: RegExpExecArray | null

  while ((match = stmtTrnRegex.exec(text)) !== null) {
    const block = match[1]

    const type = extractSgmlTag(block, "TRNTYPE")
    const dateRaw = extractSgmlTag(block, "DTPOSTED")
    const amountStr = extractSgmlTag(block, "TRNAMT")
    const id = extractSgmlTag(block, "FITID")
    const description = extractSgmlTag(block, "MEMO") || extractSgmlTag(block, "NAME") || ""

    const amount = parseFloat(amountStr) || 0
    const date = parseOFXDate(dateRaw)

    // Skip balance entries
    if (description.toLowerCase().includes("saldo")) continue

    transactions.push({
      date,
      type: type.charAt(0).toUpperCase() + type.slice(1).toLowerCase(),
      description: description.trim(),
      amount,
      id,
    })
  }

  return transactions
}

function parseOFXXml(text: string): OFXTransaction[] {
  const transactions: OFXTransaction[] = []
  const parser = new DOMParser()
  const doc = parser.parseFromString(text, "text/xml")
  const stmtTrns = doc.getElementsByTagName("STMTTRN")

  for (let i = 0; i < stmtTrns.length; i++) {
    const node = stmtTrns[i]
    const type = getXmlText(node, "TRNTYPE")
    const dateRaw = getXmlText(node, "DTPOSTED")
    const amountStr = getXmlText(node, "TRNAMT")
    const id = getXmlText(node, "FITID")
    const description = getXmlText(node, "MEMO") || getXmlText(node, "NAME") || ""

    const amount = parseFloat(amountStr) || 0
    const date = parseOFXDate(dateRaw)

    if (description.toLowerCase().includes("saldo")) continue

    transactions.push({
      date,
      type: type.charAt(0).toUpperCase() + type.slice(1).toLowerCase(),
      description: description.trim(),
      amount,
      id,
    })
  }

  return transactions
}

function extractSgmlTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}>([^<\\n\\r]+)`, "i")
  const match = block.match(regex)
  return match ? match[1].trim() : ""
}

function getXmlText(parent: Element, tag: string): string {
  const el = parent.getElementsByTagName(tag)[0]
  return el?.textContent?.trim() || ""
}

function parseOFXDate(raw: string): string {
  if (!raw || raw.length < 8) return ""
  const year = raw.substring(0, 4)
  const month = raw.substring(4, 6)
  const day = raw.substring(6, 8)
  return `${day}/${month}/${year}`
}
