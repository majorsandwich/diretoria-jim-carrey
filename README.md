# Diretoria Jim Carrey

Fantasy de futebol para ~50 amigos, com foco no Brasileirão 2027.

> **Status:** planejamento concluído. Implementação ainda não iniciada.

## O que é

- Liga global + ligas privadas criadas por administradores.
- Um único time vale para todas as ligas.
- Login via Discord, restrito a membros do servidor.
- Moeda própria: **Futereais (F$)**.
- Substituições manuais limitadas, capitão com bônus que não transfere e mercado com valorização.
- Modo simulação para testar rodadas inteiras antes da temporada.

## Documento do projeto

A especificação completa — regras, pontuação, mercado, ligas, stack, cronograma e riscos — está em:

**[`resumo-projeto.html`](./public/resumo-projeto.html)**

Abra o arquivo no navegador. Ele é autocontido e não precisa de servidor.

## Stack

| Camada | Escolha |
| --- | --- |
| App | Next.js 15 (App Router) + TypeScript |
| UI | Tailwind CSS + shadcn/ui + Framer Motion + TanStack Query |
| Banco | Neon Postgres + Drizzle ORM |
| Auth | Auth.js v5 + Discord OAuth |
| Deploy | Vercel |
| Jobs | GitHub Actions |
| Arquivos | Vercel Blob |
| Observabilidade | Sentry |

## Estrutura atual

```
.
├── AGENTS.md
├── README.md
└── public/
    └── resumo-projeto.html
```

## Próximos passos

1. Criar o app no Discord e o bot; informar o ID do servidor.
2. Definir os 2-3 administradores.
3. Confirmar a tabela de pontuação e a fórmula de preço.
4. Escolher o domínio.
5. Iniciar a fase 0: fundação, login e deploy.

## Antes de mexer

Leia o [`AGENTS.md`](./AGENTS.md). Ele define o fluxo de trabalho, o padrão de commits e a regra de **commit e push ao final de cada parte**.

## Licença

Projeto privado. Todos os direitos reservados.
