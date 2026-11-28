// --- CATÁLOGO (\) COM BARRA DE BUSCA ---
let catalogoMf = null;       // linha que estava em edição quando o catálogo abriu
let catalogoItens = [];
let catalogoIdx = 0;

function normalizar(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function itensDoCatalogo() {
  const dinamicos = [];
  funcoesEscopo.forEach((sig, nome) => {
    dinamicos.push({ gatilho: nome, label: `Função ${sig}`, preview: sig, latex: `${nome}\\left(#?\\right)`, palavras: 'funcao definida' });
  });
  return [...dinamicos, ...SNIPPETS, ...SIMBOLOS];
}

function filtrarCatalogo(consulta) {
  const q = normalizar(consulta.trim());
  const todos = itensDoCatalogo();
  if (!q) return todos;

  const pontuados = [];
  todos.forEach((item, ordem) => {
    const gatilho = normalizar(item.gatilho);
    const texto = normalizar(`${item.label} ${item.palavras || ''}`);
    let nota = null;
    if (gatilho === q) nota = 0;
    else if (gatilho.startsWith(q)) nota = 1;
    else if (texto.split(/[\s/|()]+/).some(p => p.startsWith(q))) nota = 2;
    else if (gatilho.includes(q) || texto.includes(q)) nota = 3;
    if (nota !== null) pontuados.push({ item, nota, ordem });
  });
  pontuados.sort((a, b) => a.nota - b.nota || a.ordem - b.ordem);
  return pontuados.map(p => p.item);
}

function renderizarCatalogo() {
  const $lista = $('#catalogo-lista').empty();
  if (!catalogoItens.length) {
    const q = $('#catalogo-input').val().trim();
    $lista.append($('<div class="cat-vazio"></div>').text(
      q ? `Nada encontrado. Enter insere \\${q}` : 'Nada encontrado.'
    ));
    return;
  }
  catalogoItens.forEach((item, i) => {
    const $el = $(`
      <div class="cat-item ${i === catalogoIdx ? 'selected' : ''}">
        <span class="cat-preview">${escaparHtml(item.preview)}</span>
        <span class="cat-label">${escaparHtml(item.label)}</span>
        <span class="cat-cmd">${escaparHtml(item.gatilho)}</span>
      </div>
    `);
    $el.on('mousedown', e => {
      e.preventDefault(); // não deixa o campo de busca perder o foco antes de inserir
      registrar('usuario', 'clicou no catálogo', { busca: $('#catalogo-input').val(), escolhido: item.gatilho });
      inserirDoCatalogo(item);
    });
    $el.on('mousemove', () => {
      if (catalogoIdx !== i) { catalogoIdx = i; marcarSelecionadoCatalogo(); }
    });
    $lista.append($el);
  });
  marcarSelecionadoCatalogo();
}

function marcarSelecionadoCatalogo() {
  const $itens = $('#catalogo-lista .cat-item').removeClass('selected');
  const el = $itens.eq(catalogoIdx).addClass('selected')[0];
  if (el) el.scrollIntoView({ block: 'nearest' });
}

function abrirCatalogo(mf) {
  fecharIntelliSense();
  catalogoMf = mf;
  $('#catalogo-input').val('');
  catalogoItens = filtrarCatalogo('');
  catalogoIdx = 0;

  const $cat = $('#catalogo').css({ display: 'flex', visibility: 'hidden' });
  renderizarCatalogo();

  // Posiciona logo abaixo do cursor; se não couber, abre acima
  const caretEl = mf.shadowRoot && mf.shadowRoot.querySelector('.ML__caret');
  const r = (caretEl || mf).getBoundingClientRect();
  const alt = $cat.outerHeight();
  let top = r.bottom + 8;
  if (top + alt > window.innerHeight - 8) top = Math.max(8, r.top - alt - 8);
  let left = Math.max(8, Math.min(r.left, window.innerWidth - $cat.outerWidth() - 8));
  // No celular o teclado do sistema sobe e cobre a parte de baixo: abre no topo
  if (window.matchMedia('(max-width: 768px)').matches) { top = 56; left = 8; }
  $cat.css({ top: `${top}px`, left: `${left}px`, visibility: 'visible' });

  $('#catalogo-input').trigger('focus');
}

// mf.focus() do MathLive às vezes ignora o pedido quando o foco está num <input> comum;
// nesse caso focamos direto o elemento interno que recebe o teclado.
function focarMathfield(mf) {
  // (mf.hasFocus() pode dizer "sim" mesmo sem o foco real; por isso checamos activeElement)
  mf.focus();
  if (document.activeElement !== mf) {
    const sink = mf.shadowRoot && mf.shadowRoot.querySelector('[part="keyboard-sink"]');
    if (sink) sink.focus();
  }
}

function fecharCatalogo(voltarFoco = true) {
  if (!$('#catalogo').is(':visible')) return;
  const mf = catalogoMf;
  catalogoMf = null;
  if (voltarFoco && mf && document.body.contains(mf)) focarMathfield(mf);
  $('#catalogo').hide();
}

function inserirDoCatalogo(item) {
  const mf = catalogoMf;
  fecharCatalogo(true);
  if (!mf || !document.body.contains(mf)) return;
  mf.insert(item.latex, { selectionMode: 'placeholder' });
  focarMathfield(mf);
  if (mf._rodarAnalise) mf._rodarAnalise();
  persistir();
  registrar('sistema', `inseriu do catálogo${item.gatilho ? ` "${item.gatilho}"` : ''}`, { inseriu: item.latex, ...ctxLinha(mf) });
}

function configurarCatalogo() {
  const $input = $('#catalogo-input');

  $input.on('input', () => {
    catalogoItens = filtrarCatalogo($input.val());
    catalogoIdx = 0;
    renderizarCatalogo();
  });

  $input.on('keydown', (e) => {
    if (e.key === 'ArrowDown' && catalogoItens.length) {
      e.preventDefault();
      catalogoIdx = (catalogoIdx + 1) % catalogoItens.length;
      marcarSelecionadoCatalogo();
    } else if (e.key === 'ArrowUp' && catalogoItens.length) {
      e.preventDefault();
      catalogoIdx = (catalogoIdx - 1 + catalogoItens.length) % catalogoItens.length;
      marcarSelecionadoCatalogo();
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      registrar('usuario', `${e.key} no catálogo`, { busca: $input.val(), escolhido: catalogoItens[catalogoIdx] ? catalogoItens[catalogoIdx].gatilho : null });
      if (catalogoItens.length) {
        inserirDoCatalogo(catalogoItens[catalogoIdx]);
      } else {
        // Sem resultado: insere o comando LaTeX digitado (ex.: \aleph)
        const cmd = $input.val().trim().replace(/[^a-zA-Z]/g, '');
        if (cmd) inserirDoCatalogo({ latex: '\\' + cmd });
        else fecharCatalogo(true);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      registrar('usuario', 'Esc no catálogo', { busca: $input.val() });
      fecharCatalogo(true);
    } else if (e.key === 'Backspace' && $input.val() === '') {
      // Apagar a "\" vazia volta para a linha, como se nada tivesse sido digitado
      e.preventDefault();
      registrar('usuario', 'Backspace no catálogo vazio');
      fecharCatalogo(true);
    }
  });

  // Clique fora fecha sem roubar o foco de onde o usuário clicou
  $input.on('blur', () => setTimeout(() => {
    if (document.activeElement !== $input[0] && $('#catalogo').is(':visible')) {
      registrar('sistema', 'fechou o catálogo (foco saiu)', { busca: $input.val() });
      fecharCatalogo(false);
    }
  }, 0));
}
