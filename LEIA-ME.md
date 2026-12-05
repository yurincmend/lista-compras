# Lista de Compras: passo a passo (custo zero)

O que vem nesta pasta:

| Arquivo | Para que serve |
|---|---|
| `index.html`, `app.js` | O app |
| `zxing.min.js` | Leitor de código de barras (fica dentro do app, funciona sem internet) |
| `manifest.webmanifest`, `sw.js`, `icons/` | Transformam o site em app: ícone próprio, tela cheia, abre offline |

Tudo o que é seu (lista, preços, produtos escaneados) fica salvo **só no iPhone**. O repositório no GitHub guarda apenas o código do app.

---

## Parte A: publicar o app no GitHub Pages (uns 15 minutos, pelo computador)

1. Crie uma conta gratuita em **github.com**.
2. No canto superior direito, clique em **+ → New repository**.
   - Repository name: `lista-compras`
   - Marque **Public**, porque o GitHub Pages gratuito exige repositório público.
   - Clique em **Create repository**.
3. Na página do repositório vazio, clique em **uploading an existing file**.
4. Arraste **todo o conteúdo desta pasta**: `index.html`, `app.js`, `zxing.min.js`, `manifest.webmanifest`, `sw.js`, a pasta `icons` e os demais arquivos. Clique em **Commit changes**.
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

## De onde vêm os nomes dos produtos (tudo gratuito, sem cadastro)

Quando você escaneia, o app procura nesta ordem:

1. **Seu catálogo:** produtos que você já escaneou ou cadastrou.
2. **Open Food Facts:** alimentos e bebidas.
3. **Open Beauty Facts:** higiene e beleza.
4. **Open Products Facts:** limpeza e outros produtos.
5. **Open Pet Food Facts:** ração e itens de pet.

São bases colaborativas e abertas, sem chave e sem custo. Elas não têm todos os produtos brasileiros. Quando um produto não aparecer, digite o nome uma vez: ele fica no seu catálogo e passa a ser reconhecido sempre.

---

## Como usar no dia a dia

**Em casa:** digite os itens no campo do topo. Ele entende quantidade e unidade, como em `2 kg arroz`, `6 ovos`, `500 g café` ou `detergente`. O app separa os itens por corredor sozinho, e os atalhos com os itens frequentes aparecem logo abaixo.

**No mercado:**
1. Toque em **Escanear** e aponte para o código. A leitura é automática.
2. O app busca o produto no seu catálogo e depois nas bases abertas.
3. Ele mostra **"Qual item da lista é este?"**, com o item mais provável já destacado. Toque nele, ou em *É um item novo*.
4. O nome é atualizado para o nome real do produto (ex.: "Arroz" vira "Arroz Branco Tipo 1 Camil 5 kg").
   Confira a quantidade e a unidade, digite o preço e toque em **Pôr no carrinho**.
5. O total estimado e o valor no carrinho atualizam na hora.

Da próxima vez que você escanear o mesmo produto, o app já reconhece o nome, a unidade e o último preço.

**Supermercados:** em **⚙︎ → Gerenciar supermercados**, toque em **📍 Buscar perto de mim**. Na primeira vez, permita a localização. Depois toque no mercado onde você está. Você também pode digitar o nome. Dá para salvar vários, e cada um tem um link **Mapa**. O mercado escolhido aparece em **🛒 Mercado**, embaixo do campo de adicionar, e já vem selecionado nos próximos itens. Para trocar, use esse campo ou o campo **Supermercado** na tela do item.

**Comparar preços:** quando você compra de novo um item que já comprou antes, ele mostra ▲ (mais caro) ou ▼ (mais barato), com o preço anterior e onde foi. A tela do item mostra também a data da última compra. No fim da lista, o quadro **Comparado com a última compra** mostra quanto a compra mudou **por causa do preço** e **por causa da quantidade**.
Para começar uma nova ida ao mercado com a mesma lista, use **Desmarcar todos**. Assim, a compra anterior fica guardada para comparar. Desmarcar um item sozinho é tratado como engano, e aquela compra é apagada do histórico.

Se o produto não estiver em nenhum banco, digite o nome uma vez e ele fica no seu catálogo. Se a câmera não ler o código, digite o número embaixo do código de barras no campo do leitor.

**Backup:** em **⚙︎ → Gerar backup**, o texto é copiado para guardar (no Notas, por exemplo). Ele inclui a lista, os mercados e o histórico de preços. Para levar a lista a outro aparelho, cole o texto em **Restaurar**.

---

## Atualizar o app depois

1. Edite ou substitua os arquivos no GitHub (**Add file → Upload files**).
2. No `sw.js`, troque `lista-compras-v1` por `v2`, `v3`… Isso faz o iPhone baixar a versão nova.
3. Feche e abra o app duas vezes.

## Créditos

- Dados de produtos: Open Food Facts, Open Beauty Facts, Open Products Facts e Open Pet Food Facts (licença ODbL).
- Leitor de código de barras: ZXing (licença Apache 2.0; veja `LICENSE-zxing.txt`).
