// --- LOG: o que o usuário fez e o que o sistema fez em resposta ---
// Fica só neste navegador (chave própria, separada das folhas). Guarda os
// últimos LOG_MAX registros; o painel "Logs" permite ver, baixar e limpar.
const LOG_KEY = 'caderno_matematico_log_v1' + (MODO_TESTE ? '_teste' : '');
const LOG_MAX = 1000;
let logs = [];
try { logs = JSON.parse(localStorage.getItem(LOG_KEY)) || []; } catch { logs = []; }
if (!Array.isArray(logs)) logs = [];
let logSalvarTimer = null;

function salvarLogs() {
  clearTimeout(logSalvarTimer);
  logSalvarTimer = null;
  if (!podeSalvar()) return; // sem permissão o log fica só na memória
  try { localStorage.setItem(LOG_KEY, JSON.stringify(logs)); }
  catch { /* cheio ou bloqueado: o log nunca pode travar o editor */ }
}

// origem: 'usuario' | 'sistema' | 'erro'
function registrar(origem, acao, detalhes = {}) {
  try {
    const entrada = { t: new Date().toISOString(), origem, acao, ...detalhes };
    logs.push(entrada);
    if (logs.length > LOG_MAX) logs.splice(0, logs.length - LOG_MAX);
    if (!logSalvarTimer) logSalvarTimer = setTimeout(salvarLogs, 400);
    if (typeof adicionarNoPainelLog === 'function') adicionarNoPainelLog(entrada);
  } catch { /* idem */ }
}

// Situação de uma linha: número, posição do cursor e conteúdo
function ctxLinha(mf) {
  if (!mf) return {};
  const linhas = $('#linhas math-field').toArray();
  return { linha: linhas.indexOf(mf) + 1, pos: mf.position, valor: mf.value };
}

window.addEventListener('error', (e) => {
  registrar('erro', 'erro de JavaScript', { msg: e.message, onde: `${e.filename}:${e.lineno}:${e.colno}` });
});
window.addEventListener('unhandledrejection', (e) => {
  registrar('erro', 'promise rejeitada', { msg: String(e.reason && e.reason.message || e.reason) });
});
window.addEventListener('beforeunload', salvarLogs);
