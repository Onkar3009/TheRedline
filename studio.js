const $ = id => document.getElementById(id);
const el = (tag, text) => Object.assign(document.createElement(tag), {textContent:text ?? ''});
const best = [...products].sort((a,b)=>b.sales-a.sales);
const signatures = new Map();
function signature(img) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#eee';
  ctx.fillRect(0,0,16,16);
  ctx.drawImage(img,0,0,16,16);
  return ctx.getImageData(0,0,16,16).data;
}
function decode(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(()=>img);
}
const ready = Promise.all(products.map(async p => signatures.set(p.id,signature(await decode(p.photo)))));
function distance(a,b) {
  let sum = 0;
  for (let i=0;i<a.length;i+=4) {
    for (let channel=0;channel<3;channel++) sum += ((a[i+channel]-b[i+channel])/255)**2;
  }
  return sum/(3*256);
}
function rank(sample, product) {
  const score = p => distance(sample,signatures.get(p.id)) + (product && product.category !== p.category ? .08 : 0);
  return products.filter(p=>p.id!==product?.id).sort((a,b)=>score(a)-score(b)).slice(0,6);
}
function grid(target,items) {
  target.replaceChildren(...items.map(p=>{
    const button=el('button'); button.className='card';
    const img=el('img'); img.src=p.photo; img.alt=p.color+' '+p.kind;
    button.append(img,el('strong',p.name),el('small',p.kind+' · '+p.color));
    button.onclick=async()=>{
      await ready;
      const hero=img.cloneNode();
      $('detail').replaceChildren(hero,el('h2',p.name),el('p',p.description),el('p','Article '+p.id+' · '+p.sales.toLocaleString()+' recorded sales'));
      grid($('similar'),rank(signatures.get(p.id),p));
      if (!$('product').open) $('product').showModal();
      $('product').scrollTop=0;
    };
    return button;
  }));
}
grid($('best'),best.slice(0,8));
for (const group of [...new Set(best.map(p=>p.category))].sort()) {
  const section=el('section'), list=el('div'); list.className='grid';
  section.append(el('h3',group),list); $('groups').append(section);
  grid(list,best.filter(p=>p.category===group));
}
let searchVersion=0;
$('upload').onchange=async event=>{
  const file=event.target.files[0]; if (!file) return;
  const version=++searchVersion, url=URL.createObjectURL(file);
  try {
    await ready;
    const sample=signature(await decode(url));
    if(version!==searchVersion) return;
    grid($('results'),rank(sample)); $('matches').hidden=false; $('status').textContent='';
  } catch { if(version===searchVersion) $('status').textContent='Choose a readable image file.'; }
  finally { URL.revokeObjectURL(url); }
};
$('clear').onclick=()=>{searchVersion++; $('matches').hidden=true; $('upload').value=''; $('status').textContent='';};
document.querySelectorAll('.close').forEach(button=>button.onclick=()=>button.closest('dialog').close());
const storageKey='theredline.customers.v1';
let saved=[];
try { saved=JSON.parse(localStorage.getItem(storageKey)||'[]'); } catch {}
const customers=[...Retail.people,...saved];
function profile(){
  const p=customers[$('customer').value], risk=Retail.risk(p.days,p.orders);
  $('profile').replaceChildren(el('h2',p.name),el('p',p.days+' days since last purchase · '+p.orders+' orders'),el('strong',Math.round(100*risk)+'% estimated inactivity risk'),el('p',risk>=.5?'Suggested action: send a personal check-in.':'Suggested action: recommend products from the current collection.'));
}
function dashboard(selected=0){
  $('customer').replaceChildren(...customers.map((p,i)=>new Option(p.name,String(i))));
  $('customer').value=String(selected);
  const high=customers.filter(p=>Retail.risk(p.days,p.orders)>=.5).length;
  $('metrics').replaceChildren(...[[customers.length,'Customers'],[high,'At elevated risk'],[customers.length-high,'Lower risk']].map(([v,title])=>{const box=el('div');box.append(el('strong',v),el('span',title));return box;}));
  profile();
}
$('customer').onchange=profile; $('add').onclick=()=>$('entry').showModal();
$('form').onsubmit=e=>{
  e.preventDefault(); const person={name:$('who').value.trim(),days:Number($('days').value),orders:Number($('orders').value)};
  if (!person.name) return;
  saved.push(person); customers.push(person); localStorage.setItem(storageKey,JSON.stringify(saved));
  dashboard(customers.length-1); $('entry').close(); e.target.reset();
};
function navigate(){
  const churn=['#churn','#client'].includes(location.hash);
  $('churn').hidden=!churn; $('collection').hidden=churn;
  document.querySelectorAll('nav a').forEach(a=>{if(a.hash===(churn?'#churn':'#collection')) a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
}
dashboard(); navigate(); window.addEventListener('hashchange',navigate);
