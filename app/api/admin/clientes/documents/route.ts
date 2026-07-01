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
    return { isAdmin: false, user, error: "Apenas administradores podem gerenciar documentos de clientes" }
  }

  return { isAdmin: true, user, error: null }
}

// GET /api/admin/clientes/documents?client_id=xxx&tag=optional
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("client_id")
    const tag = searchParams.get("tag")

    if (!clientId) {
      return NextResponse.json({ error: "client_id é obrigatório" }, { status: 400 })
    }

    let query = supabase
      .from("client_documents")
      .select("*, client_document_tags(id, tag)")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })

    const { data: documents, error } = await query

    if (error) {
      console.error("Error fetching client documents:", error)
      return NextResponse.json({ error: "Erro ao buscar documentos" }, { status: 500 })
    }

    // Filter by tag if provided
    let filteredDocs = documents || []
    if (tag) {
      filteredDocs = filteredDocs.filter((doc) =>
        doc.client_document_tags?.some(
          (t: { tag: string }) => t.tag.toLowerCase() === tag.toLowerCase()
        )
      )
    }

    // Map tags to a cleaner format
    const docsWithTags = filteredDocs.map((doc) => ({
      ...doc,
      tags: doc.client_document_tags || [],
      client_document_tags: undefined,
    }))

    return NextResponse.json({ documents: docsWithTags })
  } catch (error) {
    console.error("Error in admin clientes documents GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST /api/admin/clientes/documents - Create document metadata (after upload)
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, user, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const {
      client_id,
      title,
      description,
      file_path,
      file_name,
      file_size,
      file_type,
      mime_type,
      version,
      tags,
    } = body

    if (!client_id || !title || !file_path || !file_name) {
      return NextResponse.json(
        { error: "client_id, título, file_path e file_name são obrigatórios" },
        { status: 400 }
      )
    }

    const { data: document, error } = await supabase
      .from("client_documents")
      .insert({
        client_id,
        title,
        description: description || null,
        file_path,
        file_name,
        file_size: file_size || null,
        file_type: file_type || null,
        mime_type: mime_type || null,
        version: version || 1,
        created_by: user!.id,
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating client document:", error)
      return NextResponse.json({ error: "Erro ao criar documento" }, { status: 500 })
    }

    // Insert tags if provided
    if (tags && Array.isArray(tags) && tags.length > 0) {
      const tagInserts = tags
        .map((t: string) => t.trim())
        .filter((t: string) => t.length > 0)
        .map((t: string) => ({
          document_id: document.id,
          tag: t,
        }))

      if (tagInserts.length > 0) {
        const { error: tagError } = await supabase
          .from("client_document_tags")
          .insert(tagInserts)

        if (tagError) {
          console.error("Error inserting tags:", tagError)
        }
      }
    }

    return NextResponse.json({ document, message: "Documento criado com sucesso" }, { status: 201 })
  } catch (error) {
    console.error("Error in admin clientes documents POST:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// PUT /api/admin/clientes/documents - Update document metadata and tags
export async function PUT(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const { id, title, description, tags, is_active } = body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    if (!title) {
      return NextResponse.json({ error: "Título é obrigatório" }, { status: 400 })
    }

    const { data: document, error } = await supabase
      .from("client_documents")
      .update({
        title,
        description: description || null,
        is_active: is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating client document:", error)
      return NextResponse.json({ error: "Erro ao atualizar documento" }, { status: 500 })
    }

    // Sync tags if provided
    if (tags && Array.isArray(tags)) {
      await supabase.from("client_document_tags").delete().eq("document_id", id)

      const tagInserts = tags
        .map((t: string) => t.trim())
        .filter((t: string) => t.length > 0)
        .map((t: string) => ({
          document_id: id,
          tag: t,
        }))

      if (tagInserts.length > 0) {
        const { error: tagError } = await supabase
          .from("client_document_tags")
          .insert(tagInserts)

        if (tagError) {
          console.error("Error syncing tags:", tagError)
        }
      }
    }

    return NextResponse.json({ document, message: "Documento atualizado com sucesso" })
  } catch (error) {
    console.error("Error in admin clientes documents PUT:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// DELETE /api/admin/clientes/documents - Delete a document and its file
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

    // Get file path before deleting
    const { data: doc } = await supabase
      .from("client_documents")
      .select("file_path")
      .eq("id", id)
      .single()

    if (doc?.file_path) {
      const { error: storageError } = await supabase.storage
        .from("clientes")
        .remove([doc.file_path])

      if (storageError) {
        console.error("Error deleting file from storage:", storageError)
      }
    }

    // Delete document (CASCADE handles tags)
    const { error } = await supabase.from("client_documents").delete().eq("id", id)

    if (error) {
      console.error("Error deleting client document:", error)
      return NextResponse.json({ error: "Erro ao excluir documento" }, { status: 500 })
    }

    return NextResponse.json({ message: "Documento excluído com sucesso" })
  } catch (error) {
    console.error("Error in admin clientes documents DELETE:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
