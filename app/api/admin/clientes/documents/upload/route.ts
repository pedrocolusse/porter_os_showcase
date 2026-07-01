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
    return { isAdmin: false, user, error: "Apenas administradores podem fazer upload de arquivos" }
  }

  return { isAdmin: true, user, error: null }
}

function getFileType(mimeType: string, fileName: string): string | null {
  const extension = fileName.split(".").pop()?.toLowerCase()

  if (
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel") ||
    extension === "xlsx" ||
    extension === "xls" ||
    extension === "csv"
  ) {
    return "excel"
  }

  if (
    mimeType.includes("presentation") ||
    mimeType.includes("powerpoint") ||
    extension === "pptx" ||
    extension === "ppt"
  ) {
    return "powerpoint"
  }

  if (
    mimeType.includes("word") ||
    mimeType.includes("document") ||
    extension === "docx" ||
    extension === "doc"
  ) {
    return "word"
  }

  if (mimeType === "application/pdf" || extension === "pdf") {
    return "pdf"
  }

  if (mimeType.startsWith("image/") || ["png", "jpg", "jpeg", "gif"].includes(extension || "")) {
    return "image"
  }

  return "other"
}

// POST /api/admin/clientes/documents/upload - Upload file to clientes bucket
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File | null
    const clientId = formData.get("client_id") as string | null

    if (!file) {
      return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 })
    }

    if (!clientId) {
      return NextResponse.json({ error: "client_id é obrigatório" }, { status: 400 })
    }

    // Validate file type
    const allowedExtensions = [
      "pdf", "docx", "doc", "xlsx", "xls", "csv", "pptx", "ppt",
      "png", "jpg", "jpeg", "gif", "txt",
    ]
    const extension = file.name.split(".").pop()?.toLowerCase()

    if (!extension || !allowedExtensions.includes(extension)) {
      return NextResponse.json(
        { error: "Tipo de arquivo não permitido. Use: PDF, Word, Excel, PowerPoint, imagens ou texto" },
        { status: 400 }
      )
    }

    const fileType = getFileType(file.type, file.name)

    // Generate unique file path: {client_id}/{timestamp}_{sanitized_name}
    const timestamp = Date.now()
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_")
    const filePath = `${clientId}/${timestamp}_${sanitizedName}`

    // Convert file to ArrayBuffer for upload
    const arrayBuffer = await file.arrayBuffer()
    const buffer = new Uint8Array(arrayBuffer)

    // Upload to private clientes bucket
    const { error: uploadError } = await supabase.storage
      .from("clientes")
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) {
      console.error("Upload error:", uploadError)
      return NextResponse.json({ error: "Erro ao fazer upload do arquivo" }, { status: 500 })
    }

    return NextResponse.json({
      file_path: filePath,
      file_name: file.name,
      file_size: file.size,
      file_type: fileType,
      mime_type: file.type,
      message: "Arquivo enviado com sucesso",
    })
  } catch (error) {
    console.error("Error in upload:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
