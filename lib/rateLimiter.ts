/**
 * Um limitador de requisições em memória baseado no algoritmo de Sliding Window Log (Janela Deslizante).
 * 
 * Em ambientes serverless (como Vercel), a memória global é persistida entre execuções mornas (warm starts),
 * sendo excelente para o MVP local e de produção inicial. Para escalar horizontalmente com múltiplos containers,
 * este mesmo design pode ser facilmente acoplado a um banco Redis (como Upstash).
 */
export class SlidingWindowRateLimiter {
  // Armazena as chaves e os timestamps (ms) de suas requisições
  private storage = new Map<string, number[]>();

  /**
   * Verifica se uma requisição é permitida para uma determinada chave.
   * 
   * @param key Chave identificadora única (ex: userId ou IP do cliente)
   * @param limit Número máximo de requisições permitidas na janela de tempo
   * @param windowMs Tamanho da janela de tempo em milissegundos
   */
  public isAllowed(
    key: string,
    limit: number,
    windowMs: number
  ): { allowed: boolean; remaining: number; resetTime: number } {
    const now = Date.now();
    const windowStart = now - windowMs;

    // Obtém o histórico de requisições da chave
    let requests = this.storage.get(key) || [];

    // Limpa requisições que estão fora da janela de tempo atual
    requests = requests.filter((timestamp) => timestamp > windowStart);

    const count = requests.length;
    const allowed = count < limit;

    if (allowed) {
      requests.push(now);
    }

    this.storage.set(key, requests);

    const remaining = Math.max(0, limit - requests.length);
    
    // O resetTime é o tempo até que a requisição mais antiga expire e libere espaço na janela,
    // ou o fim da janela se não houver requisições.
    const oldestRequest = requests[0] || now;
    const resetTime = oldestRequest + windowMs;

    return {
      allowed,
      remaining,
      resetTime,
    };
  }

  /**
   * Limpa todo o armazenamento (útil principalmente para rodar testes limpos)
   */
  public reset(): void {
    this.storage.clear();
  }
}

// Singleton global para ser reutilizado em todas as rotas da API
const globalLimiter = new SlidingWindowRateLimiter();
export default globalLimiter;
