// --- RENDERIZAÇÃO DE FOLHAS, GRUPOS E SIDEBAR ---
function folhaAtiva() {
  return appState.folhas.find(f => f.id === appState.folhaAtivaId);
}

function renderizarSidebar() {
  const $lista = $('#lista-folhas').empty();

  appState.grupos.forEach(grupo => {
    const folhas = appState.folhas.filter(f => f.grupoId === grupo.id);
    const $grupo = $(`
      <div class="grupo ${grupo.aberto ? 'aberto' : ''}">
        <div class="grupo-cab">
          <span class="grupo-seta">${grupo.aberto ? '▾' : '▸'}</span>
          <span class="grupo-nome"></span>
          <span class="grupo-qtd">${folhas.length}</span>
          <button class="btn-mais" title="Opções do grupo">⋮</button>
        </div>
        <div class="grupo-folhas"></div>
      </div>
    `);
    $grupo.find('.grupo-nome').text(grupo.nome);
    $grupo.find('.grupo-cab').on('click', (e) => {
      if ($(e.target).closest('.btn-mais, input').length) return;
      grupo.aberto = !grupo.aberto;
      salvarEstado(appState);
      renderizarSidebar();
    });
    $grupo.find('.btn-mais').on('click', (e) => {
      e.stopPropagation();
      abrirMenuAcoes(e.currentTarget, menuDoGrupo(grupo, $grupo));
    });
    aceitarSoltar($grupo, grupo.id);
    const $dentro = $grupo.find('.grupo-folhas');
    if (!folhas.length) $dentro.append('<div class="grupo-vazio">Arraste folhas para cá ou use ⋮ → Mover</div>');
    folhas.forEach(f => $dentro.append(itemFolha(f)));
    $lista.append($grupo);
  });

  const soltas = appState.folhas.filter(f => !f.grupoId);
  if (appState.grupos.length && soltas.length) $lista.append('<div class="sem-grupo">Sem grupo</div>');
  soltas.forEach(f => $lista.append(itemFolha(f)));
}

function itemFolha(folha) {
  const ativa = folha.id === appState.folhaAtivaId ? 'ativa' : '';
  const $item = $(`
    <div class="folha-item ${ativa}" draggable="true">
      <span class="folha-titulo"></span>
      <button class="btn-mais" title="Opções da folha">⋮</button>
    </div>
  `);
  $item.find('.folha-titulo').text(folha.titulo);
  $item.on('click', (e) => {
    if ($(e.target).closest('.btn-mais').length) {
      e.stopPropagation();
      abrirMenuAcoes(e.target, menuDaFolha(folha));
      return;
    }
    registrar('usuario', 'abriu folha', { folha: folha.titulo });
    persistir();
    selecionarFolha(folha.id);
  });
  $item.on('dragstart', (e) => {
    e.originalEvent.dataTransfer.setData('text/plain', folha.id);
    e.originalEvent.dataTransfer.effectAllowed = 'move';
  });
  return $item;
}

// Arrastar e soltar (no computador): soltar num grupo põe a folha nele;
// soltar fora de qualquer grupo tira do grupo.
function aceitarSoltar($alvo, grupoId) {
  $alvo.on('dragover', (e) => { e.preventDefault(); e.stopPropagation(); $alvo.addClass('soltando'); });
  $alvo.on('dragleave', (e) => { if (!$alvo[0].contains(e.relatedTarget)) $alvo.removeClass('soltando'); });
  $alvo.on('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    $alvo.removeClass('soltando');
    const id = e.originalEvent.dataTransfer.getData('text/plain');
    moverFolha(id, grupoId);
  });
}

function moverFolha(folhaId, grupoId) {
  const folha = appState.folhas.find(f => f.id === folhaId);
  if (!folha || folha.grupoId === grupoId) return;
  folha.grupoId = grupoId;
  const grupo = appState.grupos.find(g => g.id === grupoId);
  if (grupo) grupo.aberto = true;
  registrar('usuario', grupo ? 'moveu folha para grupo' : 'tirou folha do grupo', { folha: folha.titulo, grupo: grupo ? grupo.nome : null });
  salvarEstado(appState);
  renderizarSidebar();
}

function menuDaFolha(folha) {
  const itens = [
    { label: 'Baixar em PDF', acao: () => baixarPDF([folha], folha.titulo) },
    { label: 'Baixar em JSON', acao: () => baixarJSON([folha], folha.titulo) },
    { separador: true }
  ];
  appState.grupos.forEach(g => {
    if (g.id !== folha.grupoId) itens.push({ label: `Mover para “${g.nome}”`, acao: () => moverFolha(folha.id, g.id) });
  });
  if (folha.grupoId) itens.push({ label: 'Tirar do grupo', acao: () => moverFolha(folha.id, null) });
  itens.push({
    label: 'Novo grupo com esta folha',
    acao: () => {
      const g = criarObjetoGrupo();
      appState.grupos.push(g);
      registrar('usuario', 'criou grupo', { grupo: g.nome });
      moverFolha(folha.id, g.id);
      renomearGrupo(g);
    }
  });
  itens.push({ separador: true });
  itens.push({
    label: 'Excluir folha', perigo: true, desativado: appState.folhas.length <= 1,
    acao: () => { registrar('usuario', 'excluiu folha', { folha: folha.titulo }); excluirFolha(folha.id); }
  });
  return itens;
}

function menuDoGrupo(grupo) {
  const folhas = () => appState.folhas.filter(f => f.grupoId === grupo.id);
  return [
    {
      label: 'Nova folha neste grupo',
      acao: () => {
        persistir();
        const nova = criarObjetoFolha(null, grupo.id);
        grupo.aberto = true;
        appState.folhas.push(nova);
        registrar('usuario', 'criou nova folha', { folha: nova.titulo, grupo: grupo.nome });
        selecionarFolha(nova.id);
      }
    },
    { label: 'Renomear grupo', acao: () => renomearGrupo(grupo) },
    { separador: true },
    { label: 'Baixar grupo em PDF', desativado: !folhas().length, acao: () => baixarPDF(folhas(), grupo.nome) },
    { label: 'Baixar grupo em JSON', desativado: !folhas().length, acao: () => baixarJSON(folhas(), grupo.nome, [grupo]) },
    { separador: true },
    {
      label: 'Desfazer grupo (as folhas ficam)',
      acao: () => {
        folhas().forEach(f => { f.grupoId = null; });
        appState.grupos = appState.grupos.filter(g => g.id !== grupo.id);
        registrar('usuario', 'desfez grupo', { grupo: grupo.nome });
        salvarEstado(appState);
        renderizarSidebar();
      }
    }
  ];
}

// Troca o nome do grupo por um campo de texto ali mesmo (sem prompt())
function renomearGrupo(grupo) {
  renderizarSidebar();
  const idx = appState.grupos.indexOf(grupo);
  const $nome = $('#lista-folhas .grupo').eq(idx).find('.grupo-nome');
  const $input = $('<input type="text" class="grupo-input" maxlength="60">').val(grupo.nome);
  $nome.replaceWith($input);
  $input.trigger('focus').trigger('select');
  let feito = false;
  const concluir = (salvar) => {
    if (feito) return;
    feito = true;
    const nome = $input.val().trim();
    if (salvar && nome && nome !== grupo.nome) {
      registrar('usuario', 'renomeou grupo', { de: grupo.nome, para: nome });
      grupo.nome = nome;
      salvarEstado(appState);
    }
    renderizarSidebar();
  };
  $input.on('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); concluir(true); }
    else if (e.key === 'Escape') { e.preventDefault(); concluir(false); }
  });
  $input.on('blur', () => concluir(true));
}

// --- MENU DE AÇÕES (⋮) ---
function abrirMenuAcoes(ancora, itens) {
  const $menu = $('#menu-acoes').empty();
  itens.forEach(item => {
    if (item.separador) { $menu.append('<div class="menu-sep"></div>'); return; }
    const $el = $('<button class="menu-item"></button>').text(item.label)
      .toggleClass('perigo', !!item.perigo)
      .prop('disabled', !!item.desativado);
    $el.on('click', (e) => { e.stopPropagation(); fecharMenuAcoes(); item.acao(); });
    $menu.append($el);
  });
  $menu.css({ display: 'block', visibility: 'hidden', top: 0, left: 0 });
  const r = ancora.getBoundingClientRect();
  const w = $menu.outerWidth(), h = $menu.outerHeight();
  let top = r.bottom + 4;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
  const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
  $menu.css({ top: `${top}px`, left: `${left}px`, visibility: 'visible' });
}

function fecharMenuAcoes() { $('#menu-acoes').hide(); }

function selecionarFolha(id) {
  appState.folhaAtivaId = id;
  const folha = folhaAtiva();
  if (!folha) return;

  $('#titulo-folha-input').val(folha.titulo);
  $('#linhas').empty();
  folha.linhas.forEach((l, idx) => criarLinhaDOM(l, null, idx === folha.linhas.length - 1));
  renderizarSidebar();
  salvarEstado(appState);
}

function excluirFolha(id) {
  if (appState.folhas.length <= 1) return;
  appState.folhas = appState.folhas.filter(f => f.id !== id);
  if (appState.folhaAtivaId === id) {
    appState.folhaAtivaId = appState.folhas[0].id;
  }
  selecionarFolha(appState.folhaAtivaId);
}
