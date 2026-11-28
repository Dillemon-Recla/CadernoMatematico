// --- AVISO DE PERMISSÃO (cookies / dados no navegador) ---
// Aparece embaixo, sem tapar a folha e sem tirar o foco da linha.
function mostrarAvisoPrivacidade() {
  let jaSalvo = false;
  try { jaSalvo = !!localStorage.getItem(STORAGE_KEY); } catch { /* bloqueado */ }
  $('#privacidade-extra').text(
    estadoConsentimento() === 'sim'
      ? 'Você já deu permissão. Se tirar, o que está salvo neste navegador é apagado (a folha aberta continua na tela até fechar a aba).'
      : jaSalvo
        ? 'Já existem folhas salvas aqui. “Não salvar” apaga essas folhas deste navegador — baixe em JSON antes, se quiser guardar.'
        : 'Sem permissão você usa normalmente, mas tudo some ao fechar a aba (dá para baixar em JSON ou PDF antes).'
  );
  $('#privacidade').fadeIn(150);
}

function atualizarIndicadorSalvamento() {
  $('#btn-nao-salvo').toggle(estadoConsentimento() !== 'sim');
}

function configurarPrivacidade() {
  // Nenhum botão do aviso rouba o foco da linha em edição
  $('#privacidade button, #btn-nao-salvo').on('mousedown pointerdown', e => e.preventDefault());

  $('#btn-aceitar-dados').on('click', () => {
    darConsentimento();
    persistir();          // grava agora o que já foi feito
    salvarLogs();
    $('#privacidade').fadeOut(150);
    atualizarIndicadorSalvamento();
    registrar('usuario', 'permitiu salvar dados no navegador');
    avisar('Pronto: suas folhas ficam salvas neste navegador.');
  });

  $('#btn-recusar-dados').on('click', () => {
    recusarConsentimento();
    $('#privacidade').fadeOut(150);
    atualizarIndicadorSalvamento();
    registrar('usuario', 'não permitiu salvar dados');
    avisar('Nada será salvo. Ao fechar a aba as folhas somem.');
  });

  $('#btn-privacidade, #btn-nao-salvo').on('click', mostrarAvisoPrivacidade);

  atualizarIndicadorSalvamento();
  if (estadoConsentimento() === null) mostrarAvisoPrivacidade();
}
