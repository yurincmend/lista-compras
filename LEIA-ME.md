# Lista de Compras: passo a passo (custo zero)

O que vem nesta pasta:

| Arquivo | Para que serve |
|---|---|
| `index.html`, `app.js` | O app |
| `zxing.min.js` | Leitor de código de barras (fica dentro do app, funciona sem internet) |
| `manifest.webmanifest`, `sw.js`, `icons/` | Transformam o site em app: ícone próprio, tela cheia, abre offline |
| `worker/cosmos-worker.js` | Opcional: intermediário gratuito para consultar o Cosmos (base brasileira) |

Tudo o que é seu (lista, preços, produtos escaneados) fica salvo **só no iPhone**. O repositório no GitHub guarda apenas o código do app.

---

## Parte A: publicar o app no GitHub Pages (uns 15 minutos, pelo computador)

1. Crie uma conta gratuita em **github.com**.
2. No canto superior direito, clique em **+ → New repository**.
   - Repository name: `lista-compras`
   - Marque **Public**, porque o GitHub Pages gratuito exige repositório público.
   - Clique em **Create repository**.
3. Na página do repositório vazio, clique em **uploading an existing file**.
4. Arraste **todo o conteúdo desta pasta**: `index.html`, `app.js`, `zxing.min.js`, `manifest.webmanifest`, `sw.js`, a pasta `icons` e os demais arquivos. A pasta `worker` pode ir junto ou ficar de fora.
   Clique em **Commit changes**.
5. Vá em **Settings → Pages**.
   - Em *Source*, escolha **Deploy from a branch**.
   - Em *Branch*, escolha **main** e **/ (root)**, depois clique em **Save**.
6. Espere 1 a 2 minutos e atualize a página. Aparece o endereço do app:
   `https://SEU-USUARIO.github.io/lista-compras/`

### Instalar no iPhone

1. Abra o endereço no **Safari**.
2. Toque em **Compartilhar → Adicionar à Tela de Início → Adicionar**.
3. Abra pelo ícone vermelho do carrinho. Na primeira vez que tocar em **Escanear**, permita o uso da câmera.

---

## Parte B (opcional): ligar o Cosmos, a base brasileira

Sem esta parte, o app já consulta o **Open Food Facts** (gratuito e sem cadastro). Ele é forte em alimentos, mas não tem todos os produtos brasileiros, e quase nada de limpeza. O **Cosmos** cobre bem mais coisa do mercado brasileiro, mas exige um token. Esse token não pode ficar dentro do app, porque qualquer pessoa conseguiria copiá-lo. Por isso entra o Worker, que guarda o token em segredo.

1. **Token do Cosmos**: crie uma conta em **cosmos.bluesoft.com.br** e copie o seu token na área da API. Confira lá o limite de consultas do plano gratuito.
2. **Conta Cloudflare**: crie uma conta grátis em **dash.cloudflare.com**. O plano gratuito de Workers permite 100 mil requisições por dia, muito mais do que você vai usar.
3. Vá em **Workers & Pages → Create → Create Worker** (modelo "Hello World").
   Dê o nome `cosmos-proxy` e clique em **Deploy**.
4. Clique em **Edit code**, apague tudo, cole o conteúdo de `worker/cosmos-worker.js` e clique em **Deploy**.
5. No Worker, abra **Settings → Variables and Secrets → Add**:
   - `COSMOS_TOKEN`: tipo **Secret**, com o seu token
   - `ALLOWED_ORIGIN`: tipo **Text**, com `https://SEU-USUARIO.github.io` (sem a barra e sem `/lista-compras`)

   Clique em **Deploy** de novo.
6. Copie o endereço do Worker (algo como `https://cosmos-proxy.SEU-NOME.workers.dev`).
7. No app, toque em **⚙︎**, cole o endereço, toque em **Testar** e depois em **Fechar**.

O Worker guarda cada código consultado por 30 dias. Assim, o mesmo produto não gasta consulta do Cosmos de novo.

---

## Como usar no dia a dia

**Em casa:** digite os itens no campo do topo. Ele entende quantidade e unidade, como em `2 kg arroz`, `6 ovos`, `500 g café` ou `detergente`. O app separa os itens por corredor sozinho, e os atalhos com os itens frequentes aparecem logo abaixo.

**No mercado:**
1. Toque em **Escanear** e aponte para o código. A leitura é automática.
2. O app busca o produto: primeiro no seu catálogo, depois no Cosmos, depois no Open Food Facts.
3. Ele mostra **"Qual item da lista é este?"**, com o item mais provável já destacado. Toque nele, ou em *É um item novo*.
4. O nome é atualizado para o nome real do produto (ex.: "Arroz" vira "Arroz Branco Tipo 1 Camil 5 kg").
   Confira a quantidade e a unidade, digite o preço e toque em **Pôr no carrinho**.
5. O total estimado e o valor no carrinho atualizam na hora.

Da próxima vez que você escanear o mesmo produto, o app já reconhece o nome, a unidade e o último preço.

Se o produto não estiver em nenhum banco, digite o nome uma vez e ele fica no seu catálogo. Se a câmera não ler o código, digite o número embaixo do código de barras no campo do leitor.

**Backup:** em **⚙︎ → Gerar backup**, o texto é copiado para guardar (no Notas, por exemplo). Para levar a lista a outro aparelho, cole o texto em **Restaurar**.

---

## Atualizar o app depois

1. Edite ou substitua os arquivos no GitHub (**Add file → Upload files**).
2. No `sw.js`, troque `lista-compras-v1` por `v2`, `v3`… Isso faz o iPhone baixar a versão nova.
3. Feche e abra o app duas vezes.

## Créditos

- Dados de produtos: Open Food Facts (licença ODbL) e Cosmos/Bluesoft.
- Leitor de código de barras: ZXing (licença Apache 2.0; veja `LICENSE-zxing.txt`).
