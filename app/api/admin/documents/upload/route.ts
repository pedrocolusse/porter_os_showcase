import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// Helper to check if user is admin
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

// Determine file type category based on mime type or extension
function getFileType(mimeType: string, fileName: string): string | null {
  const extension = fileName.split(".").pop()?.toLowerCase()

  // Excel files
  if (
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel") ||
    extension === "xlsx" ||
    extension === "xls" ||
    extension === "csv"
  ) {
    return "excel"
  }

  // PowerPoint files
  if (
    mimeType.includes("presentation") ||
    mimeType.includes("powerpoint") ||
    extension === "pptx" ||
    extension === "ppt"
  ) {
    return "powerpoint"
  }

  // Word files
  if (
    mimeType.includes("word") ||
    mimeType.includes("document") ||
    extension === "docx" ||
    extension === "doc"
  ) {
    return "word"
  }

  // PDF files
  if (mimeType === "application/pdf" || extension === "pdf") {
    return "pdf"
  }

  return null
}

// POST /api/admin/documents/upload - Upload file to Supabase Storage
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File | null
    const section = formData.get("section") as string | null

    if (!file) {
      return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 })
    }

    if (!section) {
      return NextResponse.json({ error: "Seção é obrigatória" }, { status: 400 })
    }

    // Validate file type
    const fileType = getFileType(file.type, file.name)
    const allowedExtensions = ["pdf", "docx", "doc", "xlsx", "xls", "csv", "pptx", "ppt"]
    const extension = file.name.split(".").pop()?.toLowerCase()

    if (!extension || !allowedExtensions.includes(extension)) {
      return NextResponse.json(
        { error: "Tipo de arquivo não permitido. Use: PDF, Word, Excel ou PowerPoint" },
        { status: 400 }
      )
    }

    // Generate unique file path
    const timestamp = Date.now()
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_")
    const filePath = `${section}/${timestamp}_${sanitizedName}`

    // Convert file to ArrayBuffer for upload
    const arrayBuffer = await file.arrayBuffer()
    const buffer = new Uint8Array(arrayBuffer)

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) {
      console.error("Upload error:", uploadError)
      return NextResponse.json({ error: "Erro ao fazer upload do arquivo" }, { status: 500 })
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from("documents").getPublicUrl(filePath)

    return NextResponse.json({
      file_path: filePath,
      file_name: file.name,
      file_size: file.size,
      file_type: fileType,
      public_url: urlData.publicUrl,
      message: "Arquivo enviado com sucesso",
    })
  } catch (error) {
    console.error("Error in upload:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
