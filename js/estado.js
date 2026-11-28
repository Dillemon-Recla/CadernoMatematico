// --- ESTADO DA APLICAÇÃO ---
let appState = {
  folhaAtivaId: null,
  folhas: []
};

function criarObjetoFolha(titulo = null) {
  const num = appState.folhas.length + 1;
  return {
    id: 'f_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    titulo: titulo || `Folha ${num}`,
    linhas: ['f(x) = ']
  };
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
