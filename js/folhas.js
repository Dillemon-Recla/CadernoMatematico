// --- RENDERIZAÇÃO DE FOLHAS E SIDEBAR ---
function renderizarSidebar() {
  const $lista = $('#lista-folhas').empty();
  appState.folhas.forEach(folha => {
    const ativa = folha.id === appState.folhaAtivaId ? 'ativa' : '';
    const $item = $(`
      <div class="folha-item ${ativa}">
        <span>${escaparHtml(folha.titulo)}</span>
        ${appState.folhas.length > 1 ? '<span class="del-folha" title="Excluir folha">✕</span>' : ''}
      </div>
    `);

    $item.on('click', (e) => {
      if ($(e.target).hasClass('del-folha')) {
        e.stopPropagation();
        registrar('usuario', 'excluiu folha', { folha: folha.titulo });
        excluirFolha(folha.id);
        return;
      }
      registrar('usuario', 'abriu folha', { folha: folha.titulo });
      selecionarFolha(folha.id);
    });

    $lista.append($item);
  });
}

function selecionarFolha(id) {
  appState.folhaAtivaId = id;
  const folha = appState.folhas.find(f => f.id === id);
  if (!folha) return;

  $('#titulo-folha-input').val(folha.titulo);
  $('#linhas').empty();
  folha.linhas.forEach((l, idx) => criarLinhaDOM(l, null, idx === folha.linhas.length - 1));
  renderizarSidebar();
  salvarEstado(appState);
}

function excluirFolha(id) {
  appState.folhas = appState.folhas.filter(f => f.id !== id);
  if (appState.folhaAtivaId === id) {
    appState.folhaAtivaId = appState.folhas[0].id;
  }
  selecionarFolha(appState.folhaAtivaId);
}
