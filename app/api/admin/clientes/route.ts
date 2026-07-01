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
    return { isAdmin: false, user, error: "Apenas administradores podem gerenciar clientes" }
  }

  return { isAdmin: true, user, error: null }
}

// GET /api/admin/clientes - List all clients or get single client by id
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const search = searchParams.get("search")
    const status = searchParams.get("status") || "all"

    // Single client fetch
    if (id) {
      const { data: client, error } = await supabase
        .from("clients")
        .select("*")
        .eq("id", id)
        .single()

      if (error) {
        console.error("Error fetching client:", error)
        return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 })
      }

      return NextResponse.json({ client })
    }

    // List all clients
    let query = supabase
      .from("clients")
      .select("*")
      .order("company_name", { ascending: true })

    if (status === "active") {
      query = query.eq("is_active", true)
    } else if (status === "archived") {
      query = query.eq("is_active", false)
    }

    if (search) {
      query = query.ilike("company_name", `%${search}%`)
    }

    const { data: clients, error } = await query

    if (error) {
      console.error("Error fetching clients:", error)
      return NextResponse.json({ error: "Erro ao buscar clientes" }, { status: 500 })
    }

    return NextResponse.json({ clients })
  } catch (error) {
    console.error("Error in admin clientes GET:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST /api/admin/clientes - Create a new client
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { isAdmin, user, error: adminError } = await checkAdmin(supabase)

    if (!isAdmin) {
      return NextResponse.json({ error: adminError }, { status: 403 })
    }

    const body = await request.json()
    const {
      company_name,
      contact_name,
      contact_email,
      phone,
      sector,
      engagement_start_date,
      notes,
      drive_folder_path,
      is_active,
    } = body

    if (!company_name) {
      return NextResponse.json({ error: "Nome da empresa é obrigatório" }, { status: 400 })
    }

    const { data: client, error } = await supabase
      .from("clients")
      .insert({
        company_name,
        contact_name: contact_name || null,
        contact_email: contact_email || null,
        phone: phone || null,
        sector: sector || null,
        engagement_start_date: engagement_start_date || null,
        notes: notes || null,
        drive_folder_path: drive_folder_path || null,
        is_active: is_active !== false,
        created_by: user!.id,
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating client:", error)
      return NextResponse.json({ error: "Erro ao criar cliente" }, { status: 500 })
    }

    return NextResponse.json({ client, message: "Cliente criado com sucesso" }, { status: 201 })
  } catch (error) {
    console.error("Error in admin clientes POST:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// PUT /api/admin/clientes - Update a client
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
      company_name,
      contact_name,
      contact_email,
      phone,
      sector,
      engagement_start_date,
      notes,
      drive_folder_path,
      is_active,
    } = body

    if (!id) {
      return NextResponse.json({ error: "ID é obrigatório" }, { status: 400 })
    }

    if (!company_name) {
      return NextResponse.json({ error: "Nome da empresa é obrigatório" }, { status: 400 })
    }

    const { data: client, error } = await supabase
      .from("clients")
      .update({
        company_name,
        contact_name: contact_name || null,
        contact_email: contact_email || null,
        phone: phone || null,
        sector: sector || null,
        engagement_start_date: engagement_start_date || null,
        notes: notes || null,
        drive_folder_path: drive_folder_path || null,
        is_active: is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating client:", error)
      return NextResponse.json({ error: "Erro ao atualizar cliente" }, { status: 500 })
    }

    return NextResponse.json({ client, message: "Cliente atualizado com sucesso" })
  } catch (error) {
    console.error("Error in admin clientes PUT:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// DELETE /api/admin/clientes - Delete a client and all associated files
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

    // Fetch all client documents to clean up storage files
    const { data: docs } = await supabase
      .from("client_documents")
      .select("file_path")
      .eq("client_id", id)

    if (docs && docs.length > 0) {
      const filePaths = docs.map((d) => d.file_path).filter(Boolean)
      if (filePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("clientes")
          .remove(filePaths)

        if (storageError) {
          console.error("Error deleting files from storage:", storageError)
        }
      }
    }

    // Delete client (CASCADE handles client_documents, client_squads, client_users, etc.)
    const { error } = await supabase.from("clients").delete().eq("id", id)

    if (error) {
      console.error("Error deleting client:", error)
      return NextResponse.json({ error: "Erro ao excluir cliente" }, { status: 500 })
    }

    return NextResponse.json({ message: "Cliente excluído com sucesso" })
  } catch (error) {
    console.error("Error in admin clientes DELETE:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
