# Caderno Matemático — IDE Fluida

Caderno de rascunho matemático 100% no navegador: cada linha é um campo [MathLive](https://mathlive.io), com autocomplete, linter de delimitadores e várias folhas salvas localmente.

## Atalhos

| Tecla | Ação |
|---|---|
| `Enter` | Confirma o nível atual: dentro de `(` fecha o parêntese e sai só dele; dentro de um template (fração, raiz, matriz…) vai para o próximo campo vazio ou sai do template; fora de tudo, cria nova linha |
| `Ctrl+Backspace` | Volta para dentro do parêntese ou da estrutura logo à esquerda do cursor (o inverso do `Enter`) |
| `Shift+Enter` | Nova linha direto, de qualquer lugar |
| `Ctrl+D` | Duplica a linha atual |
| `Backspace` (linha vazia) | Remove a linha e volta para a anterior |
| `/` | Divisão (`÷`) |
| `Alt+/` | Fração (também `frac` + `Tab` ou `\frac` no catálogo) |
| `Tab` | Aceita a sugestão |
| `\` ou `Ctrl+Espaço` | Abre o catálogo com barra de busca (`↑`/`↓` navega, `Enter`/`Tab` insere, `Esc` fecha) |

Gatilhos de snippet (digitados direto na linha): `sis`, `mat`, `bmat`, `pot`, `rai`, `nrai`, `lim`, `int`, `sum`, `der`, `par`, `vet`, `norm`, `sen`, além das funções definidas na folha (ex.: `f(x) = ...`).

O catálogo também tem letras gregas, relações, conjuntos, setas e funções, e busca pelo nome em português (ex.: `\pertence`, `\infinito`, `\uniao`). Se a busca não encontra nada, `Enter` insere o comando LaTeX digitado (ex.: `\aleph`).

**Potência** (`pot`, ou `\expoente` / `\potencia` no catálogo): o cursor começa na **base**; `Enter` leva ao **expoente**. Se a base tem mais de um termo (ex.: `x+1`), ela ganha parênteses sozinha: `(x+1)ⁿ`.

## No celular

- O `↵` do teclado virtual funciona igual ao `Enter` do PC: confirma o campo atual e só cria linha nova quando não há mais nível para sair.
- O botão **`\ Catálogo`** na barra de cima abre o catálogo na linha em que você estava (no celular a tecla `\` não fica à mão).
- A barra lateral vira uma gaveta: abre no `☰` e fecha ao tocar fora ou escolher uma folha.

## Folhas e grupos

- Na primeira visita o caderno abre com uma folha **Exemplo**; **+ Nova Folha** sempre vem em branco.
- **+ Grupo** cria um grupo (o nome já abre para editar). Para pôr folhas nele: arraste a folha para o grupo (no computador) ou use **⋮ → Mover para…** (no celular). Clicar no nome do grupo abre/fecha.
- **⋮ da folha**: baixar em PDF ou JSON, mover para um grupo, criar grupo com ela, excluir.
- **⋮ do grupo**: nova folha no grupo, renomear, baixar o grupo em PDF ou JSON, desfazer o grupo (as folhas ficam).
- **⤓ Baixar tudo**: todas as folhas em PDF ou em JSON (backup). **⤒ Importar** abre um JSON baixado antes e *junta* as folhas às atuais (não apaga nada; grupos com o mesmo nome são reaproveitados).
- O PDF usa a impressão do navegador: na janela que abre, escolha **Salvar como PDF**. Cada folha começa numa página nova.

## Dados e permissão

Antes de guardar qualquer coisa, o caderno pergunta (aviso embaixo da tela, que não tira o foco da linha):

- **Permitir e salvar**: folhas, grupos e logs ficam no `localStorage` deste navegador (nada vai para servidor). Cada navegador/dispositivo tem seus próprios dados, e limpar os dados do site apaga as folhas.
- **Não salvar**: dá para usar normalmente, mas tudo some ao fechar a aba; aparece o aviso **⚠ não salvo** no topo. Se já havia folhas salvas, elas são apagadas deste navegador. A recusa só vale para esta aba, então a pergunta volta na próxima visita.
- **Privacidade e dados salvos** (rodapé da barra lateral) ou o **⚠ não salvo** reabrem o aviso para mudar de ideia.

O site não usa cookies de rastreamento nem anúncios. jQuery e MathLive vêm de CDNs públicas (code.jquery.com e unpkg.com).

## Logs

O botão **Logs** (canto superior direito) abre um painel com o histórico do que você fez (`USUÁRIO`: Enter, Ctrl+Backspace, catálogo, edições, folhas…) e do que o sistema fez em resposta (`SISTEMA`: fechou o parêntese, foi para o próximo campo, inseriu do catálogo…), além de erros de JavaScript (`ERRO`). Cada registro traz a hora, a linha, a posição do cursor e o conteúdo da linha.

- **Baixar** salva tudo num arquivo `.json`, útil para mandar quando algo der errado.
- **Copiar** copia como texto; **Limpar** apaga só o log (as folhas não são afetadas).
- Ficam guardados os últimos 1000 registros, no `localStorage` deste navegador (chave `caderno_matematico_log_v1`), e nada vai para servidor. Sem permissão para salvar, o log fica só na memória da aba.

## Estrutura dos arquivos

```
index.html          só o HTML; carrega o CSS e os scripts na ordem abaixo
css/estilo.css      todo o visual
js/armazenamento.js salvar/carregar no localStorage, permissão de dados (e migrar dos cookies antigos)
js/log.js           registrar() e captura de erros
js/painel-log.js    painel de Logs (filtros, baixar, copiar, limpar)
js/estado.js        estado das folhas/grupos, folha de exemplo e persistir()
js/linter.js        aviso de LaTeX mal formado na linha
js/snippets.js      lista de snippets (gatilhos) e símbolos do catálogo
js/intellisense.js  sugestões enquanto digita + Tab
js/catalogo.js      catálogo aberto com \
js/navegacao.js     Enter confirma campo/parêntese, Ctrl+Backspace volta para dentro
js/linhas.js        cria cada linha e trata as teclas
js/folhas.js        barra lateral, grupos, menu ⋮ e troca de folhas
js/exportar.js      baixar PDF/JSON e importar JSON
js/privacidade.js   aviso de permissão para guardar dados
js/main.js          inicialização
testes/             varredura automática (ver abaixo)
```

Os scripts são `<script>` comuns (sem módulos nem build), então o site continua funcionando direto no GitHub Pages ou abrindo o `index.html`.

## Varredura automática (testes)

Abra `testes/index.html` por um servidor local (ex.: `python -m http.server` na pasta e acesse `http://localhost:8000/testes/`). Ela carrega o caderno em **modo teste** (`index.html?teste`, que usa chaves separadas no `localStorage` e não toca nas suas folhas) e verifica, para cada item do catálogo e snippet, em vários contextos (linha vazia, dentro de parêntese, fração, expoente, raiz) e combinações:

- o Enter confirma um nível por vez e só quebra a linha quando não sobra nenhum;
- o Enter nunca apaga nem troca o que foi digitado, e não deixa campo vazio, `)` invisível ou `(` sem par;
- Ctrl+Backspace só move o cursor para dentro e depois os Enters saem de novo;
- gatilho + Tab e o catálogo pela tecla `\` inserem o mesmo que o item direto;
- nenhum erro de JavaScript.

Para acrescentar um caso, edite `testes/casos.js`.

## Publicar no GitHub Pages

O deploy é feito pelo GitHub Actions ([.github/workflows/pages.yml](.github/workflows/pages.yml)):

- **`dev`**: branch de trabalho; push nele não publica nada.
- **`main`**: o que está no ar. Cada push no `main` publica o site sozinho.

Configuração (uma vez só): no repositório, **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Para publicar o que está no `dev`:

```powershell
git checkout main
git merge dev
git push
git checkout dev
```

O andamento aparece na aba **Actions**, e o site fica em `https://dillemon-recla.github.io/CadernoMatematico/` (a varredura em `.../CadernoMatematico/testes/`). Também dá para publicar na mão em **Actions → Publicar no GitHub Pages → Run workflow**.
