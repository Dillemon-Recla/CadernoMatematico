// --- EXECUTAR: roda os casos e mostra a tabela de resultados ---

async function rodarTudo() {
  const $status = document.getElementById('status');
  const $tabela = document.getElementById('resultados');
  const soFalhas = document.getElementById('so-falhas');
  $tabela.innerHTML = '';
  $status.textContent = 'Carregando o caderno…';

  const iframe = document.getElementById('caderno');
  iframe.src = '../index.html?teste&t=' + Date.now();
  await Motor.carregar(iframe);
  // começa com log zerado para só ver erros desta rodada
  Motor.w.eval('logs.length = 0');

  const casos = gerarCasos();
  const resultados = [];
  let grupoAtual = null;

  for (let i = 0; i < casos.length; i++) {
    const c = casos[i];
    $status.textContent = `Rodando ${i + 1} de ${casos.length}…`;
    const errosAntes = Motor.errosDoCaderno().length;
    let ok = true, detalhe = '';
    try {
      detalhe = (await c.rodar()) || '';
      const erros = Motor.errosDoCaderno().slice(errosAntes);
      if (erros.length) { ok = false; detalhe = 'erro de JavaScript: ' + erros.map(e => e.msg).join('; '); }
    } catch (e) {
      ok = false;
      detalhe = e instanceof FalhaTeste ? e.message : `exceção: ${e && e.stack || e}`;
    }
    resultados.push({ grupo: c.grupo, nome: c.nome, ok, detalhe });

    if (c.grupo !== grupoAtual) {
      grupoAtual = c.grupo;
      const tr = $tabela.insertRow();
      tr.className = 'grupo';
      tr.dataset.grupo = c.grupo;
      tr.innerHTML = `<td colspan="3"></td>`;
      tr.cells[0].textContent = c.grupo;
    }
    const tr = $tabela.insertRow();
    tr.className = ok ? 'ok' : 'falha';
    tr.innerHTML = '<td class="res"></td><td class="nome"></td><td class="det"></td>';
    tr.cells[0].textContent = ok ? '✔' : '✘';
    tr.cells[1].textContent = c.nome;
    tr.cells[2].textContent = detalhe;
    if (i % 20 === 0) await Motor.pausa(0); // deixa a tela atualizar
  }

  const falhas = resultados.filter(r => !r.ok);
  $status.textContent = falhas.length
    ? `${falhas.length} falha(s) em ${resultados.length} casos.`
    : `Tudo certo: ${resultados.length} casos passaram.`;
  $status.className = falhas.length ? 'com-falha' : 'sem-falha';
  aplicarFiltro(soFalhas.checked);
  window.resultadosTestes = resultados;
  return resultados;
}

function aplicarFiltro(soFalhas) {
  document.body.classList.toggle('so-falhas', soFalhas);
}

document.getElementById('rodar').addEventListener('click', rodarTudo);
document.getElementById('so-falhas').addEventListener('change', (e) => aplicarFiltro(e.target.checked));
window.addEventListener('load', rodarTudo);
