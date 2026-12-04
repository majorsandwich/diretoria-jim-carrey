# Diretoria Jim Carrey

Fantasy de futebol para ~50 amigos, com foco no Brasileirão 2027.

**Versão:** 0.3.0 · veja o [CHANGELOG](./CHANGELOG.md).

> **Status:** fases 0, 1 e 2 concluídas, com rodada por janela de horário, substituições manuais e temporada persistente no navegador (caixa, patrimônio e preços). Persistência em Neon + Drizzle, login real via Discord e scraper/API do Cartola são os próximos passos.

## O que já funciona

- Landing, login demo e OAuth do Discord (quando configurado).
- Mercado com 160 jogadores, 20 clubes, busca, filtros e orçamento de F$ 1.000.
- Escalação com 9 formações, 11 titulares + 5 reservas, capitão e 2º capitão.
- Validação de formação, orçamento, banco, capitão e status dos jogadores.
- Simulação por janela de horário, com scouts, capitão, substituições manuais e valorização.
- Sem substituição automática: 0 minutos pontua 0 e o banco só entra por troca manual.
- Temporada persistente: caixa, patrimônio e preços acompanham as rodadas; aplicar a rodada libera a próxima.
- Tema claro e escuro com botão no cabeçalho (preferência salva no navegador).
- Ligas: ranking global, H2H e prévia de ligas privadas.
- Admin: simulação por seed, top 10 e prévia de preços.
- 22 testes do motor de jogo.

## Como rodar

```bash
npm install
npm run dev
```

Abra <http://localhost:3000> e clique em **Entrar no demo**.

Para o login real, copie `.env.example` para `.env.local` e preencha:

```env
AUTH_SECRET=...
DISCORD_CLIENT_ID=...
DISCORD_CLIENT_SECRET=...
DISCORD_GUILD_ID=...
DISCORD_REDIRECT_URI=http://localhost:3000/api/auth/callback
```

Comandos úteis:

```bash
npm run build
npm test
npm run typecheck
```

## Documento do projeto

A especificação completa — regras, pontuação, mercado, ligas, stack, cronograma e riscos — está em:

**[`resumo-projeto.html`](./public/resumo-projeto.html)**

Abra o arquivo no navegador. Ele é autocontido e também é servido em `/resumo-projeto.html`.

## Stack

| Camada | Escolha |
| --- | --- |
| App | Next.js 15 (App Router) + TypeScript |
| UI | Tailwind CSS + componentes próprios + lucide-react |
| Estado (demo) | React + localStorage |
| Banco | Neon Postgres + Drizzle ORM (próxima fase) |
| Auth | OAuth Discord + cookie assinado com HMAC |
| Deploy | Vercel |
| Jobs | GitHub Actions (próxima fase) |
| Arquivos | Vercel Blob (próxima fase) |
| Testes | Vitest |

## Estrutura atual

```
.
├── AGENTS.md
├── README.md
├── public/
│   └── resumo-projeto.html
├── src/
│   ├── app/                  # Next.js App Router, landing, login e painel
│   ├── components/           # design system, shell e abas do jogo
│   └── lib/
│       ├── data/             # seed: clubes, jogadores, calendário
│       └── domain/           # motor puro: formações, scouts, preços, simulação
└── ...
```

## Próximos passos

1. Persistência com Neon + Drizzle e migrations.
2. Scraper de scouts com snapshots brutos e correção no admin.
3. Rodada ao vivo com trava por jogo e as 3 substituições manuais na interface.
4. Bot do Discord: lembretes, ranking, resultados e comandos.
5. Deploy na Vercel e beta fechado com os amigos.

## Antes de mexer

Leia o [`AGENTS.md`](./AGENTS.md). Ele define o fluxo de trabalho, o padrão de commits e a regra de **commit e push ao final de cada parte**.

## Licença

Projeto privado. Todos os direitos reservados.
