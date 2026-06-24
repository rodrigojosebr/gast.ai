# 🗺️ Plano de Melhorias: Gastos KV MVP

Este documento descreve o roteiro para evoluir a arquitetura, estilo e funcionalidades do projeto, focando na transição para um sistema Multi-usuário SaaS escalável com PostgreSQL.

## 🔄 Fluxo de Desenvolvimento

Para manter a organização, utilizaremos o seguinte fluxo:
1. **Source of Truth**: A branch `main` contém o código estável e o `ROADMAP.md` atualizado.
2. **Feature Branches**: Cada item deste roadmap será implementado em uma branch separada (ex: `feature/nome-da-tarefa`).
3. **Atualização do Roadmap**: Ao concluir uma tarefa na branch, marcamos o item como concluído `[x]`.
4. **Merge**: Após a validação, a branch é mergeada na `main`.

---

## 🎨 1. Estilização e UI Declarativa
- [x] **Instalar e Configurar PandaCSS**
- [x] **Migrar Estilos Inline para PandaCSS**

## 🧩 2. Componentização e Arquitetura
- [x] **Atomic Design (Pastas)**
- [x] **Extração de Componentes**

## 🧠 3. Separação de Lógica (Hooks e Contextos)
- [x] **3.1 Isolamento do Reconhecimento de Voz**
    - Criado hook customizado `useSpeechRecognition.ts` para gerenciar a API do browser, o silêncio automático e o estado de gravação.
- [ ] **3.2 Isolamento das Chamadas de API**
- [ ] **3.3 Gerenciamento de Estado Global do Usuário**

---

## 🏗️ 4. Infraestrutura e Banco de Dados (Neon PostgreSQL) - *Em andamento (branch: feature/postgres-prisma)*
O objetivo é abandonar o Vercel KV em favor de um banco relacional robusto e serverless usando Neon.

- [ ] **4.1 Criação do Banco Neon**
    - Criar conta no Neon (neon.tech) e provisionar um novo projeto PostgreSQL (Free Tier).
    - Obter a `DATABASE_URL` (Connection String) e adicionar ao `.env.local`.
- [x] **4.2 Configuração do Prisma ORM**
    - Executar `npm install prisma --save-dev` e `npm install @prisma/client`.
    - Executar `npx prisma init` para gerar a pasta `prisma/` e o `.env`.
    - Configurar o `schema.prisma` para usar o provider `postgresql` e a `env("DATABASE_URL")`.
- [x] **4.3 Modelagem de Dados (`schema.prisma`)**
    - Criar o modelo `User` (`id` UUID, `name` String, `email` String UNIQUE, `passwordHash` String, `createdAt` DateTime).
    - Criar o modelo `Expense` (`id` UUID, `amountCents` Int, `description` String, `paymentMethod` String, `date` DateTime, `rawText` String, `userId` UUID).
    - Estabelecer relacionamento 1:N entre `User` e `Expense`.
- [x] **4.4 Sincronização e Geração do Client**
    - Executar `npx prisma db push` para criar as tabelas no Neon.
    - Executar `npx prisma generate` para criar o cliente TypeScript tipado.
    - Opcional: Popular dados de teste via `npx prisma studio`.

## 🏛️ 5. Arquitetura Limpa (Repositories e Schemas) - *Concluído*
O objetivo é separar a camada de acesso a dados e adicionar validação estrita.

- [x] **5.1 Padrão Repository**
    - Criar `repositories/userRepository.ts` (operações Prisma para User).
    - Criar `repositories/expenseRepository.ts` (operações Prisma para Expense).
- [x] **5.2 Validação Estrita com Zod**
    - Instalar `zod`.
    - Criar `schemas/expenseSchema.ts` e `schemas/authSchema.ts`.
- [x] **5.3 Refatoração da API Core**
    - Atualizar `POST /api/gasto` para validar payload via Zod e salvar via `ExpenseRepository`.
    - Atualizar `GET /api/export.csv` para usar o repositório.

## 🔐 6. Autenticação Multi-usuário (NextAuth.js) - *Concluído*
O objetivo é criar um sistema real de sessão e login.

- [x] **6.1 Interfaces de Cadastro e Login**
    - Criar páginas `/register` e `/login` seguindo o design system do PandaCSS.
    - Criar endpoint `POST /api/auth/register` (usando `bcryptjs` e `UserRepository`).
- [x] **6.2 Integração NextAuth**
    - Configurar `app/api/auth/[...nextauth]/route.ts` com `CredentialsProvider`.
    - Validar login contra o PostgreSQL.
- [x] **6.3 Proteção de Rotas**
    - Proteger rotas client-side (`/voice`) redirecionando não autenticados para `/login`.
    - Atualizar APIs para extraírem o `userId` exclusivamente da sessão segura.

## 📊 7. Dashboard e Gestão de Gastos (CRUD)
O objetivo é permitir a visualização, edição e exclusão de gastos, além da filtragem inteligente por período.

- [x] **7.1 Endpoint de Listagem e Deleção**
- [x] **7.2 Interface do Dashboard**
- [x] **7.3 Filtro de Período na Listagem**
    - Adicionar seletor de meses na UI do Dashboard (ex: Mês Atual, Mês Anterior).
    - Atualizar o endpoint `GET /api/gasto` para aceitar `from` e `to` (query params), garantindo que a API só retorne os gastos do período selecionado e calcule o Total apenas daquele mês.
- [x] **7.4 Edição de Gastos**
    - Criar interface de edição (Modal/Expandir card) listando Descrição, Valor, Data e Forma de Pagamento em inputs padrão.
    - Criar endpoint `PUT /api/gasto/[id]` utilizando o `expenseSchema` do Zod para garantir validação.
    - Atualizar o `ExpenseRepository` com o método `update`.

## 🤖 8. Inteligência Artificial (Gemini AI)
O objetivo é substituir a lógica frágil de Regex por um LLM capaz de interpretar contexto, gírias e valores complexos falados pelo usuário.

- [x] **8.1 Integração do SDK GenAI**
    - Instalar o SDK do Google Gemini (usando `gemini-2.5-flash`).
    - Criar o serviço `services/aiParserService.ts` centralizando a lógica.
- [x] **8.2 Prompt Engineering para JSON e Extração Inteligente**
    - Criar o prompt de sistema que instrui a IA a receber o texto bruto e devolver um JSON estrito.
    - Extração dinâmica de valores, descrições, **data relativa** (ex: "ontem", "dia 15") e **método de pagamento** (`paymentMethod` como Crédito, Débito, Pix, Dinheiro).
- [x] **8.3 Refatoração do Endpoint de Gastos e Limpeza de Código**
    - Atualizar `POST /api/gasto` para usar a IA em vez das funções manuais obsoletas.
    - Remover funções baseadas em Regex antigas (`parseAmountCents`, `detectBank`, etc.) do arquivo `lib/gastos.ts`.
- [x] **8.4 Melhorias de UX e Transições Suaves**
    - Adicionar animações de carregamento (`fadeIn` e `slideDown` via PandaCSS).
    - Exibir frases divertidas ciclando em sincronia com a espera da IA (ex: "Abrindo a carteira...", "Fazendo as contas...") até a conclusão da requisição.
    - **Microfone Inteligente:** Implementação de escuta contínua com encerramento automático após 3 segundos de silêncio para acomodar falas pausadas.
    - **Branding:** Rebranding completo para "Gast.ai" com novo Favicon e logo no cabeçalho.
- [x] **8.5 Feedback Financeiro Imediato**
    - Cálculo dinâmico e exibição do total gasto no mês atual logo após o registro da despesa.
    - Formatação monetária padronizada (pt-BR) e mensagens de sucesso personalizadas com o nome do usuário.
- [x] **8.6 Análise Financeira Avançada (Gastão Persona)**
    - Implementado `GET /api/analyze` usando o modelo `gemini-2.5-flash-lite` com *streaming de texto* em tempo real.
    - Criação da persona **"Gastão"**, mascote sarcástico e amigável, com regras rígidas no prompt para evitar markdown e focar em conselhos construtivos e diretos.
    - Modal na UI projetado para simular o efeito "máquina de escrever" do ChatGPT e lidar com overflow na tela de forma otimizada.
    - Controle refinado de **Temperatura da IA** (`0.1` para cálculos e extrações assertivas e `0.3` para respostas orgânicas do Gastão).
- [x] **8.7 Correção de Fuso Horário Local**
    - Identificação e captura do fuso horário dinâmico do cliente (`Intl.DateTimeFormat().resolvedOptions().timeZone`) no frontend.
    - Envio do cabeçalho `x-timezone` para o backend para corrigir discrepâncias de data (UTC x América Latina) tanto na extração via Gemini quanto na exibição nativa.

## 📱 9. Progressive Web App (PWA) e Mobile-First
O objetivo é tornar o app instalável na tela inicial do celular (parecendo um app nativo) e preparar o terreno para publicação nas App Stores.

- [x] **9.1 Configuração PWA no Next.js**
    - Configurado `@ducanh2912/next-pwa` no `next.config.mjs` para suporte ao Next.js 14/15.
    - **Modernização:** Atualizado o `app/layout.tsx` para usar as diretivas de `Viewport` e `Metadata` compatíveis com o Next.js 15, eliminando warnings obsoletos de build.
- [x] **9.2 Service Workers e Ícones**
    - Atualizado o `public/manifest.json` com suporte a formatos mistos (SVG "any" e PNGs com `"purpose": "any maskable"` para evitar recortes circulares brancos no Android).
    - Adicionado suporte nativo para iOS no layout com registro de `apple-touch-icon` (`icons.apple`) apontando para `/icon-192.png`.
- [x] **9.3 Instalação Cross-Platform (Prompt Inteligente)**
    - Implementação do evento `beforeinstallprompt` para Android/Desktop.
    - Modal de instrução personalizado para usuários de iOS (Safari).
- [x] **9.4 Ajustes de UX para Mobile**
    - Impedir o "pull-to-refresh" na tela de voz via `overscroll-behavior-y`.
    - Garantir que a UI fique perfeita na "safe area" de iPhones.

---

## 🧪 10. Qualidade e Cobertura (Testes Totais)
O objetivo é garantir a robustez da plataforma SaaS, prevenindo regressões nas regras de negócio e na interface do usuário através de testes automatizados.

- [x] **10.1 Configuração do Ambiente de Testes**
    - Instalados Vitest, jsdom e plugins React.
    - Configurado `vitest.config.ts` com aliases de TS e `vitest.setup.ts`.
- [x] **10.2 Testes Unitários (Lógica de Negócio)**
    - Implementados testes para funções utilitárias (`centsToBRL`).
    - Implementados testes de Schemas Zod (`authSchema`, `expenseSchema`).
    - Implementados mocks do SDK do Gemini para testar falhas e isolamento do `aiParserService`.
- [x] **10.3 Testes de Integração (Repositórios)**
    - Criados mocks exatos do Prisma.
    - Testadas as chamadas de CRUD em `ExpenseRepository` e `UserRepository`.
- [ ] **10.4 Testes End-to-End (E2E) com Cypress ou Playwright**
    - Simular o fluxo completo de autenticação (Cadastro -> Login).
    - Simular a navegação: Acesso ao Dashboard -> Edição de Gasto -> Navegação para a Tela de Voz.
    - Simular a visualização e filtragem correta no Dashboard.

---

## 🔒 11. Auditoria e Segurança (Em Andamento)
Para garantir que a plataforma esteja protegida contra vetores de ataque comuns em SaaS.

- [x] **11.1 Integridade Financeira (Bypass de Validação)**
    - Implementada validação rigorosa com Zod (`createExpenseSchema.partial()`) no endpoint `PUT /api/gasto/[id]` para impedir manipulação direta de valores e injeção de IDs.
- [x] **11.2 Proteção contra Ataques de Rate Limiting (Denial of Wallet)**
    - Implementado um Rate Limiter deslizante (`SlidingWindowRateLimiter`) de alta performance nas rotas de IA `POST /api/gasto` (limite de 10 req/min por usuário) e `GET /api/analyze` (limite de 5 req/min por usuário) para conter abusos de cota de IA e Denial of Wallet.
    - Criados testes unitários exatos com simulação de tempo (`vi.useFakeTimers`) para garantir comportamento correto sob condições extremas.
- [ ] **11.3 Proteção contra Brute-Force (Autenticação)**
    - *Pendência:* Adicionar proteção de lock temporário em tentativas seguidas de login e verificação no registro para evitar injeção massiva de contas.

---

# 📌 Plano de Evolução (Próximo Ciclo)

> Seções abaixo planejadas em 2026-06-24. Ordem de execução sugerida: **12 → 14 → 15 → 13 → 16 → 17 → 18 → 19**.
> Convenção: itens marcados `(Você executa)` dependem de uma ação manual sua (rodar comando, criar credencial, gerar asset). Eu não rodo build/test/migrations nem faço commit/branch/push — entrego o código e te passo o comando.

## 🩹 12. PWA — Estabilidade e Correção de Ícones
**Objetivo:** corrigir a quebra real de PWA e estabilizar a instalação cross-platform.

> ⚠️ **Bug identificado:** a seção 9.2 está marcada como concluída, mas `public/manifest.json` e `app/layout.tsx` referenciam `/icon-192.png` e `/icon-512.png` que **não existem** em `public/` (só há `icon.svg` e `logo.svg`). Isso causa **404** nos ícones do manifest e do `apple-touch-icon`, fazendo o "Adicionar à tela inicial" usar um fallback genérico.

- [ ] **12.1 Geração dos PNGs ausentes** `(Você executa)`
    - Gerar `public/icon-192.png` (192×192) e `public/icon-512.png` (512×512) a partir de `public/icon.svg`.
    - Comando sugerido (via `sharp` ou `rsvg-convert`); eu preparo o script e você roda.
- [ ] **12.2 Ícone Maskable com Safe Zone**
    - Criar variante com padding interno (~20%) para o `purpose: "maskable"` não recortar o ícone em devices Android (círculo/squircle).
    - Opcional: separar ícones `any` (sem padding) de `maskable` (com padding) no manifest.
- [ ] **12.3 Validação do Service Worker em produção**
    - Confirmar que `@ducanh2912/next-pwa` registra o SW no `next build` (em dev fica `PWA support is disabled`, o que é esperado).
    - Revisar estratégia de cache (app shell offline, rotas de API não cacheadas indevidamente).
- [ ] **12.4 Verificação final (Lighthouse PWA)** `(Você executa)`
    - Rodar Lighthouse/PWA audit no build de produção e confirmar "Installable" sem erros de ícone.

## 🆘 13. Ícone de Suporte (WhatsApp)
**Objetivo:** botão flutuante/ícone com o logo oficial do WhatsApp linkando para o suporte.

- [ ] **13.1 Componente `WhatsAppSupport`**
    - Criar `components/features/WhatsAppSupport.tsx` com o ícone oficial do WhatsApp (SVG inline) estilizado via PandaCSS.
    - Link: `https://wa.me/5511954278210` (abre em nova aba, `rel="noopener noreferrer"`).
    - Posicionamento: botão flutuante fixo (bottom-right), respeitando a *safe area* mobile e sem cobrir a UI da tela de voz.
- [ ] **13.2 Integração**
    - Incluir no layout/Header das telas autenticadas (dashboard e voz). Definir se aparece também no login.

## 🔐 14. Login Social (Google + Facebook)
**Objetivo:** permitir login via Google e Facebook além de email/senha.

> **Nota Instagram:** não existe login de identidade próprio do Instagram (Instagram Basic Display foi descontinuado). O acesso "Meta" é via **Facebook Login**; é possível aplicar branding Instagram sobre o mesmo botão se desejado.

- [ ] **14.1 Credenciais OAuth** `(Você executa)`
    - **Google:** criar OAuth Client no Google Cloud Console → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Redirect: `http://localhost:3000/api/auth/callback/google` (+ URL de produção).
    - **Facebook:** criar app no Meta for Developers → `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`. Redirect: `.../api/auth/callback/facebook`.
    - Adicionar as 4 vars ao `.env.local` e ao `.env.example`.
- [ ] **14.2 Ajuste do Schema (Prisma)** `(db push — Você executa)`
    - `User.passwordHash` → opcional (`String?`) para contas sociais.
    - Adicionar `User.image String?`.
    - Adicionar models `Account` e `Session` no padrão NextAuth (vinculação de múltiplos provedores ao mesmo usuário/email).
    - Rodar `prisma db push` + `prisma generate`.
- [ ] **14.3 Adapter e Providers**
    - Decisão de arquitetura: usar `@auth/prisma-adapter` (recomendado — persiste contas/sessões e faz o linking) vs. manter JWT puro criando o usuário no callback `signIn`.
    - Adicionar `GoogleProvider` e `FacebookProvider` em `lib/auth.ts`, mantendo `CredentialsProvider`.
    - Tratar account linking por email (evitar conta duplicada quando o email já existe via credentials).
- [ ] **14.4 UI de Login**
    - Botões "Entrar com Google" e "Entrar com Facebook" em `/login` e `/register`, no design system PandaCSS.
- [ ] **14.5 Testes**
    - Atualizar/adicionar testes para o fluxo de criação/vinculação de usuário social.

## 🔑 15. Redefinição de Senha (Esqueci minha senha)
**Objetivo:** fluxo seguro de recuperação de senha por email.

- [ ] **15.1 Serviço de Email** `(Você executa)`
    - Provisionar provedor de email (recomendado: **Resend**, simples no stack Vercel) → `RESEND_API_KEY` no `.env.local`.
- [ ] **15.2 Modelo de Token** `(db push — Você executa)`
    - Model `PasswordResetToken` (`id`, `userId`, `tokenHash`, `expiresAt`, `usedAt?`). Token enviado em texto, armazenado com hash. Expiração curta (ex: 1h).
- [ ] **15.3 Endpoints**
    - `POST /api/auth/forgot-password`: recebe email, gera token, envia link. Resposta genérica (não revelar se o email existe). Rate limit aplicado.
    - `POST /api/auth/reset-password`: valida token (hash + expiração + não usado), troca `passwordHash` (bcrypt), invalida o token.
- [ ] **15.4 Páginas**
    - `/forgot-password` (solicitar) e `/reset-password?token=...` (definir nova senha), validadas com Zod.
- [ ] **15.5 Tratamento de contas sociais**
    - Se o usuário só tem login social (sem `passwordHash`), o fluxo deve orientar a usar o provedor social em vez de redefinir senha.

## 🔧 16. Higiene Técnica e Refino
**Objetivo:** reduzir duplicação e dívida técnica acumulada.

- [ ] **16.1 Helper de Sessão**
    - Criar `getSessionUserId()` (ex: em `lib/session.ts`) eliminando o `(session.user as any).id` repetido nos handlers (`gasto/route.ts`, `gasto/[id]/route.ts`, `analyze/route.ts`, `export.csv/route.ts`).
- [ ] **16.2 Unificar Formatação Monetária**
    - Reusar `centsToBRL` (`lib/gastos.ts`) no `app/dashboard/page.tsx` removendo o `formatCurrency` duplicado.
- [ ] **16.3 Rate Limiter Distribuído (produção)**
    - Migrar o `SlidingWindowRateLimiter` em memória para `@vercel/kv`/Upstash, garantindo limite consistente entre instâncias serverless. Manter a versão em memória como fallback local.

## 📊 17. Categorias e Gráficos
**Objetivo:** classificar gastos por categoria e visualizar distribuição.

- [ ] **17.1 Parsing com Categoria**
    - Adicionar `category` ao JSON do Gemini em `aiParserService.ts` (enum: Alimentação, Transporte, Mercado, Lazer, Saúde, Contas, Outros) + ajustar o prompt.
- [ ] **17.2 Schema** `(db push — Você executa)`
    - Adicionar `Expense.category String` (default "Outros") + validação no `expenseSchema.ts`.
- [ ] **17.3 Dashboard com Gráficos**
    - Gráfico de distribuição por categoria (SVG puro para manter zero-runtime, ou lib leve) + total por categoria no período filtrado.
- [ ] **17.4 Gastão por Categoria**
    - Atualizar prompt do `/api/analyze` para comentar concentração por categoria.

## 💰 18. Orçamentos e Metas
**Objetivo:** definir limites por categoria/mês e alertar proativamente.

- [ ] **18.1 Modelo `Budget`** `(db push — Você executa)`
    - `Budget` (`userId`, `category`, `monthlyLimitCents`, `month`).
- [ ] **18.2 API e UI**
    - CRUD `/api/budget` + UI de definição de metas no dashboard.
- [ ] **18.3 Alertas do Gastão**
    - Gastão passa a avisar quando o gasto ultrapassa (ou se aproxima de) o limite — deixa de ser apenas retrospectivo.

## 🧾 19. Recorrências e Parcelamento
**Objetivo:** registrar gastos recorrentes e compras parceladas automaticamente.

- [ ] **19.1 Detecção no Parsing**
    - Gemini identifica "todo mês"/"mensal" (recorrente) e "em Nx" (parcelado) → flags no JSON.
- [ ] **19.2 Modelo e Geração**
    - Campos/modelo para `recurring` e `installments`; lógica para gerar os lançamentos futuros (job ou geração sob demanda na listagem).
- [ ] **19.3 UI**
    - Indicação visual de gastos recorrentes/parcelados no dashboard.
