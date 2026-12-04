# AGENTS.md

Guia de trabalho para agentes de IA e pessoas que mexerem neste repositório.

> **Status em 03/12/2026:** fases 0, 1 e 2 entregues, com rodada por janela de horário, 3 substituições manuais e temporada persistente no localStorage (caixa, patrimônio e preços). Ainda não há banco (Neon/Drizzle) nem scraper/API.
> Não troque a fonte de dados, o login ou a persistência sem alinhar com o usuário.

---

## 1. Regra de ouro: commit e push ao terminar cada parte

Sempre que concluir uma parte coesa do trabalho — feature, correção, documentação, configuração ou refatoração — **faça commit e push antes de encerrar a tarefa**. Não deixe alterações sem commit ao final de uma resposta.

"Parte" é um incremento verificável, não cada linha digitada.

### Fluxo obrigatório

```bash
git status
git diff
# rodar as verificações disponíveis (lint, typecheck, testes)
git add -A
git commit -m "tipo(escopo): descrição"
git pull --rebase origin main   # se o remoto tiver mudado
git push origin main
```

### Regras de git

- Nunca use `git push --force` nem `--force-with-lease` sem autorização explícita.
- Se o push falhar por credencial ou rede, **pare e avise o usuário**. Não tente contornar com outro método de publicação.
- Nunca commite `.env`, `.env.local`, tokens, chaves, dumps ou credenciais.
- Commits pequenos e com mensagem clara valem mais que um commit gigante.
- Se o remoto tiver mudado, faça `git pull --rebase origin main` antes do push.

### Padrão de commit

Conventional Commits, assunto em português, imperativo, minúsculo, até 72 caracteres:

```
<tipo>(<escopo opcional>): <assunto>
```

Tipos: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `style`, `perf`, `build`, `ci`.

Exemplos:

- `feat(mercado): adiciona filtro por posição`
- `fix(escalacao): valida formação com 3 zagueiros`
- `docs: atualiza regra do capitão`
- `chore: configura eslint e prettier`

---

## 2. O projeto

**Diretoria Jim Carrey** (nome provisório) é um fantasy de futebol para ~50 amigos, cobrindo o Brasileirão 2027.

- Login exclusivo via Discord, restrito a membros do servidor.
- Uma liga global + ligas privadas criadas por administradores.
- Um único time vale para todas as ligas.
- Moeda própria: **Futereais (F$)**; orçamento inicial de **F$ 1.000**.
- Especificação completa: [`resumo-projeto.html`](./public/resumo-projeto.html).
  **Ele é a fonte da verdade do produto.** Se uma regra mudar, atualize o HTML e avise o usuário.

### Regras que não podem quebrar

- Elenco: 11 titulares + 5 reservas, um por posição (GOL, LAT, ZAG, MEI, ATA).
- 9 formações. Defesa: 3 atrás = 2 ZAG + 1 flex; 4 atrás = 2 ZAG + 2 LAT; 5 atrás = 3 ZAG + 2 LAT.
- 3 substituições manuais por rodada; trava jogador por jogador no apito inicial.
- **Não existe substituição automática:** quem faz 0 minutos pontua 0 e só sai por troca manual.
- A rodada avança por **janela de horário**; jogos do mesmo horário rodam juntos.
- Preços persistem entre rodadas. Aplicar a rodada atualiza os preços de todos os jogadores e libera a próxima; caixa, valor do elenco e patrimônio acompanham.
- "Começar de novo" reinicia a temporada com **F$ 1.000** e os preços iniciais.
- Capitão dobra pontos, inclusive negativos, e não pode ser substituído depois que joga.
- Se o capitão não jogar, o 2º capitão dobra; quem entra no lugar nunca dobra.
- Mercado fecha no primeiro jogo da rodada; transferências ilimitadas; venda pelo preço atual.
- Pontuação: tabela objetiva do Cartola 2026, sem scouts subjetivos.
- Sem limite de jogadores por clube.
- Simulação usa o mesmo motor do jogo real, em sandbox isolado.

---

## 3. Stack aprovada

| Camada | Escolha |
| --- | --- |
| App | Next.js 15 (App Router) + TypeScript strict |
| UI | Tailwind CSS + componentes próprios + lucide-react |
| Estado (demo) | React + localStorage |
| Banco | Neon Postgres + Drizzle ORM (a implementar) |
| Auth | OAuth Discord + cookie HMAC (Auth.js v5 é opcional) |
| Deploy | Vercel |
| Jobs | GitHub Actions (a implementar) |
| Arquivos | Vercel Blob (a implementar) |
| Testes | Vitest |
| Pacotes | npm |
| Node | 24 (`.nvmrc`) |

Não troque peças da stack sem alinhar com o usuário.

---

## 4. Arquitetura e princípios

- **Três camadas de dados:** referência (editável), eventos brutos (imutáveis) e estado derivado (recalculável).
- **Fonte de dados atual:** `src/lib/data/seed.ts` (20 clubes, 160 jogadores, 380 jogos). O domínio é puro e não depende do Next.
- **Persistência:** ainda não conectada; o próximo passo é Neon + Drizzle.
- **Motor determinístico:** pontuação, validação de escalação e substituições são funções puras e testáveis.
- **Simulação = mesmo motor**, só muda a fonte de eventos. Sandbox em branch do Neon.
- **Nada de scout subjetivo.**
- **Fuso:** armazene em UTC, exiba em `America/Sao_Paulo`.
- **Dinheiro:** armazene em centavos inteiros; exiba como `F$ 1.234,5`.
- **Validação:** Zod nas bordas (API, formulários, webhooks).
- **Segurança:** nunca confie no cliente para escalação, preço ou pontuação; valide no servidor.
- **Auditoria:** toda alteração de admin em dados de jogo gera registro.

---

## 5. Convenções

- Interface, textos e documentação: **português do Brasil**.
- Código (variáveis, funções, tipos, arquivos): **inglês**.
- Server Components por padrão; Client Components só quando necessário.
- TypeScript strict; evite `any` sem justificativa.
- Datas em ISO 8601.
- IDs opacos; nunca exponha IDs sequenciais.

---

## 6. Definição de pronto

Uma parte só está pronta quando:

1. O código funciona e os casos de borda foram considerados.
2. As verificações disponíveis passam (`lint`, `typecheck`, `test` — quando existirem).
3. A documentação relevante foi atualizada, incluindo o `resumo-projeto.html` se for regra de produto.
4. Há commit e push no `main`.

---

## 7. Estrutura planejada do repositório

```
.
├── AGENTS.md
├── README.md
├── public/
│   └── resumo-projeto.html   # especificação do produto
├── src/
│   ├── app/                  # Next.js App Router, landing, login e painel
│   ├── components/           # design system, shell e abas do jogo
│   └── lib/
│       ├── data/             # seed: clubes, jogadores, calendário
│       └── domain/           # motor puro: formações, scouts, preços, simulação
├── docs/                     # decisões e specs extras (futuro)
└── worker/                   # scraper e jobs (futuro)
```

## 8. Comandos

```bash
npm install
npm run dev
npm run build
npm test
npm run typecheck
```

O app roda em modo demo mesmo sem `.env`: a sessão é assinada com um segredo de desenvolvimento e os dados vêm do seed em memória. Para o login real, configure as variáveis do Discord e o `AUTH_SECRET`.

---

## 9. Versionamento

- SemVer `0.MINOR.PATCH`. A versão fica em `package.json` e é exibida no app.
- Cada parte concluída deve: atualizar a versão, adicionar uma entrada no `CHANGELOG.md`, commitar e criar a tag `vX.Y.Z`.
- Push do commit e da tag: `git push origin main --follow-tags`.
- Mudanças visuais/UX relevantes sobem o MINOR (0.3 → 0.4); correções pequenas sobem o PATCH (0.3.1).
- Versão atual: **0.3.0**.
