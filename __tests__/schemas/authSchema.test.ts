import { describe, it, expect } from 'vitest';
import { loginUserSchema, registerUserSchema } from '@/schemas/authSchema';

describe('Schema: authSchema', () => {
  describe('registerUserSchema', () => {
    it('deve validar um registro correto', () => {
      const result = registerUserSchema.safeParse({
        name: 'Maria Silva',
        email: 'maria@example.com',
        password: 'password123'
      });
      expect(result.success).toBe(true);
    });

    it('deve falhar se o nome for muito curto', () => {
      const result = registerUserSchema.safeParse({
        name: 'A',
        email: 'maria@example.com',
        password: 'password123'
      });
      expect(result.success).toBe(false);
    });

    it('deve falhar se o email for inválido', () => {
      const result = registerUserSchema.safeParse({
        name: 'Maria',
        email: 'nao-e-um-email',
        password: 'password123'
      });
      expect(result.success).toBe(false);
    });

    it('deve falhar se a senha for muito curta (< 6 caracteres)', () => {
      const result = registerUserSchema.safeParse({
        name: 'Maria',
        email: 'maria@example.com',
        password: '12345'
      });
      expect(result.success).toBe(false);
    });
  });

  describe('loginUserSchema', () => {
    it('deve validar um login correto', () => {
      const result = loginUserSchema.safeParse({
        email: 'maria@example.com',
        password: 'password123'
      });
      expect(result.success).toBe(true);
    });

    it('deve falhar com email em branco', () => {
      const result = loginUserSchema.safeParse({
        email: '',
        password: 'password123'
      });
      expect(result.success).toBe(false);
    });

    it('deve falhar com senha em branco', () => {
      const result = loginUserSchema.safeParse({
        email: 'maria@example.com',
        password: ''
      });
      expect(result.success).toBe(false);
    });
  });
});
