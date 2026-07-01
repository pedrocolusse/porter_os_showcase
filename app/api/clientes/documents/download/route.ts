import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

const CONTENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  txt: "text/plain",
}

// GET /api/clientes/documents/download?id=xxx
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    // Fetch document record — RLS on client_documents checks user access
    const { data: doc, error: docError } = await supabase
      .from("client_documents")
      .select("file_path, file_name, mime_type, client_id")
      .eq("id", id)
      .single()

    if (docError || !doc) {
      return NextResponse.json({ error: "Documento não encontrado" }, { status: 404 })
    }

    // Also verify user can access this client (RLS double-check)
    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select("id")
      .eq("id", doc.client_id)
      .eq("is_active", true)
      .single()

    if (clientError || !client) {
      return NextResponse.json({ error: "Sem acesso a este documento" }, { status: 403 })
    }

    // Download from private bucket using admin-level storage access
    // Note: We use the server client which has service role access for storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("clientes")
      .download(doc.file_path)

    if (downloadError || !fileData) {
      console.error("Download error:", downloadError)
      return NextResponse.json({ error: "Erro ao baixar arquivo" }, { status: 500 })
    }

    const extension = doc.file_name.split(".").pop()?.toLowerCase() || ""
    const contentType = doc.mime_type || CONTENT_TYPES[extension] || "application/octet-stream"

    const arrayBuffer = await fileData.arrayBuffer()

    return new NextResponse(arrayBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${doc.file_name}"`,
      },
    })
  } catch (error) {
    console.error("Error in download:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
