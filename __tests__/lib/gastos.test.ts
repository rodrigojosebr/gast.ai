import { describe, it, expect } from 'vitest';
import { centsToBRL } from '@/lib/gastos';

describe('Utils: gastos.ts', () => {
  describe('centsToBRL', () => {
    it('deve converter centavos para reais formatado em pt-BR', () => {
      // O Intl.NumberFormat do Node.js embute um "non-breaking space" (\xa0) entre o R$ e o número
      expect(centsToBRL(1000).replace(/\s/g, ' ')).toBe('R$ 10,00');
    });

    it('deve lidar corretamente com valores menores que 1 real (ex: 50 centavos)', () => {
      expect(centsToBRL(50).replace(/\s/g, ' ')).toBe('R$ 0,50');
    });

    it('deve lidar corretamente com milhares', () => {
      expect(centsToBRL(150050).replace(/\s/g, ' ')).toBe('R$ 1.500,50');
    });

    it('deve lidar com valor 0', () => {
      expect(centsToBRL(0).replace(/\s/g, ' ')).toBe('R$ 0,00');
    });

    it('deve lidar com valores negativos (descontos/estornos)', () => {
      expect(centsToBRL(-1500)).toMatch(/R\$\s?-15,00|-R\$\s?15,00/);
    });
  });
});
