const test=require('node:test');
const assert=require('node:assert/strict');
const {catalog,people,risk,recommend,distance}=require('./engine.js');
test('sales reconcile to all observed orders',()=>assert.equal(catalog.reduce((s,i)=>s+i.sales,0),people.reduce((s,p)=>s+p.orders,0)));
test('recommendations exclude owned styles',()=>{for(const p of people)assert.ok(recommend(p.history).every(item=>!p.history.some(h=>h.id===item.id)));});
test('risk ranks long-inactive customers ahead of frequent buyers',()=>assert.ok(risk(100,1)>risk(2,18)));
test('distance is zero for identical samples',()=>assert.equal(distance([12,55],[12,55]),0));
