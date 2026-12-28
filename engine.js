const Retail = (() => {
  let seed = 1907;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const palette = [['Carmine','#a92d37'],['Atlantic','#375775'],['Olive','#746e45'],['Graphite','#423e46'],['Ochre','#bd8250']];
  const catalog = ['Box tee','Field coat','Wide trouser','Shift dress'].flatMap((kind,k) =>
    palette.map(([tone,color],p) => ({id:k*5+p,kind,tone,color,sales:0})));
  const people = Array.from({length:400},(_,i)=>{
    const frequency=.008+random()**2*.17;
    const preference=Math.floor(random()*4);
    const history=[];
    let churn=1;
    for(let day=-119;day<=30;day++){
      if(random()>=frequency) continue;
      if(day>0){churn=0;continue;}
      const kind=random()<.72?preference:Math.floor(random()*4);
      const id=kind*5+Math.floor(random()*5);
      history.push({day,id});
      catalog[id].sales++;
    }
    const days=history.length?-history.at(-1).day:120;
    return {name:'RL-'+(1001+i),history,days,orders:history.length,churn};
  });
  const weights=[0,0,0];
  const features=(days,orders)=>[1,Math.log1p(days)/3,Math.log1p(orders)/2];
  function risk(days,orders){
    const x=features(days,orders);
    return 1/(1+Math.exp(-x.reduce((sum,v,i)=>sum+v*weights[i],0)));
  }
  const training=people.slice(0,300);
  for(let epoch=0;epoch<450;epoch++){
    const gradient=[0,0,0];
    for(const row of training){
      const error=risk(row.days,row.orders)-row.churn;
      features(row.days,row.orders).forEach((x,i)=>gradient[i]+=error*x);
    }
    weights.forEach((v,i)=>weights[i]-=.4*gradient[i]/training.length);
  }
  function recommend(history){
    const owned=new Set(history.map(h=>h.id));
    function score(item){
      return history.reduce((sum,h)=>sum+(catalog[h.id].kind===item.kind?2:0)+(catalog[h.id].tone===item.tone?1:0),0)+item.sales/10000;
    }
    return catalog.filter(i=>!owned.has(i.id)).sort((a,b)=>score(b)-score(a));
  }
  function distance(a,b){return a.reduce((sum,v,i)=>sum+(v-b[i])**2,0);}
  return {catalog,people,risk,recommend,distance};
})();
if(typeof module!=='undefined') module.exports=Retail;
