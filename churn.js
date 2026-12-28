const fieldNames = ["purchase_days", "total_items", "unique_articles", "total_spend", "avg_price", "median_price", "std_price", "channel_diversity", "recency_days", "customer_tenure_days", "items_per_purchase_day", "spend_per_purchase_day", "unique_article_ratio", "items_last_30d", "purchase_days_last_30d", "spend_last_30d", "unique_articles_last_30d", "items_last_90d", "purchase_days_last_90d", "spend_last_90d", "unique_articles_last_90d", "items_last_180d", "purchase_days_last_180d", "spend_last_180d", "unique_articles_last_180d", "recent_items", "recent_spend", "recent_purchase_days", "previous_items", "previous_spend", "previous_purchase_days", "items_change_30d", "spend_change_30d", "purchase_days_change_30d", "avg_basket_size", "max_basket_size", "avg_basket_spend", "max_basket_spend", "product_group_diversity", "preferred_product_group", "preferred_group_share", "has_history_before_cutoff", "age", "fashion_news_frequency", "club_member_status"];
const selectors = {
  fashion_news_frequency:['Regularly','Monthly','None'],
  club_member_status:['ACTIVE','PRE-CREATE','LEFT CLUB'],
  preferred_product_group:[...new Set(churnData.customers.map(p=>p.values.preferred_product_group))].sort(),
  has_history_before_cutoff:['1','0']
};
const modelKeys = churnData.features;
const groupNames = ['Profile','Lifetime activity','Recent activity','Baskets','Preferences'];
function fieldGroup(key) {
  if (['age','fashion_news_frequency','club_member_status'].includes(key)) return 'Profile';
  if (/^(preferred_|product_group_|has_history)/.test(key)) return 'Preferences';
  if (key.includes('basket')) return 'Baskets';
  if (/_last_|_change_|^(previous|recent)_/.test(key)) return 'Recent activity';
  return 'Lifetime activity';
}
function displayName(key) {
  const label=key.replaceAll('_',' ').replace(/(30|90|180)d/g,'$1 days');
  return label[0].toUpperCase()+label.slice(1);
}
function risk(values) {
  let score=churnData.bias;
  modelKeys.forEach((key,i)=>{
    if (values[key]!=null) score+=churnData.weights[i]*(Math.log1p(values[key])-churnData.center[i])/churnData.scale[i];
  });
  return 1/(1+Math.exp(-score));
}
const savedKey='theredline.real-churn.v1';
function readSaved() {
  try {
    const rows=JSON.parse(localStorage.getItem(savedKey)||'[]');
    return Array.isArray(rows)?rows.filter(p=>p && typeof p.name==='string' && p.values && typeof p.values==='object'):[];
  } catch { return []; }
}
const manual=readSaved();
const cohort=[...churnData.customers,...manual];
const percent=v=>Math.round(v*100)+'%';
const money=v=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(v);
function renderProfile() {
  const person=cohort[Number($('customer').value)], v=person.values, panel=$('profile');
  panel.replaceChildren(el('h2',person.name),el('strong',percent(risk(v))+' estimated 30-day inactivity risk'));
  panel.append(el('p',(v.recency_days??'Unknown')+' days since last purchase · '+(v.purchase_days??'Unknown')+' purchase days'));
  if (v.total_spend!=null) panel.append(el('p','Recorded gross purchases: '+money(v.total_spend)));
  if(person.receipts?.length) {
    const table=el('table'), head=table.createTHead().insertRow();
    for(const title of ['Invoice date','Items','Gross purchases'])head.append(el('th',title));
    const body=table.createTBody();
    for (const [date,items,cost] of person.receipts) {
      const row=body.insertRow(); for (const value of [date,items,money(cost)]) row.insertCell().textContent=value;
    }
    panel.append(el('h3','Latest invoices'),table);
  } else panel.append(el('p','Manually entered profile · stored in this browser'));
}
function refresh(index=0) {
  $('customer').replaceChildren(...cohort.map((p,i)=>new Option(p.name,String(i))));
  $('customer').value=String(index);
  const high=cohort.filter(p=>risk(p.values)>=.7).length;
  const metrics=[[cohort.length,'Profiles'],[high,'At least 70% estimated risk'],[churnData.lines.toLocaleString(),'Recorded purchase lines']];
  $('metrics').replaceChildren(...metrics.map(([v,title])=>{const box=el('div');box.append(el('strong',v),el('span',title));return box;}));
  renderProfile();
}
for (const group of groupNames) {
  const fieldset=el('fieldset'), grid=el('div');grid.className='fields-grid';
  fieldset.append(el('legend',group),grid);
  for(const key of fieldNames.filter(k=>fieldGroup(k)===group)){
    const label=el('label',displayName(key));
    let input;
    if(selectors[key]){
      input=el('select');input.append(new Option('Unspecified',''));
      for(const value of selectors[key]) input.append(new Option(key==='has_history_before_cutoff'?(value==='1'?'Yes':'No'):value,value));
    } else {
      input=el('input');input.type='number';input.step='any';
      if(!key.includes('_change_'))input.min='0';
      if(['unique_article_ratio','preferred_group_share'].includes(key))input.max='1';
      if(key==='age')input.max='120';
    }
    input.name=key;input.id='field-'+key;
    label.append(input);grid.append(label);
  }
  $('fields').append(fieldset);
}
$('customer').onchange=renderProfile;
$('add').onclick=()=>{$('form').reset();$('form-error').textContent='';$('entry').showModal();};
$('prefill').onclick=()=>{
  const p=cohort[Number($('customer').value)];
  for(const key of fieldNames)$('field-'+key).value=p.values[key]??'';
};
$('form').onsubmit=e=>{
  e.preventDefault();const name=$('who').value.trim(),values={};
  for(const key of fieldNames){
    const input=$('field-'+key);
    values[key]=input.value===''?null:input.type==='number'||key==='has_history_before_cutoff'?Number(input.value):input.value;
  }
  if(!name || values.recency_days==null || values.purchase_days==null){
    $('form-error').textContent='Enter a customer name, recency days and purchase days to estimate risk.';return;
  }
  const p={name,values};
  try {localStorage.setItem(savedKey,JSON.stringify([...manual,p]));} catch {
    $('form-error').textContent='Browser storage is unavailable. Your entries are still here.';return;
  }
  manual.push(p);cohort.push(p);refresh(cohort.length-1);$('entry').close();
};
refresh();
