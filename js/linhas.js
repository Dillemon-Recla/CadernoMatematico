// --- LINHAS DO EDITOR ---
let ultimaLinhaFocada = null; // para o botão do catálogo (celular não tem a tecla \ fácil)

function criarLinhaDOM(valor = '', apos = null, focar = true) {
  const $linha = $(`
    <div class="code-line">
      <span class="line-num"></span>
      <math-field></math-field>
      <span class="linter-badge"></span>
    </div>
  `);

  if (apos) $linha.insertAfter(apos);
  else $('#linhas').append($linha);

  const mf = $linha.find('math-field')[0];
  const $badge = $linha.find('.linter-badge');

  mf.smartFence = true;
  mf.smartSuperscript = true;
  mf.inlineShortcuts = {
    ...mf.inlineShortcuts,
    '->': '\\to',
    '=>': '\\Rightarrow',
    '<=>': '\\Leftrightarrow',
    '!=': '\\neq',
    '<=': '\\le',
    '>=': '\\ge',
    '+-': '\\pm',
    'inf': '\\infty',
    'RR': '\\mathbb{R}',
    'NN': '\\mathbb{N}',
    'ZZ': '\\mathbb{Z}'
  };
  // "/" é divisão (÷), tratado no keydown abaixo; aqui só tiramos o "/ = fração" do MathLive
  mf.keybindings = [
    ...mf.keybindings.filter(k => !/^(alt\+)?(shift\+)?\/$/.test(k.key)),
    { key: '/', ifMode: 'math', command: ['insert', '\\div'] },
  ];

  const rodarAnalise = () => {
    const { avisos } = analisarLinha(mf.value);
    if (avisos.length) $badge.text('⚠ ' + avisos[0]).show();
    else $badge.hide();
    atualizarEscopoSheet();
  };

  // A digitação comum vai para o log agrupada: um registro depois de uma pausa
  let editouTimer = null;
  mf.addEventListener('input', () => {
    persistir(); // primeiro: salvar nunca depende do resto dar certo
    rodarAnalise();
    atualizarIntelliSense(mf, false);
    clearTimeout(editouTimer);
    editouTimer = setTimeout(() => {
      if (document.body.contains(mf)) registrar('usuario', 'editou', ctxLinha(mf));
    }, 800);
  });

  mf.addEventListener('blur', () => setTimeout(fecharIntelliSense, 120));

  // Enter confirma o campo atual: vai para o próximo campo vazio do template;
  // sem campos vazios, sai do template; já fora de tudo, cria nova linha.
  // Shift+Enter sempre cria nova linha.
  const tratarEnter = (shift, nome) => {
    fecharIntelliSense();
    registrar('usuario', nome, ctxLinha(mf));
    const feito = !shift && confirmarCampo(mf);
    if (feito) {
      registrar('sistema', feito, ctxLinha(mf));
      return;
    }
    criarLinhaDOM('', $linha, true);
    persistir();
    registrar('sistema', 'criou nova linha', ctxLinha($linha.next('.code-line').find('math-field')[0]));
  };

  // No celular o ↵ não chega como keydown: o teclado virtual do MathLive (e alguns
  // teclados do sistema) mandam um beforeinput "insertLineBreak". Tratamos igual ao Enter.
  mf.addEventListener('beforeinput', (e) => {
    if (e.inputType !== 'insertLineBreak' && e.inputType !== 'insertParagraph') return;
    e.preventDefault();
    e.stopPropagation();
    if ($('#intellisense').is(':visible') && prefixoAtual.length >= 2) {
      registrar('usuario', '↵ do celular (aceitar sugestão)', ctxLinha(mf));
      aplicarSugestao(mf, sugestoesAtuais[idxSugestao]);
      return;
    }
    tratarEnter(false, 'Enter (teclado do celular)');
  }, true);

  mf.addEventListener('focus', () => { ultimaLinhaFocada = mf; });

  mf.addEventListener('keydown', (e) => {
    const aberto = $('#intellisense').is(':visible');
    if (aberto) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        idxSugestao = (idxSugestao + 1) % sugestoesAtuais.length;
        renderizarIntelliSense(mf);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        idxSugestao = (idxSugestao - 1 + sugestoesAtuais.length) % sugestoesAtuais.length;
        renderizarIntelliSense(mf);
        return;
      }
      if (e.key === 'Tab' || (e.key === 'Enter' && prefixoAtual.length >= 2)) {
        e.preventDefault();
        registrar('usuario', `${e.key} (aceitar sugestão)`, ctxLinha(mf));
        aplicarSugestao(mf, sugestoesAtuais[idxSugestao]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        registrar('usuario', 'Esc (fechar sugestões)', ctxLinha(mf));
        fecharIntelliSense();
        return;
      }
    }

    if ((e.ctrlKey && e.code === 'Space') || e.key === '\\') {
      e.preventDefault();
      e.stopPropagation(); // impede o MathLive de abrir o modo LaTeX dele
      registrar('usuario', `${e.key === '\\' ? '\\' : 'Ctrl+Espaço'} (abrir catálogo)`, ctxLinha(mf));
      abrirCatalogo(mf);
      return;
    }

    // "/" = divisão (÷); Alt+/ = fração. Tratado aqui pelo caractere (e.key) para
    // funcionar em qualquer layout (no ABNT2 o "/" é outra tecla; AltGr+Q manda Ctrl+Alt).
    if (e.key === '/') {
      e.preventDefault();
      e.stopPropagation();
      const fracao = e.altKey && !e.ctrlKey;
      registrar('usuario', fracao ? 'Alt+/ (fração)' : '/ (divisão)', ctxLinha(mf));
      if (fracao) mf.insert('\\frac{#@}{#?}', { selectionMode: 'placeholder' });
      else mf.insert('\\div');
      return;
    }

    if (e.key === 'Enter' || e.keyCode === 13) {
      e.preventDefault();
      e.stopPropagation();
      tratarEnter(e.shiftKey, e.shiftKey ? 'Shift+Enter' : 'Enter');
      return;
    }

    if (e.ctrlKey && e.key === 'Backspace') {
      registrar('usuario', 'Ctrl+Backspace', ctxLinha(mf));
      const feito = voltarParaDentro(mf);
      if (feito) {
        e.preventDefault();
        e.stopPropagation();
        fecharIntelliSense();
        registrar('sistema', feito, ctxLinha(mf));
        return;
      }
      registrar('sistema', 'nada para reabrir; comportamento padrão do MathLive', ctxLinha(mf));
    }

    if (e.ctrlKey && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      registrar('usuario', 'Ctrl+D (duplicar)', ctxLinha(mf));
      criarLinhaDOM(mf.value, $linha, true);
      persistir();
      registrar('sistema', 'duplicou a linha', ctxLinha($linha.next('.code-line').find('math-field')[0]));
    }

    if (e.key === 'Backspace' && mf.value === '') {
      const $prev = $linha.prev('.code-line');
      if ($prev.length) {
        e.preventDefault();
        registrar('usuario', 'Backspace (linha vazia)', ctxLinha(mf));
        const linhaRemovida = ctxLinha(mf).linha;
        const prevMf = $prev.find('math-field')[0];
        $linha.remove();
        atualizarNumeracao();
        atualizarEscopoSheet();
        persistir();
        prevMf.focus();
        prevMf.executeCommand('moveToMathfieldEnd');
        registrar('sistema', `removeu a linha ${linhaRemovida} e voltou para a anterior`, ctxLinha(prevMf));
      }
    }
  }, true);

  mf._rodarAnalise = rodarAnalise;
  mf.value = valor;
  rodarAnalise();
  atualizarNumeracao();
  // Foco imediato: com requestAnimationFrame, teclas digitadas logo após o Enter caíam na linha anterior
  if (focar) mf.focus();
}

function atualizarNumeracao() {
  $('#linhas .code-line').each(function(i) {
    $(this).find('.line-num').text(i + 1);
  });
}
