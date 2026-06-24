import { describe, it, expect } from 'vitest';
import { createExpenseSchema } from '@/schemas/expenseSchema';

describe('Schema: expenseSchema', () => {
  const validPayload = {
    amountCents: 5000,
    description: 'Gasolina',
    paymentMethod: 'Cartão de Crédito',
    date: '2024-03-15',
    rawText: 'Gastei 50 reais de gasolina no cartão dia 15',
    userId: '123e4567-e89b-12d3-a456-426614174000' // UUID válido
  };

  it('deve validar um payload correto', () => {
    const result = createExpenseSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  describe('Validação de amountCents', () => {
    it('deve falhar se for negativo', () => {
      const result = createExpenseSchema.safeParse({ ...validPayload, amountCents: -100 });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('O valor deve ser um número inteiro e positivo');
      }
    });

    it('deve falhar se não for inteiro', () => {
      const result = createExpenseSchema.safeParse({ ...validPayload, amountCents: 50.5 });
      expect(result.success).toBe(false);
    });
  });

  describe('Validação de description e paymentMethod', () => {
    it('deve falhar se description for vazia', () => {
      const result = createExpenseSchema.safeParse({ ...validPayload, description: '' });
      expect(result.success).toBe(false);
    });

    it('deve falhar se paymentMethod for vazio', () => {
      const result = createExpenseSchema.safeParse({ ...validPayload, paymentMethod: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('Validação de date', () => {
    it('deve falhar se não seguir o formato YYYY-MM-DD', () => {
      const invalidDates = ['15/03/2024', '2024/03/15', '03-15-2024', '24-03-15'];
      
      invalidDates.forEach(dateStr => {
        const result = createExpenseSchema.safeParse({ ...validPayload, date: dateStr });
        expect(result.success).toBe(false);
      });
    });
  });

  describe('Validação de userId', () => {
    it('deve falhar se não for um UUID', () => {
      const result = createExpenseSchema.safeParse({ ...validPayload, userId: 'usuario-123' });
      expect(result.success).toBe(false);
    });
  });
});
