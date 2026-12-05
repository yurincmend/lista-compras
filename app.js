/* Lista de Compras — app.js
   Dados ficam no próprio aparelho (localStorage). Nada é enviado a servidor,
   exceto o número do código de barras consultado no Open Food Facts e no seu Worker do Cosmos. */
'use strict';
{
const CATS=[
 ['Hortifrúti','alface tomate cebola alho batata cenoura banana maçã laranja limão mamão abacate abacaxi melancia melão uva morango pepino pimentão couve brócolis cheiro-verde coentro cebolinha macaxeira mandioca inhame jerimum abóbora fruta verdura legume manga goiaba maracujá batata-doce repolho beterraba chuchu quiabo'],
 ['Padaria','pão bisnaguinha bolo torrada sonho cuscuz tapioca rosca broa'],
 ['Carnes e peixes','carne frango peixe camarão linguiça bife picanha alcatra patinho costela peito coxa sobrecoxa moída filé tilápia salmão charque calabresa bacon'],
 ['Frios e laticínios','leite queijo iogurte manteiga margarina requeijão presunto mortadela peito-de-peru nata ovos ovo coalhada'],
 ['Mercearia','arroz feijão macarrão açúcar sal café óleo azeite farinha flocão milho fubá molho extrato biscoito bolacha aveia granola achocolatado leite-condensado creme-de-leite atum sardinha tempero vinagre ketchup maionese mostarda chá gelatina pipoca'],
 ['Bebidas','água refrigerante suco cerveja vinho energético água-de-coco refri'],
 ['Congelados','sorvete pizza lasanha nuggets hambúrguer polpa congelado empanado'],
 ['Limpeza','detergente sabão amaciante desinfetante água-sanitária cândida esponja vassoura rodo saco lixo multiuso álcool papel-toalha limpador lustra'],
 ['Higiene','papel-higiênico shampoo xampu condicionador sabonete pasta escova desodorante fio-dental absorvente fralda cotonete protetor barbeador'],
 ['Outros','']
];
const CAT_NAMES=CATS.map(c=>c[0]);
const UNITS=[['un','unidade'],['kg','kg'],['L','litro'],['pct','pacote'],['cx','caixa'],['dz','dúzia']];
const UNIT_KEYS=UNITS.map(u=>u[0]);
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
const KW=[];CATS.forEach(([c,w])=>w.split(' ').filter(Boolean).forEach(k=>KW.push([norm(k.replace(/-/g,' ')),c])));
KW.sort((a,b)=>b[0].length-a[0].length);
function guessCat(name){const n=' '+norm(name).replace(/[^a-z0-9]+/g,' ')+' ';for(const [k,c] of KW){if(n.includes(' '+k+' ')||n.includes(' '+k+'s ')||n.includes(' '+k+'es '))return c}return 'Outros'}
const num=s=>{const v=parseFloat(String(s??'').replace(/\s/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'));return isFinite(v)?v:0};
const brl=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const fmtN=v=>(+(+v).toFixed(3)).toLocaleString('pt-BR');
const titleCase=s=>{const t=String(s).trim();if(t!==t.toUpperCase())return t;return t.toLowerCase().replace(/(^|\s)(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/\b(\d+)(Kg|G|Ml|L)\b/g,(m,a,b)=>a+b.toLowerCase())};
function parseQty(q){
  const m=String(q||'').trim().match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|lt|litros?|ml|un|und|unid|pct|pacotes?|cx|caixas?|dz|duzias?)?$/i);
  if(!m)return null;let v=num(m[1]),u=norm(m[2]||'un');
  if(u==='g'||u==='gr'){v/=1000;u='kg'}else if(u==='ml'){v/=1000;u='L'}
  else if(u.startsWith('l'))u='L';else if(u.startsWith('un'))u='un';else if(u.startsWith('p'))u='pct';else if(u.startsWith('c'))u='cx';else if(u.startsWith('d'))u='dz';
  return {qty:v||1,unit:u};
}
function parse(text){
  let t=text.trim(),r={qty:1,unit:'un'};
  const m=t.match(/^(\d+(?:[.,]\d+)?\s*(?:kg|g|gr|l|lt|ml|un|und|pct|cx|dz)?)\s+(?:de\s+)?(.+)$/i);
  if(m&&parseQty(m[1])){r=parseQty(m[1]);t=m[2]}
  return {name:t.charAt(0).toUpperCase()+t.slice(1),...r};
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const K={items:'lc-items',freq:'lc-freq',cat:'lc-catalog',cosmos:'lc-cosmos-url'};
function lsGet(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Sem espaço para salvar')}}
function clean(v){
  let qty=v.qty,unit=v.unit;
  if(typeof qty!=='number'){const p=parseQty(qty);qty=p?p.qty:1;unit=unit||(p?p.unit:'un')}
  return {name:String(v.name||'').slice(0,120),qty:qty>0?qty:1,unit:UNIT_KEYS.includes(unit)?unit:'un',price:num(v.price),cat:CAT_NAMES.includes(v.cat)?v.cat:'Outros',done:!!v.done,at:+v.at||Date.now(),code:String(v.code||'').replace(/\D/g,'')};
}

let items={};for(const [k,v] of Object.entries(lsGet(K.items,{})))items[k]=clean(v);
let freq=lsGet(K.freq,{});     // norm(nome) -> {name,cat,unit,price,n}
let catalog=lsGet(K.cat,{});   // código -> {name,unit,price,cat}
let undoFn=null,toastT=0;
const save=()=>{lsSet(K.items,items);lsSet(K.freq,freq);lsSet(K.cat,catalog)};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const unitName=u=>(UNITS.find(x=>x[0]===u)||UNITS[0])[1];

/* ---------------- lista ---------------- */
function render(){
  const arr=Object.entries(items).map(([id,v])=>({id,...v}));
  const total=arr.length,done=arr.filter(x=>x.done).length,sub=x=>x.price*x.qty;
  const all=arr.reduce((s,x)=>s+sub(x),0),cart=arr.filter(x=>x.done).reduce((s,x)=>s+sub(x),0),miss=arr.filter(x=>!x.price).length;
  $('count').textContent=total?`${done} de ${total} no carrinho`:'Lista vazia';
  $('prog').style.width=total?(done/total*100)+'%':'0';
  $('tAll').textContent=brl.format(all);$('tCart').textContent=brl.format(cart);
  $('tMiss').textContent=miss?`${miss} ${miss>1?'itens':'item'} sem preço`:(total?'todos com preço':'');
  $('tLeft').textContent=total?`faltam ${brl.format(all-cart)}`:'';
  $('foot').hidden=!total;
  if(!total){$('list').innerHTML='<p class="empty">Monte a lista em casa digitando os itens acima.<br>No mercado, toque em <b>Escanear</b> e aponte para o código de cada produto.</p>'}
  else{
    const by={};arr.forEach(x=>(by[x.cat]??=[]).push(x));
    $('list').innerHTML=CAT_NAMES.filter(c=>by[c]).map(c=>{
      const l=by[c].sort((a,b)=>(a.done-b.done)||a.name.localeCompare(b.name,'pt'));
      const left=l.filter(x=>!x.done).length,st=l.reduce((s,x)=>s+sub(x),0);
      return `<section class="sec"><h2><span>${esc(c)}${st?' · '+esc(brl.format(st)):''}</span><span>${left?left+' faltando':'completo'}</span></h2><ul>${l.map(x=>`<li class="it${x.done?' done':''}"><button class="tick" data-t="${esc(x.id)}" aria-pressed="${x.done}" aria-label="Marcar ${esc(x.name)}"><span class="box"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button><button class="tx" data-e="${esc(x.id)}"><span class="a"><span class="nm">${esc(x.name)}${x.code?'<i class="bc" title="Produto escaneado"></i>':''}</span><span class="dt">${esc(fmtN(x.qty)+' '+x.unit)}${x.price?' × '+esc(brl.format(x.price)):''}</span></span>${x.price?`<span class="sb">${esc(brl.format(sub(x)))}</span>`:''}</button></li>`).join('')}</ul></section>`;
    }).join('');
  }
  const on=new Set(arr.map(x=>norm(x.name)));
  const top=Object.entries(freq).filter(([k])=>!on.has(k)).sort((a,b)=>b[1].n-a[1].n).slice(0,14);
  $('chips').innerHTML=top.map(([k,v])=>`<button data-c="${esc(k)}">${esc(v.name)}</button>`).join('');
}
function put(id,v){if(v)items[id]=v;else delete items[id];save();render()}
function remember(v,bump){
  const k=norm(v.name),o=freq[k]||{n:0};
  freq[k]={name:v.name,cat:v.cat,unit:v.unit,price:v.price||o.price||0,n:o.n+(bump?1:0)};
  if(v.code)catalog[v.code]={name:v.name,unit:v.unit,price:v.price,cat:v.cat};
  save();
}
function add(p){
  if(!p.name)return null;
  const ex=Object.entries(items).find(([,v])=>norm(v.name)===norm(p.name));
  if(ex){const [id,v]=ex;put(id,{...v,done:false,qty:p.qty||v.qty});toast(`${v.name} já estava na lista`);return id}
  const f=freq[norm(p.name)]||{};
  const v=clean({name:p.name,qty:p.qty||1,unit:p.unit||f.unit||'un',price:p.price||f.price||0,cat:p.cat||f.cat||guessCat(p.name),done:false});
  const id=newId();put(id,v);remember(v,true);return id;
}
function toast(msg,fn){
  undoFn=fn||null;$('tmsg').textContent=msg;$('undo').hidden=!fn;
  $('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),4500);
}
$('undo').onclick=()=>{if(undoFn)undoFn();undoFn=null;$('toast').classList.remove('on')};
$('f').addEventListener('submit',e=>{e.preventDefault();const raw=$('name').value;if(!raw.trim())return;add(parse(raw));$('name').value='';$('name').focus()});
$('chips').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;const f=freq[b.dataset.c];if(f)add({name:f.name,cat:f.cat,unit:f.unit,price:f.price})});
$('list').addEventListener('click',e=>{
  const t=e.target.closest('[data-t]');if(t){const id=t.dataset.t,v=items[id];if(v)put(id,{...v,done:!v.done});return}
  const m=e.target.closest('[data-e]');if(m&&items[m.dataset.e])openSheet({id:m.dataset.e,title:'Editar item'});
});
$('clearDone').onclick=()=>{
  const gone=Object.entries(items).filter(([,v])=>v.done);if(!gone.length)return toast('Nenhum item marcado');
  gone.forEach(([id])=>delete items[id]);save();render();
  toast(`${gone.length} ${gone.length>1?'itens removidos':'item removido'}`,()=>{gone.forEach(([id,v])=>items[id]=v);save();render()});
};
$('uncheck').onclick=()=>{
  const ch=Object.entries(items).filter(([,v])=>v.done);if(!ch.length)return;
  ch.forEach(([id,v])=>items[id]={...v,done:false});save();render();
  toast('Todos desmarcados',()=>{ch.forEach(([id,v])=>items[id]=v);save();render()});
};
$('copy').onclick=async()=>{
  const by={};Object.values(items).filter(v=>!v.done).forEach(v=>(by[v.cat]??=[]).push(v));
  let txt=CAT_NAMES.filter(c=>by[c]).map(c=>c+':\n'+by[c].map(v=>'• '+v.name+' — '+fmtN(v.qty)+' '+v.unit+(v.price?' ('+brl.format(v.price*v.qty)+')':'')).join('\n')).join('\n\n');
  if(txt)txt+='\n\nTotal estimado: '+$('tAll').textContent;
  try{await navigator.clipboard.writeText(txt||'Lista vazia');toast('Lista copiada')}catch(e){toast('Não foi possível copiar')}
};

/* ---------------- folha de edição / confirmação ---------------- */
$('ec').innerHTML=CAT_NAMES.map(c=>`<option>${esc(c)}</option>`).join('');
$('eu').innerHTML=UNITS.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('');
let ctx=null; // {id?, base, code, markDone}
function syncCalc(){
  const q=num($('eq').value),p=num($('ep').value);
  $('epl').textContent=`Preço por ${unitName($('eu').value)} (R$)`;
  $('calc').innerHTML=p?`Subtotal: <b>${esc(brl.format(p*(q||0)))}</b>`:'Sem preço: o item não entra no total.';
}
['eq','ep','eu'].forEach(id=>$(id).addEventListener('input',syncCalc));
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{
  const u=$('eu').value,step=u==='kg'||u==='L'?0.5:1;
  $('eq').value=fmtN(Math.max(step,num($('eq').value)+step*+b.dataset.s));syncCalc();
});
function openSheet(o){
  const base=o.id?items[o.id]:clean(o.base||{});
  ctx={id:o.id||null,base,code:o.code||base.code||'',markDone:!!o.markDone};
  const v={...base,...(o.over||{})};
  $('eh').textContent=o.title||'Editar item';
  $('en').value=v.name;$('eq').value=fmtN(v.qty);$('eu').value=v.unit;
  $('ep').value=v.price?(+v.price).toFixed(2).replace('.',','):'';$('ec').value=v.cat;
  $('ecode').textContent=ctx.code?'Código '+ctx.code:'';
  $('del').hidden=!ctx.id;$('save').textContent=ctx.markDone?'Pôr no carrinho':(ctx.id?'Salvar':'Adicionar');
  syncCalc();$('sheet').classList.add('on');
  if(o.focusPrice)setTimeout(()=>$('ep').focus(),80);
}
function closeSheet(){$('sheet').classList.remove('on');ctx=null}
$('cancel').onclick=closeSheet;
$('ef').addEventListener('submit',e=>{
  e.preventDefault();if(!ctx)return;
  const nv=clean({...ctx.base,name:$('en').value.trim()||ctx.base.name,qty:num($('eq').value)||1,unit:$('eu').value,price:num($('ep').value),cat:$('ec').value,code:ctx.code,done:ctx.markDone?true:ctx.base.done});
  if(ctx.id)put(ctx.id,nv);else put(newId(),nv);
  remember(nv,!ctx.id);
  if(ctx.markDone)toast(`${nv.name} no carrinho`);
  closeSheet();
});
$('del').onclick=()=>{const id=ctx&&ctx.id,v=id&&items[id];closeSheet();if(!v)return;put(id,null);toast(`${v.name} excluído`,()=>put(id,v))};

/* ---------------- consulta de código de barras ---------------- */
async function getJSON(url,ms){
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms||7000);
  try{const r=await fetch(url,{signal:ac.signal});if(!r.ok)return null;return await r.json()}catch(e){return null}finally{clearTimeout(t)}
}
async function fromCosmos(code){
  const base=lsGet(K.cosmos,'');if(!base)return null;
  const j=await getJSON(base.replace(/\/+$/,'')+'/?gtin='+code);
  return j&&j.name?{name:titleCase(j.name),source:'Cosmos',cat:j.category||''}:null;
}
async function fromOFF(code){
  const j=await getJSON(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_pt,brands,quantity`);
  const p=j&&j.status===1&&j.product;if(!p)return null;
  let n=(p.product_name_pt||p.product_name||'').trim();if(!n)return null;
  const brand=String(p.brands||'').split(',')[0].trim();
  if(brand&&!norm(n).includes(norm(brand)))n+=' '+brand;
  if(p.quantity&&!norm(n).includes(norm(p.quantity)))n+=' '+String(p.quantity).trim();
  return {name:titleCase(n),source:'Open Food Facts'};
}
async function lookup(code){
  if(catalog[code])return {...catalog[code],source:'seu catálogo'};
  return (await fromCosmos(code))||(await fromOFF(code));
}
function score(itemName,prod){
  const a=norm(itemName).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>=3);
  const b=norm(prod).replace(/[^a-z0-9 ]/g,' ').split(/\s+/);
  let s=0;for(const w of a){if(b.some(x=>x.startsWith(w)||w.startsWith(x)&&x.length>=4))s+=1}
  if(guessCat(itemName)!=='Outros'&&guessCat(itemName)===guessCat(prod))s+=.5;
  return s;
}
let pickCtx=null;
async function onCode(code){
  code=String(code).replace(/\D/g,'');if(code.length<6)return toast('Código inválido');
  // 1) já ligado a um item da lista
  const linked=Object.entries(items).find(([,v])=>v.code===code);
  if(linked){const c=catalog[code]||{};openSheet({id:linked[0],title:'Confirmar no carrinho',markDone:true,over:{name:c.name||linked[1].name,price:linked[1].price||c.price||0,unit:c.unit||linked[1].unit},focusPrice:true});return}
  toast('Buscando o produto…');
  const info=await lookup(code);
  $('toast').classList.remove('on');
  const pend=Object.entries(items).filter(([,v])=>!v.done&&!v.code);
  pickCtx={code,info};
  if(!pend.length){newFromScan();return}
  const ranked=pend.map(([id,v])=>({id,v,s:info?score(v.name,info.name):0})).sort((a,b)=>b.s-a.s||a.v.name.localeCompare(b.v.name,'pt'));
  $('pCode').textContent='Código '+code;
  $('pFound').innerHTML=info?`<b>${esc(info.name)}</b>encontrado em ${esc(info.source)}`:'<b>Produto não encontrado nos bancos</b>Escolha o item e ajuste o nome, se quiser. Da próxima vez ele será reconhecido.';
  $('pList').innerHTML=ranked.map((r,i)=>`<li><button data-p="${esc(r.id)}" class="${i===0&&r.s>0?'best':''}"><span>${esc(r.v.name)}</span><small>${esc(fmtN(r.v.qty)+' '+r.v.unit)}${i===0&&r.s>0?' · provável':''}</small></button></li>`).join('');
  $('pickSheet').classList.add('on');
}
function closePick(){$('pickSheet').classList.remove('on')}
function newFromScan(){
  const {code,info}=pickCtx||{};closePick();
  const c=catalog[code]||{};
  openSheet({base:{name:info?info.name:'',qty:1,unit:c.unit||'un',price:c.price||0,cat:c.cat||guessCat(info?info.name:''),code},code,title:'Produto novo no carrinho',markDone:true,focusPrice:!!info});
}
$('pList').addEventListener('click',e=>{
  const b=e.target.closest('[data-p]');if(!b||!pickCtx)return;
  const id=b.dataset.p,v=items[id];if(!v)return;
  const {code,info}=pickCtx,c=catalog[code]||{};closePick();
  openSheet({id,code,title:'Confirmar no carrinho',markDone:true,over:{name:info?info.name:v.name,unit:c.unit||v.unit,price:v.price||c.price||0,cat:v.cat},focusPrice:true});
});
$('pNew').onclick=newFromScan;
$('pCancel').onclick=closePick;

/* ---------------- câmera (leitura ao vivo) ---------------- */
let reader=null,busy=false;
async function openScanner(){
  $('scanner').classList.add('on');$('scMsg').textContent='Iniciando câmera…';busy=false;
  if(!window.ZXing){$('scMsg').textContent='Leitor não carregou. Digite o código abaixo.';return}
  try{
    const Z=window.ZXing,h=new Map();
    h.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E,Z.BarcodeFormat.CODE_128]);
    reader=new Z.BrowserMultiFormatReader(h,250);
    await reader.decodeFromConstraints({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}},$('video'),(res)=>{
      if(!res||busy)return;busy=true;
      try{navigator.vibrate&&navigator.vibrate(80)}catch(e){}
      const code=res.getText();closeScanner();onCode(code);
    });
    $('scMsg').textContent='Centralize o código na moldura.';
  }catch(e){
    $('scMsg').textContent=location.protocol!=='https:'&&location.hostname!=='localhost'?'A câmera só funciona em endereço https. Digite o código abaixo.':'Não consegui abrir a câmera. Permita o acesso em Ajustes › Safari › Câmera, ou digite o código.';
  }
}
function closeScanner(){try{reader&&reader.reset()}catch(e){}reader=null;$('scanner').classList.remove('on')}
$('scanBtn').onclick=openScanner;
$('scClose').onclick=closeScanner;
$('manual').addEventListener('submit',e=>{e.preventDefault();const c=$('manualCode').value;$('manualCode').value='';closeScanner();onCode(c)});

/* ---------------- configurações e backup ---------------- */
$('gear').onclick=()=>{$('cosmos').value=lsGet(K.cosmos,'');$('backup').value='';$('setSheet').classList.add('on')};
$('sf').addEventListener('submit',e=>{e.preventDefault();lsSet(K.cosmos,$('cosmos').value.trim());$('setSheet').classList.remove('on')});
$('testCosmos').onclick=async()=>{
  lsSet(K.cosmos,$('cosmos').value.trim());
  const r=await fromCosmos('7891910000197');
  toast(r?'Cosmos OK: '+r.name:'Cosmos não respondeu. Confira o endereço e o token.');
};
$('doBackup').onclick=async()=>{
  const txt=JSON.stringify({v:1,items,freq,catalog});$('backup').value=txt;
  try{await navigator.clipboard.writeText(txt);toast('Backup copiado')}catch(e){$('backup').select()}
};
$('doRestore').onclick=()=>{
  try{const j=JSON.parse($('backup').value);if(!j||j.v!==1)throw 0;
    const it={};for(const [k,v] of Object.entries(j.items||{}))it[k]=clean(v);
    items=it;freq=j.freq||{};catalog=j.catalog||{};save();render();$('setSheet').classList.remove('on');toast('Backup restaurado');
  }catch(e){toast('Backup inválido')}
};
document.querySelectorAll('.sheet').forEach(s=>s.addEventListener('click',e=>{if(e.target===s){s.classList.remove('on');if(s.id==='sheet')ctx=null}}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelectorAll('.sheet.on').forEach(s=>s.classList.remove('on'));closeScanner()}});

render();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
