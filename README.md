# Ficha de Treino

Site estático (HTML/CSS/JS puro, sem build) para acompanhar a ficha de academia A/B/C,
hospedado no GitHub Pages, no mesmo estilo do `footbar_stats`.

## O que faz

- **Treinos A, B e C** da planilha `Ficha_Treino_ABC.xlsx`, com o próximo treino sugerido (A → B → C).
- Para cada exercício mostra: **séries × reps sugeridas, último peso, peso do aquecimento**
  (calculado a partir da carga do dia: ~50% e ~70%), **tempo de descanso** e tempo estimado.
- **Séries, reps e peso** vêm preenchidos (último registro ou carga da planilha) e podem ser alterados.
- **Exercícios equivalentes** (ex.: agachamento livre *ou* hack): escolha um no dia. Cada um tem seu
  próprio histórico de carga. Dá para criar outras alternativas com “+ outro”.
- **Bi-sets** aparecem agrupados como sugestão, mas cada exercício é registrado separadamente.
- **Sugestão de progressão** quando você bate o topo da faixa de reps em todas as séries.
- **Timer de descanso** (vibra e apita ao terminar). Começa sozinho ao marcar ✓.
- **Histórico** com a progressão de carga (kg ao longo do tempo) por exercício.

## Onde ficam os dados

- Sempre no `localStorage` do navegador.
- Opcionalmente em `docs/data/historico.json` no repositório: em **Ajustes**, informe
  `usuario/repositorio`, a branch e um token *fine-grained* com acesso só a este repositório e
  permissão **Contents: Read and write**. A cada treino salvo o app faz um commit do JSON, e
  celular e computador ficam iguais. O token fica só no navegador e só é enviado para `api.github.com`.
- Sem token, o site lê `docs/data/historico.json` publicado (somente leitura).

> O repositório pode ser público; nesse caso o histórico de treinos também será público.

## Publicar no GitHub Pages

1. Crie um repositório (ex.: `ficha-treino`) e envie estes arquivos.
2. Em **Settings → Pages**: *Source: Deploy from a branch*, branch `main`, pasta `/docs`.
3. Acesse `https://<usuario>.github.io/ficha-treino/`. No celular, “Adicionar à tela de início”.

## Editar a ficha

A ficha está em [`docs/plan.js`](docs/plan.js). Cada posição (`slot`) tem `sets`, `reps` (faixa),
`rest` (segundos), `warm` (`"2"` = 2 séries de aquecimento, `"1"` = 1 série leve) e `variants`
(exercícios equivalentes; `ex` é a chave do histórico, `seed` a carga inicial).
