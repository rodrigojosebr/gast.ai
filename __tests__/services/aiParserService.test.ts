import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parseExpenseText, analyzeExpensesStream } from '@/services/aiParserService';

const mockGenerateContent = vi.fn();
const mockGenerateContentStream = vi.fn();

// Mock do SDK do Google Gen AI
vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: class {
      models = {
        generateContent: mockGenerateContent,
        generateContentStream: mockGenerateContentStream
      };
    }
  };
});

describe('Service: aiParserService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('parseExpenseText', () => {
    it('deve parsear a despesa corretamente retornando o objeto ParsedExpense', async () => {
      // Simulando uma resposta perfeita da IA
      mockGenerateContent.mockResolvedValueOnce({
        text: JSON.stringify({
          amountCents: 5000,
          description: 'Gasolina Ipiranga',
          date: '2024-03-20',
          paymentMethod: 'Cartão de Crédito'
        })
      });

      const result = await parseExpenseText('Gastei 50 no Ipiranga ontem');
      
      expect(result).not.toBeNull();
      expect(result?.amountCents).toBe(5000);
      expect(result?.description).toBe('Gasolina Ipiranga');
      expect(result?.date).toBe('2024-03-20');
      expect(result?.paymentMethod).toBe('Cartão de Crédito');
    });

    it('deve retornar null se a IA retornar um JSON inválido (sem amountCents numérico)', async () => {
      // Simulando a IA errando o formato
      mockGenerateContent.mockResolvedValueOnce({
        text: JSON.stringify({
          description: 'Apenas texto sem valor'
        })
      });

      const result = await parseExpenseText('Comprei pão');
      expect(result).toBeNull();
    });

    it('deve retornar null se a chamada à IA falhar (timeout/erro de rede)', async () => {
      // Simulando erro
      mockGenerateContent.mockRejectedValueOnce(new Error('Network error'));

      const result = await parseExpenseText('Gastei 10');
      expect(result).toBeNull();
    });
  });
});
