import * as XLSX from "xlsx"

export interface ExtractedDocument {
  type: "text"
  fileName: string
  content: string
}

export interface ExtractedImage {
  type: "image"
  fileName: string
  mediaType: "image/png" | "image/jpeg" | "image/gif" | "image/webp"
  base64: string
}

export type ExtractedContent = ExtractedDocument | ExtractedImage

const IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/gif", "image/webp"]

export async function extractDocumentContent(
  fileData: Blob,
  fileName: string,
  mimeType: string
): Promise<ExtractedContent> {
  try {
    // Images: return as base64 for Claude vision
    if (IMAGE_MIME_TYPES.includes(mimeType)) {
      const arrayBuffer = await fileData.arrayBuffer()
      const base64 = Buffer.from(arrayBuffer).toString("base64")
      const mediaType = mimeType === "image/jpg" ? "image/jpeg" : mimeType
      return {
        type: "image",
        fileName,
        mediaType: mediaType as ExtractedImage["mediaType"],
        base64,
      }
    }

    // Text files
    if (mimeType === "text/plain" || fileName.endsWith(".txt")) {
      const text = await fileData.text()
      return { type: "text", fileName, content: text }
    }

    // CSV files
    if (mimeType === "text/csv" || fileName.endsWith(".csv")) {
      const text = await fileData.text()
      return { type: "text", fileName, content: text }
    }

    // PDF files
    if (mimeType === "application/pdf" || fileName.endsWith(".pdf")) {
      const text = await extractPdfText(fileData)
      return { type: "text", fileName, content: text }
    }

    // Word documents (.docx)
    if (
      mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName.endsWith(".docx")
    ) {
      const text = await extractDocxText(fileData)
      return { type: "text", fileName, content: text }
    }

    // Excel files (.xlsx, .xls)
    if (
      mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      mimeType === "application/vnd.ms-excel" ||
      fileName.endsWith(".xlsx") ||
      fileName.endsWith(".xls")
    ) {
      const text = await extractExcelText(fileData)
      return { type: "text", fileName, content: text }
    }

    // PowerPoint files (.pptx)
    if (
      mimeType === "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
      fileName.endsWith(".pptx")
    ) {
      const text = await extractPptxText(fileData)
      return { type: "text", fileName, content: text }
    }

    // Fallback: try to read as text
    try {
      const text = await fileData.text()
      if (text && text.length > 0) {
        return { type: "text", fileName, content: text }
      }
    } catch {
      // ignore
    }

    return { type: "text", fileName, content: `[Formato não suportado para extração de texto: ${mimeType}]` }
  } catch (error) {
    console.error(`[document-extractor] Error extracting ${fileName}:`, error)
    return { type: "text", fileName, content: `[Erro na extração de texto: ${fileName}]` }
  }
}

async function extractPdfText(fileData: Blob): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require("pdf-parse")
  const buffer = Buffer.from(await fileData.arrayBuffer())
  const result = await pdfParse(buffer)
  return result.text
}

async function extractDocxText(fileData: Blob): Promise<string> {
  const mammoth = await import("mammoth")
  const buffer = Buffer.from(await fileData.arrayBuffer())
  const result = await mammoth.extractRawText({ buffer })
  return result.value
}

async function extractExcelText(fileData: Blob): Promise<string> {
  const buffer = Buffer.from(await fileData.arrayBuffer())
  const workbook = XLSX.read(buffer, { type: "buffer" })
  const parts: string[] = []

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const csv = XLSX.utils.sheet_to_csv(sheet)
    parts.push(`--- Planilha: ${sheetName} ---\n${csv}`)
  }

  return parts.join("\n\n")
}

async function extractPptxText(fileData: Blob): Promise<string> {
  try {
    const JSZip = (await import("jszip")).default
    const buffer = Buffer.from(await fileData.arrayBuffer())
    const zip = await JSZip.loadAsync(buffer)

    const texts: string[] = []
    const slideFiles = Object.keys(zip.files)
      .filter((f) => f.match(/^ppt\/slides\/slide\d+\.xml$/))
      .sort()

    for (const slideFile of slideFiles) {
      const xml = await zip.files[slideFile].async("string")
      // Extract text content from XML tags
      const textMatches = xml.match(/<a:t>([^<]*)<\/a:t>/g)
      if (textMatches) {
        const slideText = textMatches
          .map((m) => m.replace(/<\/?a:t>/g, ""))
          .join(" ")
        const slideNum = slideFile.match(/slide(\d+)/)?.[1]
        texts.push(`--- Slide ${slideNum} ---\n${slideText}`)
      }
    }

    return texts.join("\n\n") || "[PowerPoint sem texto extraível]"
  } catch {
    return "[Falha na extração de texto do PowerPoint]"
  }
}
