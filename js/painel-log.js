// --- PAINEL DE LOG ---
const NOMES_ORIGEM = { usuario: 'USUÁRIO', sistema: 'SISTEMA', erro: 'ERRO' };

function horaLog(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const p = (n, k = 2) => String(n).padStart(k, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

function cortar(v, max = 120) {
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return s.length > max ? s.slice(0, max) + '…' : s;
}

function painelLogAberto() { return $('#painel-log').hasClass('aberto'); }

function origemVisivel(origem) {
  const cb = $(`#painel-log .log-filtros input[data-origem="${origem}"]`);
  return cb.length === 0 || cb.prop('checked');
}

function elementoLog(e) {
  const origem = NOMES_ORIGEM[e.origem] ? e.origem : 'sistema';
  const item = $('<div class="log-item">').addClass('log-' + origem);
  const l1 = $('<div class="log-linha1">');
  l1.append($('<span class="log-hora">').text(horaLog(e.t)));
  l1.append($('<span class="log-tag">').text(NOMES_ORIGEM[origem]));
  l1.append($('<span class="log-acao">').text(e.acao || ''));
  item.append(l1);
  const det = Object.keys(e).filter(k => !['t', 'origem', 'acao'].includes(k));
  if (det.length) {
    const d = $('<div class="log-det">');
    det.forEach((k, i) => {
      if (i) d.append(document.createTextNode('  '));
      d.append($('<span class="log-k">').text(k + '='));
      d.append(document.createTextNode(cortar(e[k])));
    });
    item.append(d);
  }
  return item;
}

function atualizarTotalLog() {
  $('#log-total').text(`(${logs.length} registro${logs.length === 1 ? '' : 's'})`);
}

function renderizarPainelLog() {
  const lista = $('#log-lista').empty();
  const visiveis = logs.filter(e => origemVisivel(e.origem));
  if (!visiveis.length) {
    lista.append($('<div class="log-vazio">').text('Nenhum registro ainda.'));
  } else {
    const frag = document.createDocumentFragment();
    for (let i = visiveis.length - 1; i >= 0; i--) frag.appendChild(elementoLog(visiveis[i])[0]);
    lista[0].appendChild(frag);
  }
  atualizarTotalLog();
}

// Chamado por registrar(): mais recente no topo, só se o painel estiver aberto
function adicionarNoPainelLog(entrada) {
  if (!painelLogAberto()) return;
  atualizarTotalLog();
  if (!origemVisivel(entrada.origem)) return;
  const lista = $('#log-lista');
  lista.find('.log-vazio').remove();
  lista.prepend(elementoLog(entrada));
  const excesso = lista.children().length - LOG_MAX;
  if (excesso > 0) lista.children().slice(-excesso).remove();
}

function textoDosLogs() {
  return logs.map(e => {
    const det = Object.keys(e).filter(k => !['t', 'origem', 'acao'].includes(k))
      .map(k => `${k}=${typeof e[k] === 'string' ? e[k] : JSON.stringify(e[k])}`).join('  ');
    return `${e.t}  [${NOMES_ORIGEM[e.origem] || e.origem}]  ${e.acao}${det ? '  ' + det : ''}`;
  }).join('\n');
}

function configurarPainelLog() {
  const painel = $('#painel-log');

  // Clicar nos botões do painel não tira o foco da linha que está sendo editada
  // (a lista continua selecionável para copiar trechos).
  painel.on('mousedown', (e) => {
    if (!$(e.target).closest('#log-lista').length) e.preventDefault();
  });

  $('#btn-log').on('mousedown', e => e.preventDefault()).on('click', () => {
    const abrir = !painelLogAberto();
    painel.toggleClass('aberto', abrir);
    $('#btn-log').toggleClass('ativo', abrir);
    if (abrir) renderizarPainelLog();
  });

  $('#log-fechar').on('click', () => {
    painel.removeClass('aberto');
    $('#btn-log').removeClass('ativo');
  });

  painel.find('.log-filtros input').on('change', renderizarPainelLog);

  $('#log-baixar').on('click', () => {
    salvarLogs();
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const agora = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.href = url;
    a.download = `caderno-log-${agora}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $('#log-copiar').on('click', async () => {
    const btn = $('#log-copiar');
    try {
      await navigator.clipboard.writeText(textoDosLogs());
      btn.text('Copiado!');
    } catch {
      btn.text('Falhou');
    }
    setTimeout(() => btn.text('Copiar'), 1200);
  });

  $('#log-limpar').on('click', () => {
    if (!confirm('Apagar todos os registros de log? As folhas não são afetadas.')) return;
    logs = [];
    salvarLogs();
    renderizarPainelLog();
  });
}
