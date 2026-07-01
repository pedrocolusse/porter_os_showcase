import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

async function checkAdmin(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { isAdmin: false, user: null, error: "Não autenticado" }
  }

  const { data: adminData } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .single()

  if (!adminData) {
    return { isAdmin: false, user, error: "Apenas administradores podem acessar arquivos de clientes" }
  }

  return { isAdmin: true, user, error: null }
}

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

// GET /api/admin/clientes/documents/download?id=xxx
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    // Fetch document record
    const { data: doc, error: docError } = await supabase
      .from("client_documents")
      .select("file_path, file_name, mime_type")
      .eq("id", id)
      .single()

    if (docError || !doc) {
      return NextResponse.json({ error: "Documento não encontrado" }, { status: 404 })
    }

    // Download from private bucket
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("clientes")
      .download(doc.file_path)

    if (downloadError || !fileData) {
      console.error("Download error:", downloadError)
      return NextResponse.json({ error: "Erro ao baixar arquivo" }, { status: 500 })
    }

    // Determine content type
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
