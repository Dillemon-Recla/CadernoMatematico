// --- MOTOR: controla o caderno carregado no iframe (index.html?teste) ---
// Só "aperta teclas" e lê o estado; quem decide o que é certo ou errado
// são os casos (casos.js).

const Motor = {
  w: null, // window do caderno

  carregar(iframe) {
    return new Promise((ok, falha) => {
      const inicio = Date.now();
      const esperar = () => {
        const w = iframe.contentWindow;
        const pronto = w && w.MathfieldElement && w.document.querySelector('#linhas math-field');
        if (pronto) { this.w = w; return ok(); }
        if (Date.now() - inicio > 15000) return falha(new Error('o caderno não carregou em 15 s'));
        setTimeout(esperar, 100);
      };
      esperar();
    });
  },

  // Variáveis globais com const/let do caderno não ficam em window: lê via eval
  global(nome) { return this.w.eval(nome); },

  linhas() { return [...this.w.document.querySelectorAll('#linhas math-field')]; },

  // Começa cada caso numa folha com uma única linha vazia
  linhaNova() {
    const w = this.w;
    w.fecharIntelliSense();
    if (w.$('#catalogo').is(':visible')) w.fecharCatalogo(false);
    w.$('#linhas').empty();
    w.criarLinhaDOM('', null, true);
    const mf = this.linhas()[0];
    mf.focus();
    return mf;
  },

  digitar(mf, texto) {
    for (const c of texto) mf.executeCommand(['typedText', c, { simulateKeystroke: true }]);
  },

  inserir(mf, latex) {
    mf.insert(latex, { selectionMode: 'placeholder' });
  },

  tecla(alvo, key, { ctrl = false, shift = false, alt = false } = {}) {
    const CODIGOS = { ' ': 'Space', '/': 'Slash', '\\': 'Backslash' };
    const ev = new this.w.KeyboardEvent('keydown', {
      key, code: CODIGOS[key] || key, ctrlKey: ctrl, shiftKey: shift, altKey: alt,
      bubbles: true, cancelable: true, composed: true,
    });
    alvo.dispatchEvent(ev);
  },

  // --- leitura do estado ---
  noCampoVazio(mf) {
    if (mf.selectionIsCollapsed) return false;
    return /^\\placeholder\{\}$/.test(mf.getValue(mf.selection, 'latex'));
  },

  // Quantas estruturas (fração, raiz, parêntese-estrutura...) envolvem o cursor
  profundidade(mf) {
    const at = this.w.atomoNoCursor(mf);
    let d = 0;
    for (let p = at && at.parent; p && p.type !== 'root'; p = p.parent) d++;
    return d;
  },

  // ")" fantasma do MathLive (parêntese ainda sem fechamento visível)
  fantasmas(mf) {
    return mf.shadowRoot ? mf.shadowRoot.querySelectorAll('.ML__smart-fence').length : 0;
  },

  // Parênteses digitados (átomos soltos, sem \left/\right) sem par
  parentesesSoltosAbertos(mf) {
    const v = mf.value.replace(/\\left\(|\\right\)|\\left\.|\\right\./g, '');
    let saldo = 0;
    for (const c of v) { if (c === '(') saldo++; else if (c === ')') saldo--; }
    return saldo;
  },

  errosDoCaderno() {
    return this.global('logs').filter(e => e.origem === 'erro');
  },

  pausa(ms = 0) { return new Promise(r => setTimeout(r, ms)); },
};
