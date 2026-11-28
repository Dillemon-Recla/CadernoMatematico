// --- EVENTOS DE UI ---
window.addEventListener('DOMContentLoaded', () => {
  const salvo = carregarEstado();
  if (salvo && Array.isArray(salvo.folhas) && salvo.folhas.length > 0) {
    appState = normalizarEstado(salvo);
    if (!appState.folhas.some(f => f.id === appState.folhaAtivaId)) {
      appState.folhaAtivaId = appState.folhas[0].id;
    }
  } else {
    // Primeira visita: começa com uma folha de exemplo
    const exemplo = criarFolhaExemplo();
    appState = { folhaAtivaId: exemplo.id, grupos: [], folhas: [exemplo] };
  }

  selecionarFolha(appState.folhaAtivaId);
  configurarCatalogo();
  configurarPainelLog();
  configurarExportacao();
  configurarPrivacidade();
  registrar('sistema', 'abriu o caderno', {
    folhas: appState.folhas.length,
    folhaAtiva: (appState.folhas.find(f => f.id === appState.folhaAtivaId) || {}).titulo,
    mathlive: window.MathfieldElement ? MathfieldElement.version : null
  });

  // Toggle da barra lateral. No celular ela começa fechada e fecha sozinha
  // ao escolher uma folha ou tocar fora (ela flutua por cima da folha).
  const telaEstreita = () => window.matchMedia('(max-width: 768px)').matches;
  if (telaEstreita()) $('#sidebar').addClass('escondida');
  $('#btn-toggle-sidebar').on('click', () => {
    $('#sidebar').toggleClass('escondida');
  });
  $('#sidebar-fundo').on('click', () => $('#sidebar').addClass('escondida'));
  $('#lista-folhas, #btn-nova-folha').on('click', () => {
    if (telaEstreita()) $('#sidebar').addClass('escondida');
  });

  // Botão do catálogo (telas de toque, onde a tecla \ não está à mão).
  // mousedown/pointerdown sem default: a linha não perde o foco antes de abrir.
  $('#btn-catalogo').on('pointerdown mousedown', e => e.preventDefault());
  $('#btn-catalogo').on('click', () => {
    const mf = (ultimaLinhaFocada && document.body.contains(ultimaLinhaFocada))
      ? ultimaLinhaFocada : $('#linhas math-field').last()[0];
    if (!mf) return;
    registrar('usuario', 'botão do catálogo', ctxLinha(mf));
    abrirCatalogo(mf);
  });

  // Soltar uma folha arrastada fora dos grupos tira ela do grupo
  aceitarSoltar($('#lista-folhas'), null);

  // Criar novo grupo (já abre o nome para editar)
  $('#btn-novo-grupo').on('click', () => {
    const g = criarObjetoGrupo();
    appState.grupos.push(g);
    registrar('usuario', 'criou grupo', { grupo: g.nome });
    salvarEstado(appState);
    renomearGrupo(g);
  });

  // Criar nova folha (em branco)
  $('#btn-nova-folha').on('click', () => {
    persistir();
    const nova = criarObjetoFolha();
    appState.folhas.push(nova);
    registrar('usuario', 'criou nova folha', { folha: nova.titulo });
    selecionarFolha(nova.id);
  });

  // Renomear folha ativa
  let renomeouTimer = null;
  $('#titulo-folha-input').on('input', function() {
    const folha = appState.folhas.find(f => f.id === appState.folhaAtivaId);
    if (folha) {
      folha.titulo = $(this).val() || 'Sem título';
      renderizarSidebar();
      salvarEstado(appState);
      clearTimeout(renomeouTimer);
      renomeouTimer = setTimeout(() => registrar('usuario', 'renomeou folha', { folha: folha.titulo }), 800);
    }
  });

  // Modal de confirmação para apagar tudo
  $('#btn-abrir-modal-apagar').on('click', () => {
    $('#modal-overlay').css('display', 'flex');
  });

  $('#btn-cancelar-apagar, #modal-overlay').on('click', function(e) {
    if (e.target === this) $('#modal-overlay').hide();
  });

  $('#btn-confirmar-apagar').on('click', () => {
    registrar('usuario', 'apagou todos os dados', { folhas: appState.folhas.length });
    limparTodosDados();
    const nova = criarObjetoFolha('Folha 1');
    appState = { folhaAtivaId: nova.id, grupos: [], folhas: [nova] };
    selecionarFolha(nova.id);
    $('#modal-overlay').hide();
  });
});
