import { NextResponse } from "next/server";
import { ExpenseRepository } from "@/repositories/expenseRepository";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { createExpenseSchema } from "@/schemas/expenseSchema";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user || !(session.user as any).id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id as string;
    const { id } = await params;

    const deleted = await ExpenseRepository.deleteUserExpense(id, userId);

    if (!deleted) {
      return NextResponse.json({ error: "Gasto não encontrado ou não autorizado" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("Erro no DELETE /api/gasto/[id]:", e);
    return NextResponse.json({ error: "Erro ao deletar gasto" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user || !(session.user as any).id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id as string;
    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    // Validação estrita com Zod (usamos partial para permitir atualizar apenas alguns campos)
    const updateSchema = createExpenseSchema.partial();
    const validation = updateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Dados inválidos para atualização", details: validation.error.format() },
        { status: 400 }
      );
    }

    // Garantimos que o userId do payload validado seja ignorado (não permitimos trocar o dono)
    const { userId: _, ...updatableData } = validation.data;

    if (Object.keys(updatableData).length === 0) {
      return NextResponse.json({ error: "Nenhum dado válido para atualizar" }, { status: 400 });
    }

    const updated = await ExpenseRepository.updateUserExpense(id, userId, updatableData);

    if (!updated) {
      return NextResponse.json({ error: "Gasto não encontrado ou não autorizado" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, event: updated });
  } catch (e: any) {
    console.error("Erro no PUT /api/gasto/[id]:", e);
    return NextResponse.json({ error: "Erro ao editar gasto" }, { status: 500 });
  }
}
