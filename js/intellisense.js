let funcoesEscopo = new Map();
let sugestoesAtuais = [];
let idxSugestao = 0;
let prefixoAtual = '';

function atualizarEscopoSheet() {
  funcoesEscopo.clear();
  $('#linhas math-field').each(function() {
    const { definicaoFuncao } = analisarLinha(this.value);
    if (definicaoFuncao) {
      funcoesEscopo.set(definicaoFuncao.nome, `${definicaoFuncao.nome}(${definicaoFuncao.param})`);
    }
  });

  const $bar = $('#simbolos-bar').html('<span>Escopo:</span>');
  if (funcoesEscopo.size === 0) {
    $bar.append('<span style="opacity:0.5">vazio</span>');
  } else {
    funcoesEscopo.forEach(sig => $bar.append($('<span class="simbolo-chip"></span>').text(sig)));
  }
}

function atualizarIntelliSense(mf, forcarTodos = false) {
  // Lê o LaTeX do início até o cursor sem mexer na seleção
  const antes = mf.getValue(0, mf.position, 'latex');

  const match = antes.match(/([a-zA-Z]{2,})$/);
  prefixoAtual = match ? match[1].toLowerCase() : '';

  const dinamicos = [];
  funcoesEscopo.forEach((sig, nome) => {
    dinamicos.push({ gatilho: nome, label: `Função ${sig}`, preview: sig, latex: `${nome}\\left(#?\\right)` });
  });

  const todos = [...dinamicos, ...SNIPPETS];
  if (forcarTodos) {
    sugestoesAtuais = todos;
  } else if (prefixoAtual.length >= 2) {
    sugestoesAtuais = todos.filter(s => s.gatilho.startsWith(prefixoAtual));
  } else {
    fecharIntelliSense();
    return;
  }

  if (!sugestoesAtuais.length) {
    fecharIntelliSense();
    return;
  }

  idxSugestao = 0;
  renderizarIntelliSense(mf);
}

function renderizarIntelliSense(mf) {
  const $box = $('#intellisense').empty();
  sugestoesAtuais.forEach((item, i) => {
    const $el = $(`
      <div class="is-item ${i === idxSugestao ? 'selected' : ''}">
        <span>${escaparHtml(item.label)}</span>
        <span class="is-preview">${escaparHtml(item.preview)}</span>
      </div>
    `);
    $el.on('mousedown', e => {
      e.preventDefault();
      registrar('usuario', 'clicou na sugestão', ctxLinha(mf));
      aplicarSugestao(mf, item);
    });
    $box.append($el);
  });

  // MathLive não expõe a posição do cursor; lemos o elemento do caret no shadow DOM
  const caretEl = mf.shadowRoot && mf.shadowRoot.querySelector('.ML__caret');
  const rect = (caretEl || mf).getBoundingClientRect();
  const top = rect.bottom + 8;
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - 280));
  $box.css({ top: `${top}px`, left: `${left}px` }).show();
}

function fecharIntelliSense() {
  $('#intellisense').hide();
  sugestoesAtuais = [];
  prefixoAtual = '';
}

function aplicarSugestao(mf, item) {
  if (prefixoAtual) {
    // Apaga só o prefixo. Não dá para apagar prefixoAtual.length vezes:
    // o MathLive pode ter virado "lim"/"pi" num único átomo (\lim, \pi), e
    // apagar a mais "come" o parêntese ou a estrutura em volta.
    const antes = mf.getValue(0, mf.position, 'latex');
    const alvo = antes.replace(/\\?[a-zA-Z]+$/, '');
    for (let i = 0; i < prefixoAtual.length; i++) {
      const atual = mf.getValue(0, mf.position, 'latex');
      if (atual.length <= alvo.length || !/[a-zA-Z]$/.test(atual)) break;
      const at = atomoNoCursor(mf);
      if (at && at.type === 'first') break; // início do ramo: nunca sai dele
      mf.executeCommand('deleteBackward');
    }
  }
  mf.insert(item.latex, { focus: true });
  fecharIntelliSense();
  persistir();
  registrar('sistema', `aplicou a sugestão "${item.gatilho}"`, { prefixo: prefixoAtual, inseriu: item.latex, ...ctxLinha(mf) });
}
