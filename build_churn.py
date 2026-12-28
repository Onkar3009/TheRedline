"""Build the static churn cohort from UCI Online Retail (Chen, 2015, CC BY 4.0).
Usage: python build_churn.py online-retail-dataset.csv
Only positive, identified purchase lines for customer IDs divisible by 29 are used.
"""
import csv
import json
import re
import statistics
import sys
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path
import numpy as np

def day(s):
    return (date.fromisoformat(s) - date(1970, 1, 1)).days

def load(path):
    histories = defaultdict(list)
    with open(path, encoding='utf-8-sig', errors='replace', newline='') as stream:
        for row in csv.DictReader(stream):
            customer = row['CustomerID']
            if not customer.isdigit() or int(customer) % 29:
                continue
            qty, price = int(row['Quantity']), float(row['UnitPrice'])
            if qty <= 0 or price <= 0 or row['InvoiceNo'].startswith('C'):
                continue
            when = datetime.strptime(row['InvoiceDate'].split()[0], '%m/%d/%Y').date()
            group = re.search('BAG|CANDLE|MUG|CAKE|CARD|HEART|BOX|BOTTLE|CLOCK|CUSHION|PLATE|LIGHT|PAPER|TOWEL|FRAME|TIN|BOWL', row['Description'], re.I)
            histories[customer].append([day(when.isoformat()),row['InvoiceNo'],row['StockCode'],qty,price,group[0].lower() if group else 'other'])
    return histories

def summary(rows):
    return dict(items=sum(r[3] for r in rows), spend=round(sum(r[3]*r[4] for r in rows),2),
                purchase_days=len({r[0] for r in rows}), unique_articles=len({r[2] for r in rows}))

def profile(rows, cutoff):
    past=[r for r in rows if r[0]<=cutoff]
    if not past: return None
    totals=summary(past)
    days=totals['purchase_days']
    units=totals['items']
    dates=[r[0] for r in past]
    prices=[r[4] for r in past]
    groups=Counter()
    basket_units=Counter()
    basket_spend=Counter()
    for _,invoice,_,qty,price,group in past:
        groups[group]+=qty
        basket_units[invoice]+=qty
        basket_spend[invoice]+=qty*price
    preferred,count=groups.most_common(1)[0]
    p=dict(purchase_days=days,total_items=units,unique_articles=totals['unique_articles'],
           total_spend=totals['spend'],avg_price=statistics.mean(prices),median_price=statistics.median(prices),
           std_price=statistics.pstdev(prices),recency_days=cutoff-max(dates),customer_tenure_days=cutoff-min(dates),
           items_per_purchase_day=units/days,spend_per_purchase_day=totals['spend']/days,
           unique_article_ratio=totals['unique_articles']/units,avg_basket_size=statistics.mean(basket_units.values()),
           max_basket_size=max(basket_units.values()),avg_basket_spend=statistics.mean(basket_spend.values()),
           max_basket_spend=max(basket_spend.values()),product_group_diversity=len(groups),preferred_product_group=preferred,
           preferred_group_share=count/units,has_history_before_cutoff=1)
    for window in (30,90,180):
        for key,value in summary([r for r in past if r[0]>cutoff-window]).items():
            p[f'{key}_last_{window}d']=value
    prev=summary([r for r in past if cutoff-60<r[0]<=cutoff-30])
    for key in ('items','spend','purchase_days'):
        p['recent_'+key]=p[key+'_last_30d']
        p['previous_'+key]=prev[key]
        p[key+'_change_30d']=p['recent_'+key]-prev[key]
    return {key:round(v,4) if isinstance(v,float) else v for key,v in p.items()}

def build(histories):
    features=['recency_days','purchase_days','customer_tenure_days','purchase_days_last_30d','purchase_days_last_90d','total_spend','avg_basket_size','previous_purchase_days']
    def samples(cut):
        for rows in histories.values():
            p=profile(rows,cut)
            if p:
                yield [np.log1p(p[k]) for k in features],int(not any(cut<r[0]<=cut+30 for r in rows))
    train=[s for d in ('2011-04-30','2011-05-31','2011-06-30','2011-07-31','2011-08-31','2011-09-30') for s in samples(day(d))]
    x,y=map(np.asarray,zip(*train))
    center=x.mean(axis=0); scale=x.std(axis=0); scale[scale==0]=1
    x=(x-center)/scale; weight=np.zeros(len(features)); bias=0
    for _ in range(1500):
        error=1/(1+np.exp(-(x@weight+bias)))-y
        weight-=.1*(x.T@error/len(x)+.02*weight); bias-=.1*error.mean()
    held=list(samples(day('2011-11-09')))
    xt,yt=map(np.asarray,zip(*held))
    probs=1/(1+np.exp(-((xt-center)/scale@weight+bias)))
    cohort=[]
    cut=day('2011-12-09')
    for i,(_,rows) in enumerate(sorted(histories.items())):
        p=profile(rows,cut)
        if p:
            receipts=defaultdict(list)
            for row in sorted(rows,reverse=True): receipts[(row[0],row[1])].append(row)
            recent=[[str(np.datetime64('1970-01-01')+np.timedelta64(d,'D')),summary(lines)['items'],summary(lines)['spend']] for (d,_),lines in list(receipts.items())[:5]]
            cohort.append(dict(name=f'Retail {i+1:03}',values=p,receipts=recent))
    result=dict(customers=cohort,features=features,center=center.tolist(),scale=scale.tolist(),weights=weight.tolist(),bias=bias,
                validation=dict(n=len(yt),correct=int(((probs>=.5)==yt).sum()),baseline=int(max(yt.sum(),len(yt)-yt.sum()))),
                lines=sum(map(len,histories.values())))
    Path(__file__).with_name('churn-data.js').write_text('const churnData = '+json.dumps(result,separators=(',',':'))+';\n',encoding='utf8')

if __name__=='__main__':
    build(load(sys.argv[1]))
