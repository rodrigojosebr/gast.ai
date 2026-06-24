import { prisma } from '../lib/prisma';
import { CreateExpenseInput } from '../schemas/expenseSchema';

export const ExpenseRepository = {
  // Cria um novo gasto no banco de dados
  async create(data: CreateExpenseInput) {
    // Converte a string YYYY-MM-DD do Zod para o objeto Date do Prisma
    const dateObj = new Date(data.date);

    return await prisma.expense.create({
      data: {
        amountCents: data.amountCents,
        description: data.description,
        paymentMethod: data.paymentMethod,
        date: dateObj,
        rawText: data.rawText,
        userId: data.userId
      }
    });
  },

  // Busca todos os gastos de um usuário específico, com opção de filtro por data
  async findByUserId(userId: string, startDate?: Date, endDate?: Date) {
    const whereClause: any = { userId };
    
    if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) whereClause.date.gte = startDate;
      if (endDate) whereClause.date.lte = endDate;
    }

    return await prisma.expense.findMany({
      where: whereClause,
      orderBy: { date: 'desc' }
    });
  },

  // Atualiza um gasto garantindo que pertença ao usuário
  async updateUserExpense(id: string, userId: string, data: Partial<CreateExpenseInput>) {
    const expense = await prisma.expense.findUnique({
      where: { id }
    });

    if (!expense || expense.userId !== userId) {
      return null;
    }

    const updateData: any = { ...data };
    if (data.date) {
      updateData.date = new Date(data.date);
    }

    // Removendo campos que não devem ser atualizados diretamente se vierem no data
    delete updateData.userId;

    return await prisma.expense.update({
      where: { id },
      data: updateData
    });
  },

  // Deleta um gasto garantindo que pertença ao usuário
  async deleteUserExpense(id: string, userId: string) {
    // Primeiro verifica se o gasto existe e é do usuário
    const expense = await prisma.expense.findUnique({
      where: { id }
    });

    if (!expense || expense.userId !== userId) {
      return null; // Não autorizado ou não encontrado
    }

    return await prisma.expense.delete({
      where: { id }
    });
  }
};
