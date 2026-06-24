import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExpenseRepository } from '@/repositories/expenseRepository';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    expense: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    }
  }
}));

describe('Repository: ExpenseRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('deve formatar a data como Date e chamar prisma.expense.create', async () => {
      const mockInput = {
        amountCents: 1000,
        description: 'Teste',
        paymentMethod: 'Pix',
        date: '2024-05-10',
        rawText: 'Gastei 10 no pix teste',
        userId: 'user-1'
      };

      await ExpenseRepository.create(mockInput);

      expect(prisma.expense.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          amountCents: 1000,
          description: 'Teste',
          paymentMethod: 'Pix',
          date: new Date('2024-05-10'), // A conversão foi feita!
          userId: 'user-1'
        })
      });
    });
  });

  describe('findByUserId', () => {
    it('deve buscar usando apenas o userId sem filtro de data', async () => {
      await ExpenseRepository.findByUserId('user-1');
      expect(prisma.expense.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        orderBy: { date: 'desc' }
      });
    });

    it('deve aplicar filtros gte e lte se as datas forem fornecidas', async () => {
      const startDate = new Date('2024-05-01');
      const endDate = new Date('2024-05-31');
      
      await ExpenseRepository.findByUserId('user-1', startDate, endDate);
      
      expect(prisma.expense.findMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-1',
          date: {
            gte: startDate,
            lte: endDate
          }
        },
        orderBy: { date: 'desc' }
      });
    });
  });

  describe('updateUserExpense', () => {
    it('não deve atualizar se a despesa não pertencer ao usuário', async () => {
      (prisma.expense.findUnique as any).mockResolvedValueOnce({ id: 'exp-1', userId: 'outro-user' });

      const result = await ExpenseRepository.updateUserExpense('exp-1', 'meu-user', { description: 'Novo' });

      expect(result).toBeNull();
      expect(prisma.expense.update).not.toHaveBeenCalled();
    });

    it('deve atualizar se pertencer ao usuário e remover userId do payload', async () => {
      (prisma.expense.findUnique as any).mockResolvedValueOnce({ id: 'exp-1', userId: 'user-1' });

      await ExpenseRepository.updateUserExpense('exp-1', 'user-1', { 
        description: 'Editado', 
        userId: 'nao-deve-passar' as any // Simulando injeção maliciosa 
      });

      expect(prisma.expense.update).toHaveBeenCalledWith({
        where: { id: 'exp-1' },
        data: { description: 'Editado' } // userId deve ter sido deletado
      });
    });
  });
});
