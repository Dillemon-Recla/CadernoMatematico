// --- MINI-LEXER + PARSER DE ESCOPO + LINTER ---
function tokenizarLatex(latex) {
  const regex = /(\\[a-zA-Z]+|\{|\}|\(|\)|\[|\]|=|\+|-|\*|\/|\^|_|\d+(?:\.\d+)?|[a-zA-Z])/g;
  const tokens = [];
  let match;
  while ((match = regex.exec(latex)) !== null) {
    const valor = match[0];
    let tipo = 'SYMBOL';
    if (valor === '\\placeholder') tipo = 'PLACEHOLDER';
    else if (valor.startsWith('\\')) tipo = 'COMMAND';
    else if (/^\d/.test(valor)) tipo = 'NUMBER';
    else if (/^[a-zA-Z]$/.test(valor)) tipo = 'IDENT';
    else if ('+-*/=^_'.includes(valor)) tipo = 'OPERATOR';
    else if ('({['.includes(valor)) tipo = 'OPEN_DELIM';
    else if (')}]'.includes(valor)) tipo = 'CLOSE_DELIM';
    tokens.push({ tipo, valor });
  }
  return tokens;
}

function analisarLinha(latex) {
  const tokens = tokenizarLatex(latex);
  const avisos = [];
  let definicaoFuncao = null;

  if (
    tokens.length >= 5 &&
    tokens[0].tipo === 'IDENT' &&
    tokens[1].valor === '(' &&
    tokens[2].tipo === 'IDENT' &&
    tokens[3].valor === ')' &&
    tokens[4].valor === '='
  ) {
    definicaoFuncao = { nome: tokens[0].valor, param: tokens[2].valor };
  }

  const pilha = [];
  const pares = { ')': '(', ']': '[', '}': '{' };
  for (const t of tokens) {
    if (t.tipo === 'OPEN_DELIM') pilha.push(t.valor);
    else if (t.tipo === 'CLOSE_DELIM') {
      if (pilha.pop() !== pares[t.valor]) {
        avisos.push(`Fechamento "${t.valor}" sem abertura`);
        break;
      }
    } else if (t.tipo === 'PLACEHOLDER') {
      avisos.push('Campo vazio');
    }
  }
  if (pilha.length > 0 && avisos.length === 0) {
    avisos.push(`Falta fechar "${pilha[pilha.length - 1]}"`);
  }

  return { definicaoFuncao, avisos };
}
