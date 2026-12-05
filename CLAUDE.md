# CLAUDE.md — Lista de Compras (PWA para iPhone)

Instruções para o Claude Code. Leia tudo antes de começar e siga as etapas em ordem.

## Contexto

- **Dono:** Yuri. Fala português e não é desenvolvedor de software no dia a dia, então explique cada passo em linguagem simples e em português.
- **Computador:** Windows 10/11. Use **PowerShell**.
- **Projeto:** app web instalável (PWA) de lista de compras para iPhone. Ele já está pronto e testado. O que falta é **publicar**.
- **Regra principal:** custo zero. Não use nenhum serviço pago e não ative teste grátis que vire cobrança.
- **Não altere o funcionamento do app** sem o Yuri pedir. A tarefa é conectar o GitHub e publicar.

### Arquivos desta pasta

| Arquivo | Função |
|---|---|
| `index.html`, `app.js` | O app (HTML/CSS/JS puros, sem build e sem dependências npm) |
| `zxing.min.js` | Biblioteca de leitura de código de barras (@zxing/library 0.21.3, UMD). Não editar |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA: ícone, tela cheia e cache offline |
| `LEIA-ME.md` | Guia para o usuário. Mantenha-o coerente se mudar algo |

### Como o app funciona (para não quebrar)

- Os dados ficam no `localStorage` do iPhone (chaves `lc-items`, `lc-freq`, `lc-catalog`, `lc-markets`, `lc-market-last`, `lc-hist`). Não há backend.
- Supermercados (⚙︎ → Gerenciar supermercados): "Buscar perto de mim" usa a localização do momento e consulta o OpenStreetMap (Overpass `overpass-api.de`, reserva `overpass.private.coffee` e depois Nominatim), tudo gratuito e sem chave. O último mercado escolhido (`lc-market-last`) já vem selecionado ao adicionar itens.
- Comparativo de preços: cada item marcado no carrinho com preço vira uma compra em `lc-hist`. O campo `r` do item conta as idas ao mercado ("Desmarcar todos" faz `r+1`). O resumo no fim da lista separa a diferença em efeito preço `(preço agora − antes) × qtd agora` e efeito quantidade `(qtd agora − antes) × preço antes`.
- A leitura ao vivo usa a câmera (`getUserMedia`, via ZXing) e **exige HTTPS**. O GitHub Pages fornece HTTPS.
- A busca do produto segue esta ordem: catálogo local → Open Food Facts → Open Beauty Facts → Open Products Facts → Open Pet Food Facts (`world.<base>.org/api/v2/product/{código}.json`, todas gratuitas e sem chave).
- **O Cosmos (Bluesoft) foi descartado porque é pago.** Não reintroduza nenhum serviço pago de código de barras.
- O `sw.js` guarda os arquivos para uso offline. **Sempre que publicar uma mudança no app, troque `lista-compras-v1` → `v2`, `v3`…**
- Todos os caminhos são relativos (`./`). Por isso o app funciona em `https://USUARIO.github.io/lista-compras/`.

---

## Etapa 1 — Instalar Git e GitHub CLI

Verifique antes de instalar:

```powershell
git --version
gh --version
```

Se algum faltar, instale com o winget (já vem no Windows):

```powershell
winget install --id Git.Git -e --source winget
winget install --id GitHub.cli -e --source winget
```

Depois de instalar, **peça ao Yuri para fechar e abrir o terminal** (ou reinicie a sessão), para o PATH atualizar. Confirme com `git --version` e `gh --version`.

## Etapa 2 — Conectar a conta do GitHub

1. Se o Yuri ainda não tiver conta, peça que crie em https://github.com/signup. A conta é gratuita, e ele mesmo digita os dados.
2. Faça o login pelo navegador. **Nunca peça a senha nem um token no chat.**

```powershell
gh auth login --hostname github.com --git-protocol https --web
```

   - O comando mostra um **código de 8 caracteres** e abre o navegador. Diga ao Yuri para colar o código na página do GitHub e clicar em **Authorize**.
   - Se perguntar "Authenticate Git with your GitHub credentials?", responda **Yes**.
3. Confirme o login:

```powershell
gh auth status
gh api user --jq .login
```

   Guarde o `login` retornado: é o **USUARIO** usado nas próximas etapas.
4. Configure a identidade do Git, se ainda não existir (`git config --global user.name`):

```powershell
git config --global user.name "Yuri Mendonça"
git config --global user.email "USUARIO@users.noreply.github.com"
```

   Use o e-mail `noreply` do GitHub para não expor o e-mail pessoal no repositório público.

## Etapa 3 — Criar o repositório e enviar os arquivos

Dentro desta pasta (se ainda existir uma pasta `worker/`, de uma versão antiga, apague-a antes: `Remove-Item -Recurse -Force worker`):

```powershell
git init -b main
git add .
git commit -m "Lista de Compras: primeira versão"
gh repo create lista-compras --public --source . --remote origin --push --description "Lista de compras PWA com leitor de código de barras"
```

- O repositório precisa ser **público**, porque o GitHub Pages gratuito só funciona assim. Explique ao Yuri que só o código fica público. A lista e os preços dele ficam no iPhone.
- Se o nome `lista-compras` já existir na conta, pergunte outro nome.
- Antes do commit, confira que nenhum arquivo traz segredo (`git status`). Este projeto não tem nenhum.

## Etapa 4 — Ativar o GitHub Pages

```powershell
gh api -X POST repos/USUARIO/lista-compras/pages -f "source[branch]=main" -f "source[path]=/"
```

Se responder que o Pages já existe (409), siga em frente. Acompanhe a publicação, que leva de 1 a 3 minutos:

```powershell
gh api repos/USUARIO/lista-compras/pages --jq ".status, .html_url"
```

Quando o status for `built`, teste se o site responde:

```powershell
Invoke-WebRequest -UseBasicParsing https://USUARIO.github.io/lista-compras/ | Select-Object StatusCode
Invoke-WebRequest -UseBasicParsing https://USUARIO.github.io/lista-compras/zxing.min.js | Select-Object StatusCode
```

Os dois devem retornar 200. Entregue ao Yuri o endereço final e as instruções do iPhone:

> Abra o endereço no **Safari** → **Compartilhar** → **Adicionar à Tela de Início**. Abra pelo ícone e, ao tocar em **Escanear**, permita a câmera.

## Como publicar mudanças depois

```powershell
# 1. edite os arquivos
# 2. em sw.js, suba a versão do cache (v1 -> v2)
git add .
git commit -m "descreva a mudança"
git push
```

O Pages republica sozinho em 1 a 3 minutos. No iPhone, feche e abra o app duas vezes para pegar a versão nova.

## O que não fazer

- Não pedir senha, token ou código 2FA no chat. A autenticação é sempre pelo navegador (`--web`) ou digitada pelo próprio Yuri no terminal.
- Não usar serviço pago, domínio pago nem plano de teste.
- Não adicionar framework, build ou npm ao app: ele é estático de propósito.
- Não apagar nem renomear o repositório sem confirmação.
