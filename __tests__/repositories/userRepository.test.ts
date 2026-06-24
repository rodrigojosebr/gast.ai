import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserRepository } from '@/repositories/userRepository';
import { prisma } from '@/lib/prisma';

// Faz um Mock do cliente Prisma completo
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    }
  }
}));

describe('Repository: UserRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('findByEmail', () => {
    it('deve chamar prisma.user.findUnique com o email correto', async () => {
      const mockEmail = 'teste@example.com';
      const mockUser = { id: '1', email: mockEmail, name: 'Teste' };
      
      (prisma.user.findUnique as any).mockResolvedValueOnce(mockUser);

      const result = await UserRepository.findByEmail(mockEmail);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: mockEmail }
      });
      expect(result).toEqual(mockUser);
    });
  });

  describe('findById', () => {
    it('deve chamar prisma.user.findUnique com o id correto', async () => {
      const mockId = 'user-uuid-123';
      
      await UserRepository.findById(mockId);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockId }
      });
    });
  });

  describe('create', () => {
    it('deve chamar prisma.user.create com os dados formatados', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@doe.com',
        passwordHash: 'hashed_pass_123'
      };

      await UserRepository.create(userData.name, userData.email, userData.passwordHash);

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          name: userData.name,
          email: userData.email,
          passwordHash: userData.passwordHash
        }
      });
    });
  });
});
