import http from 'node:http';
import {readFile} from 'node:fs/promises';
const db='https://ozckyqjnrhcbarbpdsgu.supabase.co', publicKey="sb_publishable__bVqhEnjijpxjXc-BkJjiQ_XSfAFw8D";
async function catalog(){const r=await fetch(db+'/rest/v1/products?select=id,name,price_cents,category,image_url,variants(id,size,color)&active=eq.true',{headers:{apikey:publicKey},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Catalog unavailable');return await r.json()}
const files={'/':'index.html','/index.html':'index.html','/admin.html':'admin.html','/policies.html':'policies.html'};
const key=process.env.STRIPE_TEST_SECRET_KEY||'';
const origin=process.env.STORE_ORIGIN||'http://localhost:3000';
http.createServer(async(req,res)=>{
const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
try{
if(req.method==='GET'&&files[new URL(req.url,'http://localhost').pathname]){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(await readFile(new URL(files[new URL(req.url,'http://localhost').pathname],import.meta.url)))}
if(req.method==='GET'&&req.url==='/health')return json(200,{ok:true});
if(req.method==='GET'&&req.url==='/api/catalog'){try{return json(200,await catalog())}catch{return json(503,{error:'Catalog unavailable'})}}
if(req.method==='POST'&&req.url==='/api/checkout'){
if(!key.startsWith('sk_test_'))return json(503,{error:'Test checkout not configured'});
let body='';for await(const chunk of req){body+=chunk;if(body.length>16000)return json(413,{error:'Request too large'})}
const {items}=JSON.parse(body);if(!Array.isArray(items)||!items.length||items.length>20)return json(400,{error:'Invalid cart'});
let products;try{products=await catalog()}catch{return json(503,{error:'Catalog unavailable'})}
const form=new URLSearchParams({mode:'payment',success_url:origin+'/?test=success',cancel_url:origin+'/?test=cancel','shipping_address_collection[allowed_countries][0]':'US','automatic_tax[enabled]':'true'});
for(const [i,item] of items.entries()){const p=products.find(p=>p.id===item?.id);if(!p||!p.variants.some(v=>v.size===item.size&&v.color===item.color))return json(400,{error:'Invalid variant'});const prefix='line_items['+i+']';form.set(prefix+'[quantity]','1');form.set(prefix+'[price_data][currency]','usd');form.set(prefix+'[price_data][unit_amount]',String(p.price_cents));form.set(prefix+'[price_data][product_data][name]','TEST — '+p.name+' / '+item.size+' / '+item.color)}
const response=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/x-www-form-urlencoded'},body:form});const data=await response.json();if(!response.ok||!data.url)return json(502,{error:'Stripe test checkout unavailable'});return json(200,{url:data.url})}
return json(404,{error:'Not found'});
}catch{return json(400,{error:'Request could not be processed'})}
}).listen(Number(process.env.PORT||3000));
