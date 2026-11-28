// Átomo à esquerda do cursor (API interna do MathLive 0.111; null se mudar).
// Parênteses digitados são átomos soltos, não estruturas, então é preciso
// olhar os vizinhos no mesmo ramo (numerador, raiz, linha...).
function atomoNoCursor(mf) {
  const model = mf._mathfield && mf._mathfield.model;
  if (!model || typeof model.at !== 'function') return null;
  try { return model.at(mf.position); } catch (_) { return null; }
}

// Há um "(" sem par à esquerda do cursor, no ramo atual?
function dentroDeParentese(mf) {
  let saldo = 0;
  for (let a = atomoNoCursor(mf); a && a.type !== 'first'; a = a.leftSibling) {
    if (a.command === ')') saldo++;
    else if (a.command === '(') {
      if (saldo === 0) return true;
      saldo--;
    }
  }
  return false;
}

const FECHA_DELIM = {
  '(': ')', '[': ']', '\\{': '\\}', '\\lbrace': '\\rbrace', '\\lbrack': '\\rbrack',
  '|': '|', '\\vert': '\\vert', '\\|': '\\|', '\\Vert': '\\Vert',
  '\\langle': '\\rangle', '\\lfloor': '\\rfloor', '\\lceil': '\\rceil',
};

// Se o cursor está na base de uma potência (grupo \left. ... \right. seguido de
// expoente), retorna uma função que leva o cursor ao expoente; senão, null.
function baseDePotencia(mf, at) {
  const lr = at && at.parent;
  if (!lr || lr.type !== 'leftright' || lr.rightDelim !== '.') return null;
  const sup = lr.rightSibling;
  const expoente = sup && sup.type === 'subsup' && sup.superscript;
  const model = mf._mathfield.model;
  if (!expoente || !expoente.length || typeof model.offsetOf !== 'function') return null;
  return () => {
    const vazio = expoente.find(a => a.type === 'placeholder');
    if (vazio) {
      const fim = model.offsetOf(vazio);
      mf.selection = { ranges: [[fim - 1, fim]] };
    } else {
      mf.position = model.offsetOf(expoente[expoente.length - 1]);
    }
  };
}

// Se o Enter foi "consumido" (parêntese ou template), retorna a descrição
// do que foi feito (vai para o log); senão, null.
function confirmarCampo(mf) {
  const antes = mf.position;
  // 1) Parêntese aberto no nível atual: fecha (ou pula o ")" que já existe)
  //    e o cursor sai só deste nível.
  if (dentroDeParentese(mf)) {
    const prox = atomoNoCursor(mf).rightSibling;
    if (prox && prox.command === ')') {
      mf.executeCommand('moveToNextChar');
      return 'pulou o ")" existente e saiu do parêntese';
    }
    mf.insert(')');
    mf._rodarAnalise && mf._rodarAnalise();
    persistir();
    return 'inseriu ")" e saiu do parêntese';
  }
  // 2) Parêntese-estrutura (\left( \right), o que o smartFence cria ao digitar "("):
  //    é o nível mais interno, então sai dele antes de pular para outro campo.
  //    Enquanto não é fechado, o MathLive deixa o ")" como fantasma
  //    (rightDelim '?', quase invisível). Ao confirmar, o ")" vira real, senão
  //    parece que o cursor não saiu e o Enter seguinte "quebra a linha do nada".
  const at = atomoNoCursor(mf);
  // 2a) Base de potência (item "pot": \left.base\right.^{expoente}): o Enter vai
  //     direto para o expoente. Base com mais de um termo ganha parênteses,
  //     senão "x+1" com expoente 2 pareceria "1 ao quadrado".
  const irExpoente = baseDePotencia(mf, at);
  if (irExpoente) {
    const lr = at.parent;
    const termos = lr.body.filter(a => a.type !== 'first').length;
    let fez = 'saiu da base e foi para o expoente';
    if (FECHA_DELIM[lr.leftDelim]) {           // digitou "(" logo no começo da base
      lr.rightDelim = FECHA_DELIM[lr.leftDelim];
      fez = `fechou "${lr.rightDelim}" na base e foi para o expoente`;
    } else if (termos > 1) {
      lr.leftDelim = '(';
      lr.rightDelim = ')';
      fez = 'pôs a base entre parênteses e foi para o expoente';
    }
    mf._mathfield.requestUpdate && mf._mathfield.requestUpdate();
    irExpoente();
    persistir();
    return fez;
  }
  if (at && at.parent && at.parent.type === 'leftright') {
    const lr = at.parent;
    const fechouFantasma = lr.rightDelim === '?' && FECHA_DELIM[lr.leftDelim];
    if (fechouFantasma) {
      lr.rightDelim = FECHA_DELIM[lr.leftDelim];
      mf._mathfield.requestUpdate && mf._mathfield.requestUpdate();
    }
    mf.executeCommand('moveAfterParent');
    if (mf.position !== antes) {
      persistir();
      return fechouFantasma ? `fechou "${lr.rightDelim}" e saiu do parêntese` : 'saiu do parêntese (estrutura)';
    }
  }
  if (mf.value.includes('\\placeholder')) {
    mf.executeCommand('moveToNextPlaceholder');
    if (mf.position !== antes) return 'foi para o próximo campo vazio';
  }
  const pai = at && at.parent && at.parent.command;
  mf.executeCommand('moveAfterParent'); // não se move quando já está no nível da linha
  return mf.position !== antes ? `saiu da estrutura ${pai || ''}`.trim() : null;
}

// Ctrl+Backspace: o inverso de confirmar. Volta para dentro do parêntese
// ou da estrutura (fração, raiz...) logo à esquerda do cursor.
// Retorna a descrição do que fez, ou null.
function voltarParaDentro(mf) {
  const at = atomoNoCursor(mf);
  if (at && at.command === ')') {
    mf.executeCommand('moveToPreviousChar');
    return 'voltou para dentro do parêntese';
  }
  const pos = mf.position;
  if (pos === 0) return null;
  mf.executeCommand('moveToPreviousChar');
  const dentro = mf.position;
  mf.executeCommand('moveAfterParent');
  if (mf.position === pos && dentro !== pos) { // entrou numa estrutura
    mf.position = dentro;
    const novo = atomoNoCursor(mf);
    const pai = novo && novo.parent && novo.parent.command;
    return `voltou para dentro da estrutura ${pai || ''}`.trim();
  }
  mf.position = pos;
  return null;
}
