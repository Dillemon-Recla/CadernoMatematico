// --- PERSISTÊNCIA (localStorage) ---
// No GitHub Pages, cookies com path=/ em usuario.github.io seriam compartilhados com
// todos os seus outros repositórios e enviados em toda requisição; acima de ~8 KB o
// servidor recusa a página. localStorage fica só no navegador e aguenta ~5 MB.
// Com ?teste na URL (usado pela varredura em testes/) tudo fica em chaves
// separadas, para os testes nunca tocarem nas folhas de verdade.
const MODO_TESTE = new URLSearchParams(location.search).has('teste');
const STORAGE_KEY = 'caderno_matematico_v1' + (MODO_TESTE ? '_teste' : '');

// Chaves da versão antiga baseada em cookies (para migrar dados já salvos)
const COOKIE_PREFIX = 'math_ide_data_';
const COOKIE_INDEX = 'math_ide_index';

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

function deleteCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

function limparCookiesAntigos() {
  const total = parseInt(getCookie(COOKIE_INDEX) || '0', 10);
  for (let i = 0; i < total; i++) deleteCookie(COOKIE_PREFIX + i);
  deleteCookie(COOKIE_INDEX);
}

function carregarCookiesAntigos() {
  const total = parseInt(getCookie(COOKIE_INDEX) || '0', 10);
  if (!total) return null;
  let json = '';
  for (let i = 0; i < total; i++) {
    const part = getCookie(COOKIE_PREFIX + i);
    if (part === null) return null;
    json += part;
  }
  try { return JSON.parse(json); } catch { return null; }
}


// --- PERMISSÃO PARA GUARDAR DADOS ---
// Nada é gravado no navegador antes de a pessoa aceitar. "Aceitar" fica guardado
// no localStorage; "Não salvar" fica só no sessionStorage (pergunta de novo na
// próxima visita) — guardar a recusa para sempre já seria guardar dado sem permissão.
const CONSENT_KEY = 'caderno_matematico_consentimento';

function estadoConsentimento() {
  if (MODO_TESTE) return 'sim';
  try {
    if (localStorage.getItem(CONSENT_KEY) === 'sim') return 'sim';
    if (sessionStorage.getItem(CONSENT_KEY) === 'nao') return 'nao';
  } catch { /* armazenamento bloqueado */ }
  return null; // ainda não respondeu
}

function podeSalvar() { return estadoConsentimento() === 'sim'; }

function darConsentimento() {
  try {
    sessionStorage.removeItem(CONSENT_KEY);
    localStorage.setItem(CONSENT_KEY, 'sim');
  } catch { /* bloqueado */ }
}

// Recusar também apaga o que já estava salvo (o que está na tela continua até fechar a aba)
function recusarConsentimento() {
  try {
    localStorage.removeItem(CONSENT_KEY);
    localStorage.removeItem(STORAGE_KEY);
    if (typeof LOG_KEY !== 'undefined') localStorage.removeItem(LOG_KEY);
    limparCookiesAntigos();
    sessionStorage.setItem(CONSENT_KEY, 'nao');
  } catch { /* bloqueado */ }
}

function salvarEstado(estado) {
  if (!podeSalvar()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
  } catch (err) {
    console.error('Não foi possível salvar no localStorage:', err);
    registrar('erro', 'falha ao salvar as folhas', { msg: String(err && err.message || err) });
  }
}

function carregarEstado() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* dados corrompidos: ignora */ }

  // Migração única: dados que estavam em cookies passam para o localStorage
  if (MODO_TESTE) return null;
  const antigo = carregarCookiesAntigos();
  if (antigo) {
    salvarEstado(antigo);
    limparCookiesAntigos();
  }
  return antigo;
}

function limparTodosDados() {
  localStorage.removeItem(STORAGE_KEY);
  limparCookiesAntigos();
}

function escaparHtml(s) {
  return String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
