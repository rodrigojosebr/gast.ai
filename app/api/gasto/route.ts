import { NextResponse } from "next/server";
import { centsToBRL } from "@/lib/gastos";
import { parseExpenseText } from "@/services/aiParserService";
import { ExpenseRepository } from "@/repositories/expenseRepository";
import { createExpenseSchema } from "@/schemas/expenseSchema";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import globalLimiter from "@/lib/rateLimiter";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user || !(session.user as any).id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id as string;
    
    // Pega os parâmetros da URL para filtrar por período (ex: ?from=2024-01&to=2024-01)
    const { searchParams } = new URL(req.url);
    const fromMonth = searchParams.get('from');
    const toMonth = searchParams.get('to');

    let startDate, endDate;

    if (fromMonth && toMonth) {
      // fromMonth / toMonth geralmente vêm como "YYYY-MM"
      startDate = new Date(`${fromMonth}-01T00:00:00.000Z`);
      
      // Para o endDate, pegamos o último dia do mês indicado
      const [yearStr, monthStr] = toMonth.split('-');
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);
      // O dia 0 do mês seguinte é o último dia do mês atual
      endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
    }

    const expenses = await ExpenseRepository.findByUserId(userId, startDate, endDate);

    return NextResponse.json(expenses);
  } catch (e: any) {
    console.error("Erro no GET /api/gasto:", e);
    return NextResponse.json({ error: "Erro ao buscar gastos" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user || !(session.user as any).id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id as string;
    const userName = session.user.name || "Usuário";

    // Proteção contra Denial of Wallet: limite de 10 requisições por minuto por usuário
    const rateLimitKey = `gasto:post:${userId}`;
    const limitResult = globalLimiter.isAllowed(rateLimitKey, 10, 60 * 1000);
    if (!limitResult.allowed) {
      const waitSeconds = Math.ceil((limitResult.resetTime - Date.now()) / 1000);
      return NextResponse.json(
        { error: `Limite de áudios/mensagens excedido. Aguarde ${waitSeconds} segundos para usar a IA novamente.` },
        { status: 429 }
      );
    }

    const timeZone = req.headers.get("x-timezone") || 'America/Sao_Paulo';
    const body = await req.json().catch(() => ({}));
    const text = String(body.text ?? body.valor ?? "").trim();
    if (!text) return NextResponse.json({ error: "Missing text" }, { status: 400 });

    // Chama o Google Gemini (IA)
    const parsedExpense = await parseExpenseText(text, timeZone);
    if (!parsedExpense || parsedExpense.amountCents == null) {
      return NextResponse.json({ error: "Não consegui extrair as informações do seu gasto (valor, descrição). Tente falar de forma mais clara." }, { status: 400 });
    }

    // 1. Prepara os dados brutos para validação
    const expenseData = {
      ...parsedExpense,
      rawText: text,
      userId: userId
    };

    // 2. Validação Estrita (Zod)
    const validationResult = createExpenseSchema.safeParse(expenseData);
    if (!validationResult.success) {
      console.error("Zod Error", validationResult.error);
      return NextResponse.json({ error: "Dados extraídos pela IA são inválidos pro banco." }, { status: 400 });
    }

    // 3. Salva no banco PostgreSQL usando Arquitetura Limpa
    const savedExpense = await ExpenseRepository.create(validationResult.data);

    // 4. Cálculo do Total Mensal Otimizado (Busca apenas o mês atual do banco)
    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
    const endOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
    
    const monthlyExpenses = await ExpenseRepository.findByUserId(userId, startOfMonth, endOfMonth);
    const monthlyTotalCents = monthlyExpenses.reduce((acc, exp) => acc + exp.amountCents, 0);

    // 5. Devolve para o front-end (adaptando para a interface que ele já espera)
    const event = {
      id: savedExpense.id,
      user: { id: userId, name: userName },
      date: savedExpense.date.toISOString().split('T')[0].split('-').reverse().join('/'),
      amountCents: savedExpense.amountCents,
      amountBRL: centsToBRL(savedExpense.amountCents),
      description: savedExpense.description,
      paymentMethod: savedExpense.paymentMethod,
    };

    return NextResponse.json({
      ok: true,
      event,
      monthlyTotalBRL: centsToBRL(monthlyTotalCents)
    });
  } catch (e: any) {
    console.error("Erro Crítico na Rota de Gastos:", e);
    return NextResponse.json({ error: e?.message ?? "Erro" }, { status: 500 });
  }
}
