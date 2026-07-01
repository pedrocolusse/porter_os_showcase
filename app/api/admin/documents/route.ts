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
    return { isAdmin: false, user, error: "Apenas administradores podem gerenciar documentos" }
  }

  return { isAdmin: true, user, error: null }
}

// GET /api/admin/documents - Get all documents (including inactive) for admin
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    // Get section from query params
    const { searchParams } = new URL(request.url)
    const section = searchParams.get("section")

    let query = supabase
      .from("documents")
      .select("*")
      .order("display_order", { ascending: false })
      .order("created_at", { ascending: false })

    if (section) {
      query = query.eq("section", section)
    }

    const { data: documents, error } = await query

    if (error) {
      console.error("Error fetching documents:", error)
      return NextResponse.json({ error: "Erro ao buscar documentos" }, { status: 500 })
    }

    return NextResponse.json({ documents })
  } catch (error) {
    console.error("Error in admin documents GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST /api/admin/documents - Create document (metadata only, file upload separate)
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, user, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const {
      title,
      description,
      document_type,
      file_type,
      file_path,
      file_name,
      file_size,
      link_url,
      section,
      category,
      icon_name,
      icon_color,
      is_active,
      display_order,
    } = body

    if (!title || !section || !document_type) {
      return NextResponse.json({ error: "Título, seção e tipo são obrigatórios" }, { status: 400 })
    }

    if (document_type === "file" && (!file_path || !file_name)) {
      return NextResponse.json({ error: "Arquivo é obrigatório para documentos do tipo arquivo" }, { status: 400 })
    }

    if (document_type === "link" && !link_url) {
      return NextResponse.json({ error: "URL é obrigatório para documentos do tipo link" }, { status: 400 })
    }

    const { data: document, error } = await supabase
      .from("documents")
      .insert({
        title,
        description: description || null,
        document_type,
        file_type: file_type || null,
        file_path: file_path || null,
        file_name: file_name || null,
        file_size: file_size || null,
        link_url: link_url || null,
        section,
        category: category || null,
        icon_name: icon_name || "FileText",
        icon_color: icon_color || "blue",
        is_active: is_active !== false,
        display_order: display_order || 0,
        created_by: user!.id,
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating document:", error)
      return NextResponse.json({ error: "Erro ao criar documento" }, { status: 500 })
    }

    return NextResponse.json({ document, message: "Documento criado com sucesso" })
  } catch (error) {
    console.error("Error in admin documents POST:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// PUT /api/admin/documents - Update document
export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const {
      id,
      title,
      description,
      document_type,
      file_type,
      file_path,
      file_name,
      file_size,
      link_url,
      section,
      category,
      icon_name,
      icon_color,
      is_active,
      display_order,
    } = body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    if (!title || !section || !document_type) {
      return NextResponse.json({ error: "Título, seção e tipo são obrigatórios" }, { status: 400 })
    }

    const { data: document, error } = await supabase
      .from("documents")
      .update({
        title,
        description: description || null,
        document_type,
        file_type: file_type || null,
        file_path: file_path || null,
        file_name: file_name || null,
        file_size: file_size || null,
        link_url: link_url || null,
        section,
        category: category || null,
        icon_name: icon_name || "FileText",
        icon_color: icon_color || "blue",
        is_active: is_active !== false,
        display_order: display_order || 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating document:", error)
      return NextResponse.json({ error: "Erro ao atualizar documento" }, { status: 500 })
    }

    return NextResponse.json({ document, message: "Documento atualizado com sucesso" })
  } catch (error) {
    console.error("Error in admin documents PUT:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// DELETE /api/admin/documents - Delete document
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    // First get the document to check if it has a file
    const { data: doc } = await supabase
      .from("documents")
      .select("file_path, document_type")
      .eq("id", id)
      .single()

    // Delete the file from storage if it exists
    if (doc?.document_type === "file" && doc?.file_path) {
      const { error: storageError } = await supabase.storage
        .from("documents")
        .remove([doc.file_path])

      if (storageError) {
        console.error("Error deleting file from storage:", storageError)
        // Continue with deleting the record even if file deletion fails
      }
    }

    const { error } = await supabase.from("documents").delete().eq("id", id)

    if (error) {
      console.error("Error deleting document:", error)
      return NextResponse.json({ error: "Erro ao excluir documento" }, { status: 500 })
    }

    return NextResponse.json({ message: "Documento excluído com sucesso" })
  } catch (error) {
    console.error("Error in admin documents DELETE:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
