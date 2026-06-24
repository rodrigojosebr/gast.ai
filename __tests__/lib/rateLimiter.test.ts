import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { SlidingWindowRateLimiter } from '@/lib/rateLimiter';

describe('Library: rateLimiter.ts', () => {
  let limiter: SlidingWindowRateLimiter;

  beforeEach(() => {
    limiter = new SlidingWindowRateLimiter();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deve permitir requisições abaixo do limite', () => {
    const key = 'user_123';
    // Limite de 3 requisições por 1 minuto (60000ms)
    const result1 = limiter.isAllowed(key, 3, 60000);
    expect(result1.allowed).toBe(true);
    expect(result1.remaining).toBe(2);

    const result2 = limiter.isAllowed(key, 3, 60000);
    expect(result2.allowed).toBe(true);
    expect(result2.remaining).toBe(1);

    const result3 = limiter.isAllowed(key, 3, 60000);
    expect(result3.allowed).toBe(true);
    expect(result3.remaining).toBe(0);
  });

  it('deve bloquear requisições acima do limite', () => {
    const key = 'user_123';
    limiter.isAllowed(key, 2, 60000);
    limiter.isAllowed(key, 2, 60000);

    const blockedResult = limiter.isAllowed(key, 2, 60000);
    expect(blockedResult.allowed).toBe(false);
    expect(blockedResult.remaining).toBe(0);
  });

  it('deve isolar limites entre chaves diferentes', () => {
    const userA = 'user_A';
    const userB = 'user_B';

    // Consome limite do usuário A
    limiter.isAllowed(userA, 1, 60000);
    
    // Usuário A deve ser bloqueado
    const resA = limiter.isAllowed(userA, 1, 60000);
    expect(resA.allowed).toBe(false);

    // Usuário B deve ser permitido normalmente
    const resB = limiter.isAllowed(userB, 1, 60000);
    expect(resB.allowed).toBe(true);
    expect(resB.remaining).toBe(0);
  });

  it('deve liberar requisições após o fechamento da janela de tempo (Sliding Window)', () => {
    const key = 'user_123';
    const limit = 2;
    const windowMs = 60000; // 1 minuto

    const t0 = Date.now();
    
    // Faz a primeira requisição em t0
    expect(limiter.isAllowed(key, limit, windowMs).allowed).toBe(true);
    
    // Avança 30 segundos e faz a segunda
    vi.advanceTimersByTime(30000);
    expect(limiter.isAllowed(key, limit, windowMs).allowed).toBe(true);

    // Terceira requisição em t0 + 30s deve ser bloqueada (limite atingido)
    expect(limiter.isAllowed(key, limit, windowMs).allowed).toBe(false);

    // Avança mais 31 segundos (total t0 + 61s). A primeira requisição expirou!
    vi.advanceTimersByTime(31000);
    
    // Deve permitir novamente, restando 1 vaga (a segunda requisição de t0+30s ainda está ativa até t0+90s)
    const result = limiter.isAllowed(key, limit, windowMs);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(0);

    // Próxima deve ser bloqueada de novo
    expect(limiter.isAllowed(key, limit, windowMs).allowed).toBe(false);

    // Avança mais 30 segundos (total t0 + 91s). A segunda requisição também expirou!
    vi.advanceTimersByTime(30000);
    expect(limiter.isAllowed(key, limit, windowMs).allowed).toBe(true);
  });
});
