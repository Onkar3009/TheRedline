const byId=id=>document.getElementById(id);
const {catalog,people,risk,recommend,distance}=Retail;
const outlines={
  'Box tee':[[34,18],[24,20],[9,34],[20,47],[29,41],[29,82],[71,82],[71,41],[80,47],[91,34],[76,20],[65,18],[59,24],[41,24]],
  'Field coat':[[32,13],[20,20],[9,73],[23,77],[29,49],[27,89],[73,89],[71,49],[77,77],[91,73],[80,20],[65,13],[50,22]],
  'Wide trouser':[[29,12],[71,12],[80,90],[56,90],[49,43],[44,90],[19,90]],
  'Shift dress':[[34,12],[43,12],[50,21],[57,12],[66,12],[62,40],[81,88],[19,88],[38,40]]
};
function draw(item){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=100;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f4f0e9';ctx.fillRect(0,0,100,100);
  ctx.fillStyle=item.color;ctx.beginPath();
  outlines[item.kind].forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fill();ctx.strokeStyle='#343034';ctx.lineWidth=.7;ctx.stroke();
  return canvas;
}
function descriptor(image){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=12;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#f4f0e9';ctx.fillRect(0,0,12,12);
  const scale=12/Math.max(image.width,image.height);
  const w=image.width*scale,h=image.height*scale;
  ctx.drawImage(image,(12-w)/2,(12-h)/2,w,h);
  return Array.from(ctx.getImageData(0,0,12,12).data).filter((_,i)=>i%4!==3);
}
const vectors=catalog.map(item=>descriptor(draw(item)));
let sequence=0;
function display(list,title){
  byId('ranking').textContent=title;const grid=byId('items');grid.replaceChildren();
  for(const item of list){
    const button=document.createElement('button');button.className='piece';
    const name=document.createElement('strong');name.textContent=item.tone+' '+item.kind;
    const detail=document.createElement('small');detail.textContent=item.sales+' units sold';
    button.append(draw(item),name,detail);button.onclick=()=>{
      sequence++;byId('kind').selectedIndex=0;
      closest(vectors[item.id],item);
    };grid.append(button);
  }
}
function closest(vector,source){
  const ranked=catalog.filter(item=>item!==source).sort((a,b)=>distance(vector,vectors[a.id])-distance(vector,vectors[b.id]));
  const best=ranked[0];
  display(ranked.slice(0,6),source?'Similar to '+source.tone+' '+source.kind:'Closest catalog match: '+best.tone+' '+best.kind);
}
function bestsellers(){
  sequence++;byId('photo').value='';
  const kind=byId('kind').value;
  display(catalog.filter(i=>kind==='All garments'||i.kind===kind).sort((a,b)=>b.sales-a.sales),'Bestsellers');
}
for(const kind of Object.keys(outlines))byId('kind').add(new Option(kind));
byId('kind').onchange=bestsellers;
byId('reset').onclick=()=>{byId('kind').selectedIndex=0;bestsellers();};
byId('photo').onchange=async event=>{
  const ticket=++sequence,file=event.target.files[0];if(!file)return;
  try{
    if(file.size>8*1024*1024)throw Error();
    const image=await createImageBitmap(file);
    try{if(ticket===sequence){byId('kind').selectedIndex=0;closest(descriptor(image));}}finally{image.close();}
  }catch{if(ticket===sequence)display([],'Choose a valid PNG, JPEG or WebP under 8 MB.');}
};
for(const person of people)byId('person').add(new Option(person.name));
function score(){byId('result').textContent=Math.round(risk(+byId('days').value,+byId('orders').value)*100)+'% estimated chance of no purchase';}
function selectPerson(){
  const p=people[byId('person').selectedIndex];
  byId('days').value=p.days;byId('orders').value=p.orders;
  byId('history').textContent=p.orders+' orders in 120 days. Latest purchases: '+(p.history.slice(-3).reverse().map(h=>catalog[h.id].tone+' '+catalog[h.id].kind+' ('+(-h.day)+'d ago)').join(', ')||'none');
  byId('suggest').textContent=recommend(p.history).slice(0,3).map(i=>i.tone+' '+i.kind).join(' · ');
  score();
}
byId('person').onchange=selectPerson;
byId('scenario').onsubmit=e=>{e.preventDefault();score();};
const held=people.slice(300);
const correct=held.filter(p=>Number(risk(p.days,p.orders)>=.5)===p.churn).length;
byId('metric').textContent='Synthetic holdout · '+correct+' / '+held.length+' outcomes classified correctly at a 50% threshold.';
selectPerson();bestsellers();
