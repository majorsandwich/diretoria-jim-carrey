# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e SemVer.

## [0.3.0] — 2026-12-04

### Adicionado

- Tela de parciais no estilo do Cartola: campo verde-listrado, botões de futebol de botão, nome, pontos, variação e reservas.
- Cabeçalho de time/rodada e status do mercado.
- Tema claro/escuro com preferência persistida no navegador.
- Lista de parciais com confronto, scouts e variação de preço.
- Layout mobile: campo sem overflow, banco em grid, modal em bottom sheet e navegação inferior.
- Alternância campinho/lista nos resultados.

### Alterado

- "Vice-capitão" renomeado para "2º capitão".
- Capitão, 2º capitão e remover agora ficam em uma barra de ações acionada pelo jogador.
- Substituição manual: primeiro escolhe o reserva, depois o titular que sai; sem alvo automático.
- Botões Titular/Reserva permanecem visíveis; o da posição atual fica apagado e o outro move o jogador.
- Textos explicativos reduzidos em todo o site.

### Corrigido

- Campo grande/desalinhado e overflow no mobile.
- Reservas sem clube/confronto.
- Posição redundante nos titulares.

## [0.2.0] — 2026-12-03

### Adicionado

- Rodada por janela de horário; aplicar rodada e liberar a próxima.
- Temporada persistente: caixa, patrimônio e preços por rodada.
- Botão "começar de novo" com F$ 1.000.
- Histórico de rodadas e pontos acumulados.

### Alterado

- Removida a substituição automática; apenas 3 manuais.
- Formações reduzidas para 9 (sem 3-6-1).
- Calendário no fuso de Brasília.

### Corrigido

- Preços não persistiam entre rodadas.

## [0.1.0] — 2026-12-03

### Adicionado

- Fundação Next.js + TypeScript + Tailwind.
- Login demo e OAuth Discord.
- Motor de pontuação Cartola 2026, 26 testes e seed de 20 clubes/160 jogadores.
- Mercado, escalação, ligas e admin.
