// --- BAIXAR (PDF / JSON) E IMPORTAR JSON ---
// Tudo acontece no navegador: o JSON é montado aqui e baixado direto; o PDF usa a
// impressão do navegador ("Salvar como PDF"), que mantém as fórmulas nítidas.
const FORMATO_EXPORT = 'caderno-matematico';

function nomeDeArquivo(nome) {
  const base = normalizar(nome || 'caderno').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return base || 'caderno';
}

function avisar(msg, erro = false) {
  const $t = $('#aviso-toast').text(msg).toggleClass('erro', erro).stop(true, true).fadeIn(120);
  clearTimeout(avisar._timer);
  avisar._timer = setTimeout(() => $t.fadeOut(200), 3500);
}

function baixarArquivo(conteudo, nome, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// grupos: os grupos que vão junto (por padrão, os das folhas exportadas)
function baixarJSON(folhas, nome, grupos = null) {
  persistir(); // garante que a folha aberta vai com o que está na tela
  const usados = new Set(folhas.map(f => f.grupoId).filter(Boolean));
  const gs = (grupos || appState.grupos).filter(g => usados.has(g.id));
  const dados = {
    formato: FORMATO_EXPORT,
    versao: 1,
    exportadoEm: new Date().toISOString(),
    grupos: gs.map(g => ({ id: g.id, nome: g.nome })),
    folhas: folhas.map(f => ({
      titulo: f.titulo,
      grupoId: usados.has(f.grupoId) && gs.some(g => g.id === f.grupoId) ? f.grupoId : null,
      linhas: f.linhas.slice()
    }))
  };
  baixarArquivo(JSON.stringify(dados, null, 2), nomeDeArquivo(nome) + '.json', 'application/json');
  registrar('sistema', 'baixou JSON', { nome, folhas: folhas.length });
}

// Junta as folhas do arquivo às que já existem (não apaga nada).
// Grupos com o mesmo nome de um grupo existente são reaproveitados.
function importarJSON(texto) {
  let dados;
  try { dados = JSON.parse(texto); } catch { throw new Error('o arquivo não é um JSON válido'); }
  if (!dados || !Array.isArray(dados.folhas)) throw new Error('o arquivo não tem folhas do Caderno Matemático');

  const mapaGrupo = new Map();
  (Array.isArray(dados.grupos) ? dados.grupos : []).forEach(g => {
    if (!g || typeof g.nome !== 'string') return;
    let existente = appState.grupos.find(x => x.nome === g.nome);
    if (!existente) { existente = criarObjetoGrupo(g.nome.slice(0, 60)); appState.grupos.push(existente); }
    existente.aberto = true;
    mapaGrupo.set(g.id, existente.id);
  });

  const novas = [];
  dados.folhas.forEach(f => {
    if (!f || !Array.isArray(f.linhas)) return;
    const nova = criarObjetoFolha(
      typeof f.titulo === 'string' && f.titulo.trim() ? f.titulo.slice(0, 120) : null,
      mapaGrupo.get(f.grupoId) || null
    );
    const linhas = f.linhas.filter(l => typeof l === 'string');
    nova.linhas = linhas.length ? linhas : [''];
    appState.folhas.push(nova);
    novas.push(nova);
  });
  if (!novas.length) throw new Error('nenhuma folha válida no arquivo');
  persistir();
  selecionarFolha(novas[0].id);
  return novas.length;
}

// Monta as folhas numa área só para impressão e abre "Imprimir / Salvar como PDF"
async function baixarPDF(folhas, titulo) {
  persistir();
  const $imp = $('#impressao').empty();
  folhas.forEach(f => {
    const grupo = appState.grupos.find(g => g.id === f.grupoId);
    const $sec = $('<section class="imp-folha"></section>');
    $sec.append($('<h1></h1>').text(f.titulo));
    if (grupo) $sec.append($('<div class="imp-grupo"></div>').text(grupo.nome));
    const $ol = $('<ol class="imp-linhas"></ol>');
    f.linhas.filter(l => l.trim()).forEach(l => {
      const mf = document.createElement('math-field');
      mf.setAttribute('read-only', '');
      mf.setAttribute('math-virtual-keyboard-policy', 'manual');
      mf.value = l;
      $ol.append($('<li></li>').append(mf));
    });
    if (!$ol.children().length) $ol.append('<li class="imp-vazia">(folha vazia)</li>');
    $sec.append($ol);
    $imp.append($sec);
  });

  // Espera as fórmulas e as fontes ficarem prontas antes de imprimir
  try { await customElements.whenDefined('math-field'); } catch { /* segue */ }
  try { await document.fonts.ready; } catch { /* segue */ }
  await new Promise(r => setTimeout(r, 250));

  const tituloAntes = document.title;
  document.title = titulo || 'Caderno Matemático'; // vira o nome sugerido do PDF
  $('body').addClass('imprimindo');
  const limpar = () => {
    document.title = tituloAntes;
    $('body').removeClass('imprimindo');
    $imp.empty();
    window.removeEventListener('afterprint', limpar);
  };
  window.addEventListener('afterprint', limpar);
  registrar('sistema', 'abriu impressão para PDF', { nome: titulo, folhas: folhas.length });
  avisar('Na janela de impressão, escolha “Salvar como PDF”.');
  window.print();
}

function configurarExportacao() {
  $('#btn-baixar-tudo').on('click', (e) => {
    e.stopPropagation();
    abrirMenuAcoes(e.currentTarget, [
      { label: 'Tudo em PDF', acao: () => baixarPDF(appState.folhas, 'Caderno Matemático') },
      { label: 'Tudo em JSON (backup)', acao: () => baixarJSON(appState.folhas, 'caderno-matematico', appState.grupos) }
    ]);
  });

  $('#btn-importar').on('click', () => $('#input-importar').val('').trigger('click'));
  $('#input-importar').on('change', function() {
    const arquivo = this.files && this.files[0];
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = () => {
      try {
        const n = importarJSON(String(leitor.result));
        registrar('usuario', 'importou JSON', { arquivo: arquivo.name, folhas: n });
        avisar(`${n} folha${n > 1 ? 's' : ''} importada${n > 1 ? 's' : ''}.`);
      } catch (err) {
        registrar('erro', 'falha ao importar JSON', { arquivo: arquivo.name, msg: err.message });
        avisar(`Não deu para importar: ${err.message}.`, true);
      }
    };
    leitor.readAsText(arquivo);
  });

  // Fecha o menu ⋮ ao clicar fora ou com Esc
  $(document).on('click', (e) => { if (!$(e.target).closest('#menu-acoes').length) fecharMenuAcoes(); });
  $(document).on('keydown', (e) => { if (e.key === 'Escape') fecharMenuAcoes(); });
}
