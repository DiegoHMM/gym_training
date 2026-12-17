// Ficha de treino (fonte: Ficha_Treino_ABC.xlsx).
// Cada "slot" é uma posição da ficha. "variants" são exercícios equivalentes:
// você escolhe um no dia, e cada um tem o próprio histórico de carga (chave = ex).
// "seed" é a carga inicial da planilha, usada só enquanto não houver histórico.
// warm: "2" = 2 séries (~50% x 10–12 e ~70% x 5–6), "1" = 1 série leve x 8–10.

window.PLAN = {
  A: {
    name: "Treino A",
    items: [
      { type: "warmup", min: 5 },
      // Pliometria: sem carga (seed null), antes dos pesos. Após 2–3 semanas, passar para 3 séries e tirar 1 da panturrilha.
      { type: "slot", id: "A-plio-caixote", sets: 2, reps: [4, 5], rest: 75, min: 3,
        note: "Pliometria, sem carga. Aterrisse macio e desça do caixote andando.",
        variants: [{ ex: "salto-caixote", name: "Salto no caixote", seed: null }] },
      { type: "slot", id: "A-plio-vertical", sets: 2, reps: [4, 5], rest: 75, min: 3,
        note: "Pliometria, sem carga. Altura máxima; pare se o salto perder altura.",
        variants: [{ ex: "salto-vertical", name: "Salto vertical com contramovimento", seed: null }] },
      { type: "slot", id: "A-plio-pogo", sets: 2, reps: [12, 15], rest: 60, min: 2,
        note: "Pliometria, sem carga. Saltitos rápidos de tornozelo, joelho quase estendido.",
        variants: [{ ex: "pogo-jumps", name: "Pogo jumps", seed: null }] },
      { type: "slot", id: "A-agachamento", warm: "2", sets: 3, reps: [6, 8], rest: 120, min: 11,
        variants: [
          { ex: "agachamento-livre", name: "Agachamento livre", seed: 20 },
          { ex: "agachamento-hack", name: "Agachamento hack", seed: 40 },
        ] },
      { type: "slot", id: "A-supino", warm: "1", sets: 3, reps: [6, 8], rest: 120, min: 9,
        note: "Planilha: 15 kg (obs. 17,5)",
        variants: [{ ex: "supino-reto-barra", name: "Supino reto com barra", seed: 15 }] },
      { type: "slot", id: "A-puxada", warm: "1", sets: 3, reps: [8, 10], rest: 90, min: 7,
        variants: [{ ex: "puxada-frontal", name: "Puxada frontal", seed: 35 }] },
      { type: "slot", id: "A-mesa-flexora", sets: 3, reps: [10, 12], rest: 75, min: 6,
        variants: [{ ex: "mesa-flexora", name: "Mesa flexora", seed: 25 }] },
      { type: "biset", rest: 60, min: 7, slots: [
        { type: "slot", id: "A-bi-lateral", sets: 3, reps: [12, 15],
          variants: [{ ex: "elevacao-lateral", name: "Elevação lateral", seed: 9 }] },
        { type: "slot", id: "A-bi-triceps", sets: 3, reps: [10, 12],
          variants: [{ ex: "triceps-pulley", name: "Tríceps pulley", seed: 30 }] },
      ] },
      { type: "slot", id: "A-panturrilha", sets: 3, reps: [12, 15], rest: 60, min: 5,
        variants: [{ ex: "panturrilha-em-pe", name: "Panturrilha em pé", seed: 58 }] },
    ],
  },
  B: {
    name: "Treino B",
    items: [
      { type: "warmup", min: 5 },
      { type: "slot", id: "B-afundo", warm: "2", sets: 3, reps: [8, 10], rest: 120, min: 11,
        variants: [{ ex: "afundo", name: "Afundo", seed: 12 }] },
      { type: "slot", id: "B-supino-inclinado", warm: "1", sets: 3, reps: [8, 10], rest: 90, min: 8,
        variants: [{ ex: "supino-inclinado-halteres", name: "Supino inclinado com halteres", seed: 20 }] },
      { type: "slot", id: "B-remada", warm: "1", sets: 3, reps: [8, 10], rest: 90, min: 7,
        variants: [
          { ex: "remada-curvada", name: "Remada curvada", seed: 35 },
          { ex: "remada-maquina", name: "Remada na máquina", seed: 35 },
        ] },
      { type: "slot", id: "B-desenvolvimento", sets: 3, reps: [8, 10], rest: 90, min: 7,
        variants: [{ ex: "desenvolvimento-halteres", name: "Desenvolvimento com halteres", seed: 10 }] },
      { type: "biset", rest: 60, min: 7, slots: [
        { type: "slot", id: "B-bi-extensora", sets: 3, reps: [10, 12],
          variants: [{ ex: "cadeira-extensora", name: "Cadeira extensora", seed: 25 }] },
        { type: "slot", id: "B-bi-rosca", sets: 3, reps: [10, 12],
          variants: [{ ex: "rosca-direta", name: "Rosca direta", seed: null }] },
      ] },
    ],
  },
  C: {
    name: "Treino C",
    items: [
      { type: "warmup", min: 5 },
      // Pliometria: sem carga (seed null), antes dos pesos. Após 2–3 semanas, passar para 3 séries (menos nos unilaterais).
      { type: "slot", id: "C-plio-horizontal", sets: 2, reps: [3, 4], rest: 75, min: 3,
        note: "Pliometria, sem carga. Aterrisse parado, joelho alinhado ao pé.",
        variants: [{ ex: "salto-horizontal", name: "Salto horizontal", seed: null }] },
      { type: "slot", id: "C-plio-skater", sets: 2, reps: [4, 5], rest: 75, min: 4,
        note: "Pliometria, sem carga. Reps por lado.",
        variants: [{ ex: "skater-jumps", name: "Skater jumps", seed: null }] },
      { type: "slot", id: "C-plio-unilateral", sets: 2, reps: [4, 5], rest: 75, min: 3,
        note: "Pliometria, sem carga. Saltos curtos para a frente, reps por perna.",
        variants: [{ ex: "salto-unilateral", name: "Saltos unilaterais curtos", seed: null }] },
      { type: "slot", id: "C-legpress", warm: "2", sets: 3, reps: [10, 12], rest: 90, min: 9,
        variants: [{ ex: "leg-press-45", name: "Leg press 45°", seed: 110 }] },
      { type: "slot", id: "C-supino", warm: "1", sets: 3, reps: [10, 12], rest: 90, min: 7,
        variants: [
          { ex: "supino-reto-halteres", name: "Supino reto com halteres", seed: 15 },
          { ex: "supino-maquina", name: "Supino na máquina", seed: null },
        ] },
      { type: "slot", id: "C-costas", warm: "1", sets: 3, reps: [10, 12], rest: 90, min: 8,
        variants: [
          { ex: "remada-unilateral", name: "Remada unilateral", seed: 35 },
          { ex: "puxada-pegada-neutra", name: "Puxada pegada neutra", seed: null },
        ] },
      { type: "slot", id: "C-cadeira-flexora", sets: 3, reps: [10, 12], rest: 75, min: 6,
        variants: [{ ex: "cadeira-flexora", name: "Cadeira flexora", seed: null }] },
      { type: "biset", rest: 60, min: 7, slots: [
        { type: "slot", id: "C-bi-lateral", sets: 3, reps: [12, 15],
          variants: [{ ex: "elevacao-lateral", name: "Elevação lateral", seed: 8 }] },
        { type: "slot", id: "C-bi-triceps", sets: 3, reps: [10, 12],
          variants: [
            { ex: "triceps-frances", name: "Tríceps francês", seed: 15 },
            { ex: "triceps-corda", name: "Tríceps corda", seed: null },
          ] },
      ] },
      { type: "biset", rest: 60, min: 7, slots: [
        { type: "slot", id: "C-bi-martelo", sets: 3, reps: [10, 12],
          variants: [{ ex: "rosca-martelo", name: "Rosca martelo", seed: 12.5 }] },
        { type: "slot", id: "C-bi-panturrilha", sets: 3, reps: [12, 15],
          variants: [{ ex: "panturrilha-sentada", name: "Panturrilha sentada", seed: 25 }] },
      ] },
    ],
  },
};
