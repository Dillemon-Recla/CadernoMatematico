// --- ESTADO DA APLICAÇÃO ---
let appState = {
  folhaAtivaId: null,
  grupos: [],   // [{ id, nome, aberto }]
  folhas: []    // [{ id, titulo, linhas, grupoId }]
};

function novoId(prefixo) {
  return prefixo + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
}

// Folha nova vem em branco: uma linha vazia, nada mais
function criarObjetoFolha(titulo = null, grupoId = null) {
  const num = appState.folhas.length + 1;
  return {
    id: novoId('f_'),
    titulo: titulo || `Folha ${num}`,
    linhas: [''],
    grupoId
  };
}

function criarObjetoGrupo(nome = null) {
  return { id: novoId('g_'), nome: nome || `Grupo ${appState.grupos.length + 1}`, aberto: true };
}

// Só na primeira visita: uma folha que mostra o que dá para fazer
function criarFolhaExemplo() {
  const f = criarObjetoFolha('Exemplo');
  f.linhas = [
    String.raw`f(x)=\frac{x^2+1}{2}`,
    String.raw`\left(a+b\right)^{2}=a^2+2ab+b^2`,
    String.raw`\sum_{k=1}^{n}k=\frac{n\left(n+1\right)}{2}`,
    String.raw`\int_{0}^{1}x^2\,dx=\frac{1}{3}`,
    String.raw`\lim_{x\to0}\frac{\sin x}{x}=1`,
    ''
  ];
  return f;
}

// Aceita estados salvos por versões antigas (sem grupos)
function normalizarEstado(estado) {
  if (!Array.isArray(estado.grupos)) estado.grupos = [];
  const ids = new Set(estado.grupos.map(g => g.id));
  estado.folhas.forEach(f => {
    if (!Array.isArray(f.linhas) || !f.linhas.length) f.linhas = [''];
    if (!ids.has(f.grupoId)) f.grupoId = null;
  });
  return estado;
}

function persistir() {
  const folha = appState.folhas.find(f => f.id === appState.folhaAtivaId);
  if (folha) {
    const linhasAtuais = [];
    $('#linhas math-field').each(function() {
      linhasAtuais.push(this.value);
    });
    folha.linhas = linhasAtuais.length ? linhasAtuais : [''];
  }
  salvarEstado(appState);
}
