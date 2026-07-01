import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/documents/download?id=xxx - Download file with correct filename
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    const supabase = await createClient()

    // Get document metadata
    const { data: doc, error: docError } = await supabase
      .from("documents")
      .select("file_path, file_name, document_type")
      .eq("id", id)
      .eq("is_active", true)
      .single()

    if (docError || !doc) {
      return NextResponse.json({ error: "Documento não encontrado" }, { status: 404 })
    }

    if (doc.document_type !== "file" || !doc.file_path) {
      return NextResponse.json({ error: "Este documento não é um arquivo" }, { status: 400 })
    }

    // Download file from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("documents")
      .download(doc.file_path)

    if (downloadError || !fileData) {
      console.error("Download error:", downloadError)
      return NextResponse.json({ error: "Erro ao baixar arquivo" }, { status: 500 })
    }

    // Get the file extension to determine content type
    const extension = doc.file_name?.split(".").pop()?.toLowerCase() || ""
    const contentTypes: Record<string, string> = {
      pdf: "application/pdf",
      doc: "application/msword",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xls: "application/vnd.ms-excel",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      csv: "text/csv",
      ppt: "application/vnd.ms-powerpoint",
      pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    }

    const contentType = contentTypes[extension] || "application/octet-stream"

    // Return file with correct filename
    return new NextResponse(fileData, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${encodeURIComponent(doc.file_name || "download")}"`,
      },
    })
  } catch (error) {
    console.error("Error in download:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
