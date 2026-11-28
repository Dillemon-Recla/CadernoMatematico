// --- CASOS: o que o Enter e o Ctrl+Backspace precisam garantir ---
// Regras combinadas:
//  1. Enter confirma o nível atual (próximo campo vazio, ou sai do parêntese /
//     da estrutura). Só quebra a linha quando não sobra nenhum nível.
//  2. Enter nunca apaga nem troca o que foi digitado (no máximo fecha um ")").
//  3. Ao quebrar a linha não pode sobrar campo vazio, ")" invisível nem "(" sem par.
//  4. Ctrl+Backspace só move o cursor para dentro (nunca apaga), e depois disso
//     os Enters voltam a sair até quebrar a linha.
//  5. Nenhum erro de JavaScript no caderno.

const MAX_PASSOS = 30;

class FalhaTeste extends Error {}
const falhar = (msg) => { throw new FalhaTeste(msg); };

// Conteúdo sem delimitadores: o Enter pode fechar parênteses (ou pôr parênteses
// na base de uma potência, \left. → \left( ), mas não mexer no resto
const essencia = (v) => v.replace(/\\left\.?|\\right\.?|[()\s]/g, '');

// Aperta Enter (preenchendo cada campo vazio com "1") até criar a linha nova
function confirmarAteQuebrar(mf) {
  const n0 = Motor.linhas().length;
  let preenchidos = 0;
  for (let passo = 1; passo <= MAX_PASSOS; passo++) {
    if (Motor.noCampoVazio(mf)) { Motor.digitar(mf, '1'); preenchidos++; }
    const antes = { v: mf.value, p: mf.position, nivel: Motor.profundidade(mf) };
    Motor.tecla(mf, 'Enter');

    if (Motor.linhas().length > n0) {
      if (antes.nivel > 0) falhar(`quebrou a linha ainda dentro de ${antes.nivel} estrutura(s): ${antes.v}`);
      if (antes.v.includes('\\placeholder')) falhar(`quebrou a linha com campo vazio sobrando: ${antes.v}`);
      if (Motor.fantasmas(mf) > 0) falhar(`quebrou a linha com ")" invisível: ${antes.v}`);
      if (Motor.parentesesSoltosAbertos(mf) > 0) falhar(`quebrou a linha com "(" sem par: ${antes.v}`);
      if (mf.value !== antes.v) falhar(`o Enter que quebrou a linha mudou o conteúdo: ${antes.v} → ${mf.value}`);
      return { passos: passo, preenchidos };
    }
    if (essencia(mf.value) !== essencia(antes.v)) falhar(`Enter mudou o conteúdo: ${antes.v} → ${mf.value}`);
    if (mf.value === antes.v && mf.position === antes.p) falhar(`Enter não fez nada (travou) em: ${antes.v}, pos ${antes.p}`);
  }
  falhar(`não saiu da linha depois de ${MAX_PASSOS} Enters: ${mf.value}`);
}

// Do fim da linha, Ctrl+Backspace até não ter mais onde entrar; depois sai de novo
function voltarETornarASair(mf) {
  const final = mf.value;
  mf.focus();
  mf.position = mf.lastOffset;
  let entradas = 0;
  for (let i = 0; i < MAX_PASSOS; i++) {
    const p = mf.position;
    Motor.tecla(mf, 'Backspace', { ctrl: true });
    if (mf.value !== final) falhar(`Ctrl+Backspace mudou o conteúdo: ${final} → ${mf.value}`);
    if (mf.position === p) break;
    entradas++;
  }
  if (entradas === MAX_PASSOS) falhar('Ctrl+Backspace não parou de entrar');
  const volta = confirmarAteQuebrar(mf);
  if (mf.value !== final) falhar(`ida e volta mudou o conteúdo: ${final} → ${mf.value}`);
  return { entradas, saidas: volta.passos };
}

// Itens do catálogo/snippets que viram estruturas com campos
function itensDeTeste() {
  const snippets = Motor.global('SNIPPETS');
  const simbolos = Motor.global('SIMBOLOS');
  const todos = [...snippets, ...simbolos];
  const comCampos = todos.filter(i => i.latex.includes('#?'));
  return { todos, comCampos, snippets };
}

// Onde o item é inserido
const CONTEXTOS = [
  { nome: 'linha vazia', preparar: () => {} },
  { nome: 'dentro de "(" digitado', preparar: (mf) => Motor.digitar(mf, 'x+(') },
  { nome: 'no numerador de fração', preparar: (mf) => Motor.inserir(mf, '\\frac{#?}{#0}') },
  { nome: 'no expoente', preparar: (mf) => Motor.inserir(mf, 'x^{#?}') },
  { nome: 'dentro de raiz', preparar: (mf) => Motor.inserir(mf, '\\sqrt{#?}') },
];

function casoDeEstrutura(grupo, nome, montar) {
  return {
    grupo, nome,
    rodar: () => {
      const mf = Motor.linhaNova();
      montar(mf);
      const ida = confirmarAteQuebrar(mf);
      const volta = voltarETornarASair(mf);
      return `${ida.passos} Enter(s), ${ida.preenchidos} campo(s); volta: entrou ${volta.entradas}×, saiu com ${volta.saidas} Enter(s) — ${mf.value}`;
    },
  };
}

function gerarCasos() {
  const { todos, comCampos, snippets } = itensDeTeste();
  const casos = [];

  // 1) Cada item do catálogo em cada contexto
  for (const ctx of CONTEXTOS) {
    for (const item of todos) {
      casos.push(casoDeEstrutura(`Catálogo — ${ctx.nome}`, `${item.gatilho} (${item.label})`, (mf) => {
        ctx.preparar(mf);
        Motor.inserir(mf, item.latex);
      }));
    }
  }

  // 2) Estrutura dentro de estrutura (todas as combinações com campos)
  for (const fora of comCampos) {
    for (const dentro of comCampos) {
      casos.push(casoDeEstrutura('Estrutura dentro de estrutura', `${dentro.gatilho} dentro de ${fora.gatilho}`, (mf) => {
        Motor.inserir(mf, fora.latex);
        Motor.inserir(mf, dentro.latex);
      }));
    }
  }

  // 3) Parênteses digitados (como no teclado de verdade)
  const digitados = ['(', 'a+(b', 'a+(b+(c', '((x', 'f(x)=(x+1', '2(3+(4(5', '[a+(b', '|x'];
  for (const t of digitados) {
    casos.push(casoDeEstrutura('Parênteses digitados', JSON.stringify(t), (mf) => Motor.digitar(mf, t)));
  }
  casos.push(casoDeEstrutura('Parênteses digitados', 'parêntese dentro de fração', (mf) => {
    Motor.inserir(mf, '\\frac{#?}{#0}');
    Motor.digitar(mf, '(x+(y');
  }));

  // 4) Gatilhos digitados + Tab dão o mesmo resultado que inserir direto
  // (texto digitado tecla a tecla, ou LaTeX inserido como se viesse do catálogo)
  const prefixos = [
    { nome: '', preparar: () => {} },
    { nome: 'x+(', preparar: (mf) => Motor.digitar(mf, 'x+(') },
    { nome: 'a·', preparar: (mf) => Motor.inserir(mf, 'a\\cdot') },
    { nome: 'numerador de fração', preparar: (mf) => Motor.inserir(mf, '\\frac{#?}{#0}') },
  ];
  for (const pre of prefixos) {
    for (const item of snippets) {
      casos.push({
        grupo: `Gatilho + Tab${pre.nome ? ` depois de "${pre.nome}"` : ''}`,
        nome: item.gatilho,
        rodar: async () => {
          const ref = Motor.linhaNova();
          pre.preparar(ref);
          Motor.inserir(ref, item.latex);
          const esperado = ref.value;

          const mf = Motor.linhaNova();
          pre.preparar(mf);
          Motor.digitar(mf, item.gatilho);
          await Motor.pausa(30);
          if (!Motor.w.$('#intellisense').is(':visible')) falhar('a lista de sugestões não abriu');
          const sugerido = Motor.global('sugestoesAtuais')[Motor.global('idxSugestao')];
          if (!sugerido || sugerido.gatilho !== item.gatilho) {
            falhar(`a primeira sugestão foi "${sugerido && sugerido.gatilho}", não "${item.gatilho}"`);
          }
          Motor.tecla(mf, 'Tab');
          if (mf.value !== esperado) falhar(`esperado ${esperado}, ficou ${mf.value}`);
          return mf.value;
        },
      });
    }
  }

  // 4b) "/" é divisão; Alt+/ é fração
  casos.push({
    grupo: 'Teclas / e Alt+/',
    nome: '"8/2" vira 8÷2',
    rodar: () => {
      const mf = Motor.linhaNova();
      Motor.digitar(mf, '8');
      Motor.tecla(mf, '/');
      Motor.digitar(mf, '2');
      if (mf.value !== '8\\div2') falhar(`ficou ${mf.value}`);
      return mf.value;
    },
  });
  casos.push({
    grupo: 'Teclas / e Alt+/',
    nome: '"8" Alt+/ "2" vira fração',
    rodar: () => {
      const mf = Motor.linhaNova();
      Motor.digitar(mf, '8');
      Motor.tecla(mf, '/', { alt: true });
      Motor.digitar(mf, '2');
      // o MathLive escreve frações de um dígito na forma curta (\frac82)
      if (!['\\frac{8}{2}', '\\frac82'].includes(mf.value)) falhar(`ficou ${mf.value}`);
      return mf.value;
    },
  });

  // 4c) Potência (pot): começa na base; Enter vai para o expoente
  const potencias = [
    { base: 'x', exp: 'n+1', esperado: '\\left.x\\right.^{n+1}' },
    { base: 'x+1', exp: 'n', esperado: '\\left(x+1\\right)^{n}' },
    { base: '(x+1', exp: 'n', esperado: '\\left(x+1\\right)^{n}' },
    { base: '2a', exp: '3', esperado: '\\left(2a\\right)^3' },
  ];
  for (const p of potencias) {
    casos.push({
      grupo: 'Potência: base → Enter → expoente',
      nome: `base "${p.base}", expoente "${p.exp}"`,
      rodar: () => {
        const mf = Motor.linhaNova();
        Motor.inserir(mf, '\\left.#?\\right.^{#0}');
        Motor.digitar(mf, p.base);
        Motor.tecla(mf, 'Enter');
        if (!Motor.noCampoVazio(mf)) falhar(`o Enter não foi para o expoente: ${mf.value}`);
        Motor.digitar(mf, p.exp);
        if (mf.value !== p.esperado) falhar(`esperado ${p.esperado}, ficou ${mf.value}`);
        const fim = confirmarAteQuebrar(mf);
        return `${mf.value} (${fim.passos} Enter(s) até a linha nova)`;
      },
    });
  }

  // 5) Catálogo pela tecla \ com busca
  for (const item of comCampos.slice(0, 12)) {
    casos.push({
      grupo: 'Catálogo pela tecla \\',
      nome: item.gatilho,
      rodar: async () => {
        const mf = Motor.linhaNova();
        Motor.tecla(mf, '\\');
        await Motor.pausa(30);
        const $busca = Motor.w.$('#catalogo input');
        if (!Motor.w.$('#catalogo').is(':visible')) falhar('o catálogo não abriu');
        $busca.val(item.gatilho).trigger('input');
        await Motor.pausa(30);
        Motor.tecla($busca[0], 'Enter');
        await Motor.pausa(30);
        if (Motor.w.$('#catalogo').is(':visible')) falhar('o catálogo não fechou');
        const ref = Motor.linhaNova();
        Motor.inserir(ref, item.latex);
        const esperado = ref.value;
        // o catálogo inseriu na linha que foi apagada por linhaNova(); compara pelo log
        const ult = Motor.global('logs').filter(e => e.acao.startsWith('inseriu do catálogo')).pop();
        if (!ult || ult.inseriu !== item.latex) falhar(`inseriu ${ult && ult.inseriu}, esperado ${item.latex}`);
        if (ult.valor !== esperado) falhar(`linha ficou ${ult.valor}, esperado ${esperado}`);
        return ult.valor;
      },
    });
  }

  return casos;
}
