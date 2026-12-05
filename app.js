/* Lista de Compras — app.js
   Dados ficam no próprio aparelho (localStorage). Nada é enviado a servidor,
   exceto o número do código de barras consultado nas bases abertas (Open Food Facts e irmãs). */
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
const K={items:'lc-items',freq:'lc-freq',cat:'lc-catalog',mk:'lc-markets',mlast:'lc-market-last',hist:'lc-hist'};
function lsGet(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Sem espaço para salvar')}}
function clean(v){
  let qty=v.qty,unit=v.unit;
  if(typeof qty!=='number'){const p=parseQty(qty);qty=p?p.qty:1;unit=unit||(p?p.unit:'un')}
  return {name:String(v.name||'').slice(0,120),qty:qty>0?qty:1,unit:UNIT_KEYS.includes(unit)?unit:'un',price:num(v.price),cat:CAT_NAMES.includes(v.cat)?v.cat:'Outros',done:!!v.done,at:+v.at||Date.now(),code:String(v.code||'').replace(/\D/g,''),mkt:String(v.mkt||''),r:Math.max(0,Math.floor(+v.r||0))};
}

let items={};for(const [k,v] of Object.entries(lsGet(K.items,{})))items[k]=clean(v);
let freq=lsGet(K.freq,{});     // norm(nome) -> {name,cat,unit,price,n}
let catalog=lsGet(K.cat,{});   // código -> {name,unit,price,cat}
function cleanMarkets(o){const r={};for(const [k,m] of Object.entries(o&&typeof o==='object'?o:{}))if(m&&m.name)r[k]={name:String(m.name).slice(0,80),addr:String(m.addr||'').slice(0,160),lat:m.lat!=null&&isFinite(m.lat)?+m.lat:null,lon:m.lon!=null&&isFinite(m.lon)?+m.lon:null};return r}
function cleanHist(o){const r={};for(const [k,l] of Object.entries(o&&typeof o==='object'?o:{}))if(Array.isArray(l)){const a=l.filter(e=>e&&num(e.p)>0).map(e=>({p:num(e.p),q:num(e.q)||1,u:String(e.u||'un'),m:String(e.m||''),mn:String(e.mn||'').slice(0,80),d:+e.d||0,id:String(e.id||''),r:+e.r||0}));if(a.length)r[k]=a.slice(-12)}return r}
let markets=cleanMarkets(lsGet(K.mk,{}));   // id -> {name,addr,lat,lon}
let hist=cleanHist(lsGet(K.hist,{}));       // 'c:código' ou 'n:nome' -> [{p,q,u,m,mn,d,id,r}] (compras feitas)
let undoFn=null,toastT=0;
const save=()=>{lsSet(K.items,items);lsSet(K.freq,freq);lsSet(K.cat,catalog);lsSet(K.mk,markets);lsSet(K.hist,hist)};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const unitName=u=>(UNITS.find(x=>x[0]===u)||UNITS[0])[1];

/* ---------------- supermercados ---------------- */
const mktName=id=>(markets[id]&&markets[id].name)||'';
const getLast=()=>{const id=lsGet(K.mlast,'');return markets[id]?id:''};
const setLast=id=>{lsSet(K.mlast,markets[id]?id:'');fillMkSelects()};
function mkOptions(withAdd){
  const l=Object.entries(markets).sort((a,b)=>a[1].name.localeCompare(b[1].name,'pt'));
  return '<option value="">Nenhum mercado</option>'+l.map(([id,m])=>`<option value="${esc(id)}">${esc(m.name)}</option>`).join('')+(withAdd?'<option value="__add">＋ Adicionar mercado…</option>':'');
}
function fillMkSelects(){
  $('mk').innerHTML=mkOptions(true);$('mk').value=getLast();
  const cur=$('em').value;$('em').innerHTML=mkOptions(false);$('em').value=markets[cur]?cur:'';
}

/* ---------------- histórico de compras (para comparar preços) ---------------- */
// Cada item marcado no carrinho com preço vira uma "compra". r = número da ida ao mercado daquele item.
const hKeys=v=>{const k=['n:'+norm(v.name)];if(v.code)k.unshift('c:'+v.code);return k};
function dropHist(id,r){for(const k of Object.keys(hist)){hist[k]=hist[k].filter(e=>!(e.id===id&&e.r===r));if(!hist[k].length)delete hist[k]}}
function syncHist(id,v){
  dropHist(id,v.r);
  if(!v.done||!(v.price>0))return;
  const e={p:v.price,q:v.qty,u:v.unit,m:v.mkt,mn:mktName(v.mkt),d:Date.now(),id,r:v.r};
  for(const k of hKeys(v)){(hist[k]??=[]).push(e);if(hist[k].length>12)hist[k]=hist[k].slice(-12)}
}
function prevOf(id,v){
  let best=null;
  for(const k of hKeys(v))for(const e of hist[k]||[]){if(e.id===id&&e.r===v.r)continue;if(!best||e.d>best.d)best=e}
  return best;
}
const sgn=v=>(v>0.004?'+':v<-0.004?'−':'')+brl.format(Math.abs(v));
const cls=v=>v>0.004?'up':v<-0.004?'down':'eq';
const pctTxt=(a,b)=>b?' ('+(a>=b?'+':'−')+Math.abs(Math.round((a-b)/b*100))+'%)':'';
const fmtD=d=>new Date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
function cmpBadge(x,prev){
  if(!prev||!x.price||prev.u!==x.unit)return '';
  const d=x.price-prev.p,pct=prev.p?Math.round(d/prev.p*100):0;
  const txt=Math.abs(d)<0.005?'mesmo preço':`${d>0?'▲':'▼'} ${Math.abs(pct)}%`;
  return `<span class="cmp ${cls(d)}">${esc(txt)} · antes ${esc(brl.format(prev.p))}${prev.mn?' ('+esc(prev.mn)+')':''}</span>`;
}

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
  const pv={};arr.forEach(x=>pv[x.id]=prevOf(x.id,x));
  renderSummary(arr,pv);
  if(!total){$('list').innerHTML='<p class="empty">Monte a lista em casa digitando os itens acima.<br>No mercado, toque em <b>Escanear</b> e aponte para o código de cada produto.</p>'}
  else{
    const by={};arr.forEach(x=>(by[x.cat]??=[]).push(x));
    $('list').innerHTML=CAT_NAMES.filter(c=>by[c]).map(c=>{
      const l=by[c].sort((a,b)=>(a.done-b.done)||a.name.localeCompare(b.name,'pt'));
      const left=l.filter(x=>!x.done).length,st=l.reduce((s,x)=>s+sub(x),0);
      return `<section class="sec"><h2><span>${esc(c)}${st?' · '+esc(brl.format(st)):''}</span><span>${left?left+' faltando':'completo'}</span></h2><ul>${l.map(x=>`<li class="it${x.done?' done':''}"><button class="tick" data-t="${esc(x.id)}" aria-pressed="${x.done}" aria-label="Marcar ${esc(x.name)}"><span class="box"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button><button class="tx" data-e="${esc(x.id)}"><span class="a"><span class="nm">${esc(x.name)}${x.code?'<i class="bc" title="Produto escaneado"></i>':''}</span><span class="dt">${esc(fmtN(x.qty)+' '+x.unit)}${x.price?' × '+esc(brl.format(x.price)):''}${mktName(x.mkt)?' · '+esc(mktName(x.mkt)):''}</span>${cmpBadge(x,pv[x.id])}</span>${x.price?`<span class="sb">${esc(brl.format(sub(x)))}</span>`:''}</button></li>`).join('')}</ul></section>`;
    }).join('');
  }
  const on=new Set(arr.map(x=>norm(x.name)));
  const top=Object.entries(freq).filter(([k])=>!on.has(k)).sort((a,b)=>b[1].n-a[1].n).slice(0,14);
  $('chips').innerHTML=top.map(([k,v])=>`<button data-c="${esc(k)}">${esc(v.name)}</button>`).join('');
}
function renderSummary(arr,pv){
  let before=0,now=0,pe=0,qe=0,n=0,newV=0,newN=0;
  for(const x of arr){
    if(!x.price)continue;
    const p=pv[x.id];
    // efeito preço = diferença de preço × quantidade de agora; efeito quantidade = diferença de quantidade × preço de antes
    if(p&&p.u===x.unit){n++;before+=p.p*p.q;now+=x.price*x.qty;pe+=(x.price-p.p)*x.qty;qe+=(x.qty-p.q)*p.p}
    else{newN++;newV+=x.price*x.qty}
  }
  const el=$('sum');
  if(!n){el.hidden=!arr.some(x=>x.price);el.innerHTML='<h2>Comparado com a última compra</h2><p class="hint">O comparativo aparece quando um item com preço for comprado pela segunda vez (marcado no carrinho).</p>';return}
  el.hidden=false;
  const line=(l,v)=>`<div class="sl"><span>${l}</span><b class="${cls(v)}">${esc(sgn(v))}</b></div>`;
  el.innerHTML=`<h2>Comparado com a última compra</h2>
<div class="sl"><span>Antes (${n} ${n>1?'itens':'item'})</span><b>${esc(brl.format(before))}</b></div>
<div class="sl"><span>Agora (mesmos itens)</span><b>${esc(brl.format(now))}</b></div>
${line('Por causa do preço',pe)}${line('Por causa da quantidade',qe)}
<div class="sl tot2"><span>Diferença total</span><b class="${cls(now-before)}">${esc(sgn(now-before)+pctTxt(now,before))}</b></div>
${newN?`<p class="hint">Fora do comparativo: ${newN} ${newN>1?'itens':'item'} sem compra anterior (${esc(brl.format(newV))}).</p>`:''}`;
}
function put(id,v){if(v){items[id]=v;syncHist(id,v)}else delete items[id];save();render()}
function remember(v,bump){
  const k=norm(v.name),o=freq[k]||{n:0};
  freq[k]={name:v.name,cat:v.cat,unit:v.unit,price:v.price||o.price||0,n:o.n+(bump?1:0)};
  if(v.code)catalog[v.code]={name:v.name,unit:v.unit,price:v.price,cat:v.cat};
  save();
}
function add(p){
  if(!p.name)return null;
  const ex=Object.entries(items).find(([,v])=>norm(v.name)===norm(p.name));
  if(ex){const [id,v]=ex;put(id,{...v,done:false,r:v.done?v.r+1:v.r,qty:p.qty||v.qty,mkt:v.mkt||getLast()});toast(`${v.name} já estava na lista`);return id}
  const f=freq[norm(p.name)]||{};
  const v=clean({name:p.name,qty:p.qty||1,unit:p.unit||f.unit||'un',price:p.price||f.price||0,cat:p.cat||f.cat||guessCat(p.name),done:false,mkt:getLast()});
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
  // nova ida ao mercado: a compra anterior fica guardada no histórico para comparar
  ch.forEach(([id,v])=>items[id]={...v,done:false,r:v.r+1});save();render();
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
  let h=p?`Subtotal: <b>${esc(brl.format(p*(q||0)))}</b>`:'Sem preço: o item não entra no total.';
  const pr=ctx&&ctx.prev;
  if(pr){
    h+=`<span class="prev">Última compra: ${esc(brl.format(pr.p))} por ${esc(unitName(pr.u))} · ${esc(fmtN(pr.q)+' '+pr.u)}${pr.mn?' · '+esc(pr.mn):''} · ${esc(fmtD(pr.d))}</span>`;
    if(p&&pr.u===$('eu').value){const d=p-pr.p;h+=`<span class="prev">Preço: <b class="${cls(d)}">${esc(sgn(d)+pctTxt(p,pr.p))}</b> por ${esc(unitName(pr.u))}</span>`}
  }
  $('calc').innerHTML=h;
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
  ctx.prev=prevOf(ctx.id,{...v,code:ctx.code,r:base.r});
  // item novo ou confirmação no mercado: já vem o último mercado escolhido
  fillMkSelects();$('em').value=(o.id&&!o.markDone)?(markets[v.mkt]?v.mkt:''):(getLast()||(markets[v.mkt]?v.mkt:''));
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
  const nv=clean({...ctx.base,name:$('en').value.trim()||ctx.base.name,qty:num($('eq').value)||1,unit:$('eu').value,price:num($('ep').value),cat:$('ec').value,code:ctx.code,done:ctx.markDone?true:ctx.base.done,mkt:$('em').value});
  if(nv.mkt&&nv.mkt!==getLast())setLast(nv.mkt);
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
// Bases abertas e gratuitas (mesma API, sem chave): alimentos, higiene/beleza, outros produtos e pet.
const OPEN_BASES=[
  ['world.openfoodfacts.org','Open Food Facts'],
  ['world.openbeautyfacts.org','Open Beauty Facts'],
  ['world.openproductsfacts.org','Open Products Facts'],
  ['world.openpetfoodfacts.org','Open Pet Food Facts'],
];
async function fromOpen(host,label,code){
  const j=await getJSON(`https://${host}/api/v2/product/${code}.json?fields=product_name,product_name_pt,brands,quantity`);
  const p=j&&j.status===1&&j.product;if(!p)return null;
  let n=(p.product_name_pt||p.product_name||'').trim();if(!n)return null;
  const brand=String(p.brands||'').split(',')[0].trim();
  if(brand&&!norm(n).includes(norm(brand)))n+=' '+brand;
  if(p.quantity&&!norm(n).includes(norm(p.quantity)))n+=' '+String(p.quantity).trim();
  return {name:titleCase(n),source:label};
}
async function lookup(code){
  if(catalog[code])return {...catalog[code],source:'seu catálogo'};
  for(const [h,l] of OPEN_BASES){const r=await fromOpen(h,l,code);if(r)return r}
  return null;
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
$('gear').onclick=()=>{
  const n=Object.keys(markets).length;
  $('mkCount').textContent=n?`${n} ${n>1?'salvos':'salvo'}${getLast()?' · em uso: '+mktName(getLast()):''}`:'Nenhum salvo';
  $('backup').value='';$('setSheet').classList.add('on');
};
$('sf').addEventListener('submit',e=>{e.preventDefault();$('setSheet').classList.remove('on')});
$('mkOpen').onclick=()=>{$('setSheet').classList.remove('on');openMk()};

/* ---------------- tela de supermercados ---------------- */
const TYPES={supermarket:'Supermercado',wholesale:'Atacado',convenience:'Mercadinho',greengrocer:'Hortifrúti',butcher:'Açougue'};
const mapUrl=m=>'https://maps.apple.com/?q='+encodeURIComponent(m.name)+(m.lat!=null?'&ll='+m.lat+','+m.lon:'');
function distKm(a,b,c,d){const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 2*6371*Math.asin(Math.sqrt(x))}
const fmtKm=k=>k<1?Math.round(k*100)*10+' m':k.toFixed(1).replace('.',',')+' km';
let near=[];
function renderMk(){
  const l=Object.entries(markets).sort((a,b)=>a[1].name.localeCompare(b[1].name,'pt')),last=getLast();
  $('mkList').innerHTML=l.length?l.map(([id,m])=>`<li class="${id===last?'best':''}"><button type="button" data-mu="${esc(id)}" aria-pressed="${id===last}"><span>${id===last?'<small class="on">✓ em uso</small>':''}${esc(m.name)}${m.addr?`<small class="ad">${esc(m.addr)}</small>`:''}</span></button><a class="mini" href="${esc(mapUrl(m))}" target="_blank" rel="noopener">Mapa</a><button type="button" class="mini warn" data-md="${esc(id)}" aria-label="Excluir ${esc(m.name)}">Excluir</button></li>`).join(''):'<li class="none">Nenhum mercado salvo ainda.</li>';
  $('mkNear').innerHTML=near.map((m,i)=>{const saved=!!markets[m.id];return `<li><button type="button" data-mn="${i}"${saved?' class="best"':''}><span>${esc(m.name)}<small class="ad">${esc([m.type,m.addr].filter(Boolean).join(' · '))}</small></span><small>${saved?'salvo':esc(fmtKm(m.km))}</small></button></li>`}).join('');
}
function openMk(){near=[];$('mkMsg').textContent='';$('mkName').value='';renderMk();$('mkSheet').classList.add('on')}
function saveMarket(id,m){markets[id]=m;save();setLast(id);renderMk();render();toast(`${m.name} salvo e selecionado`)}
async function postJSON(url,body,ms){
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms||20000);
  try{const r=await fetch(url,{method:'POST',body,headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ac.signal});if(!r.ok)return null;return await r.json()}catch(e){return null}finally{clearTimeout(t)}
}
// Mercados próximos: OpenStreetMap via Overpass (gratuito, sem chave). Só a posição do momento é enviada.
async function findNear(la,lo){
  const q=`[out:json][timeout:20];nwr["shop"~"^(supermarket|wholesale|convenience|greengrocer|butcher)$"](around:3000,${la.toFixed(5)},${lo.toFixed(5)});out center tags 80;`;
  const body='data='+encodeURIComponent(q);
  const ok=j=>j&&Array.isArray(j.elements)?j:null;
  const j=ok(await postJSON('https://overpass-api.de/api/interpreter',body,12000))||ok(await postJSON('https://overpass.private.coffee/api/interpreter',body,12000));
  if(!j)return fromNominatim(la,lo);
  return j.elements.map(e=>{
    const t=e.tags||{},lat=e.lat??(e.center&&e.center.lat),lon=e.lon??(e.center&&e.center.lon);if(lat==null||lon==null)return null;
    const addr=[[t['addr:street'],t['addr:housenumber']].filter(Boolean).join(', '),t['addr:suburb']].filter(Boolean).join(' · ');
    return {id:'osm-'+String(e.type)[0]+e.id,name:String(t.name||t.brand||TYPES[t.shop]||'Mercado').slice(0,80),type:TYPES[t.shop]||'',addr:addr.slice(0,120),lat:+(+lat).toFixed(6),lon:+(+lon).toFixed(6),km:distKm(la,lo,+lat,+lon)};
  }).filter(Boolean).sort((a,b)=>a.km-b.km).slice(0,25);
}
// Reserva quando o Overpass está fora do ar: busca de supermercados do próprio OpenStreetMap (Nominatim).
async function fromNominatim(la,lo){
  const d=0.03,vb=[lo-d,la+d,lo+d,la-d].map(x=>x.toFixed(5)).join(',');
  const j=await getJSON(`https://nominatim.openstreetmap.org/search?q=supermarket&format=jsonv2&limit=40&bounded=1&addressdetails=1&viewbox=${vb}`,12000);
  if(!Array.isArray(j))return null;
  return j.map(x=>{
    const lat=+x.lat,lon=+x.lon;if(!isFinite(lat)||!isFinite(lon))return null;
    const a=x.address||{},addr=[[a.road,a.house_number].filter(Boolean).join(', '),a.suburb].filter(Boolean).join(' · ');
    return {id:'osm-'+String(x.osm_type||'n')[0]+x.osm_id,name:String(x.name||TYPES[x.type]||'Mercado').slice(0,80),type:TYPES[x.type]||'',addr:addr.slice(0,120),lat:+lat.toFixed(6),lon:+lon.toFixed(6),km:distKm(la,lo,lat,lon)};
  }).filter(Boolean).sort((a,b)=>a.km-b.km).slice(0,25);
}
$('mkNearBtn').onclick=()=>{
  if(!navigator.geolocation){$('mkMsg').textContent='Este aparelho não informa a localização. Digite o nome abaixo.';return}
  $('mkMsg').textContent='Pegando sua localização…';
  navigator.geolocation.getCurrentPosition(async pos=>{
    $('mkMsg').textContent='Procurando mercados por perto…';
    const r=await findNear(pos.coords.latitude,pos.coords.longitude);
    if(!r){$('mkMsg').textContent='O mapa não respondeu agora. Tente de novo ou digite o nome abaixo.';return}
    near=r;
    $('mkMsg').textContent=near.length?'Toque no mercado onde você está para salvar:':'Nenhum mercado encontrado no mapa a até 3 km. Digite o nome abaixo.';
    renderMk();
  },err=>{
    $('mkMsg').textContent=err&&err.code===1?'Localização negada. Libere em Ajustes › Privacidade › Serviços de Localização › Sites do Safari, ou digite o nome abaixo.':'Não consegui pegar a localização. Tente de novo ou digite o nome abaixo.';
  },{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
};
$('mkNear').addEventListener('click',e=>{
  const b=e.target.closest('[data-mn]');if(!b)return;const m=near[+b.dataset.mn];if(!m)return;
  saveMarket(m.id,{name:m.name,addr:[m.type,m.addr].filter(Boolean).join(' · '),lat:m.lat,lon:m.lon});
});
$('mkList').addEventListener('click',e=>{
  const u=e.target.closest('[data-mu]');if(u){setLast(u.dataset.mu);renderMk();toast(`Usando ${mktName(u.dataset.mu)}`);return}
  const d=e.target.closest('[data-md]');if(!d)return;
  const id=d.dataset.md,m=markets[id],wasLast=getLast()===id;if(!m)return;
  delete markets[id];save();fillMkSelects();renderMk();render();
  toast(`${m.name} excluído`,()=>{markets[id]=m;save();if(wasLast)setLast(id);else fillMkSelects();renderMk();render()});
});
$('mkAdd').onclick=()=>{
  const n=$('mkName').value.trim().slice(0,80);if(!n){$('mkName').focus();return}
  const ex=Object.entries(markets).find(([,m])=>norm(m.name)===norm(n));
  if(ex){setLast(ex[0]);renderMk();toast(`Usando ${ex[1].name}`)}else saveMarket(newId(),{name:n,addr:'',lat:null,lon:null});
  $('mkName').value='';
};
$('mkName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('mkAdd').click()}});
$('mkDone').onclick=()=>$('mkSheet').classList.remove('on');
$('mk').addEventListener('change',()=>{
  const v=$('mk').value;
  if(v==='__add'){$('mk').value=getLast();openMk();return}
  setLast(v);toast(v?`Mercado: ${mktName(v)}`:'Sem mercado selecionado');
});

$('doBackup').onclick=async()=>{
  const txt=JSON.stringify({v:1,items,freq,catalog,markets,hist,mlast:getLast()});$('backup').value=txt;
  try{await navigator.clipboard.writeText(txt);toast('Backup copiado')}catch(e){$('backup').select()}
};
$('doRestore').onclick=()=>{
  try{const j=JSON.parse($('backup').value);if(!j||j.v!==1)throw 0;
    const it={};for(const [k,v] of Object.entries(j.items||{}))it[k]=clean(v);
    items=it;freq=j.freq||{};catalog=j.catalog||{};markets=cleanMarkets(j.markets);hist=cleanHist(j.hist);save();lsSet(K.mlast,j.mlast||'');fillMkSelects();render();$('setSheet').classList.remove('on');toast('Backup restaurado');
  }catch(e){toast('Backup inválido')}
};
document.querySelectorAll('.sheet').forEach(s=>s.addEventListener('click',e=>{if(e.target===s){s.classList.remove('on');if(s.id==='sheet')ctx=null}}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelectorAll('.sheet.on').forEach(s=>s.classList.remove('on'));closeScanner()}});

fillMkSelects();
render();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
