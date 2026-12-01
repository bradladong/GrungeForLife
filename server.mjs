import http from 'node:http';
import {readFile} from 'node:fs/promises';
const catalog={'1':{name:'Graphic Tee',price:2499},'2':{name:'Streetwear Hoodie',price:4999}};
const files={'/':'index.html','/index.html':'index.html','/admin.html':'admin.html','/policies.html':'policies.html'};
const key=process.env.STRIPE_TEST_SECRET_KEY||'';
const origin=process.env.STORE_ORIGIN||'http://localhost:3000';
http.createServer(async(req,res)=>{
const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
try{
if(req.method==='GET'&&files[new URL(req.url,'http://localhost').pathname]){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(await readFile(new URL(files[new URL(req.url,'http://localhost').pathname],import.meta.url)))}
if(req.method==='POST'&&req.url==='/api/checkout'){
if(!key.startsWith('sk_test_'))return json(503,{error:'Test checkout not configured'});
let body='';for await(const chunk of req){body+=chunk;if(body.length>16000)return json(413,{error:'Request too large'})}
const {items}=JSON.parse(body);if(!Array.isArray(items)||!items.length||items.length>20)return json(400,{error:'Invalid cart'});
const form=new URLSearchParams({mode:'payment',success_url:origin+'/?test=success',cancel_url:origin+'/?test=cancel','shipping_address_collection[allowed_countries][0]':'US','automatic_tax[enabled]':'true'});
for(const [i,item] of items.entries()){const id=String(item?.id);const p=Object.hasOwn(catalog,id)?catalog[id]:null;if(!p||!['S','M','L','XL','2XL'].includes(item.size)||!['Black','White'].includes(item.color))return json(400,{error:'Invalid variant'});const prefix='line_items['+i+']';form.set(prefix+'[quantity]','1');form.set(prefix+'[price_data][currency]','usd');form.set(prefix+'[price_data][unit_amount]',String(p.price));form.set(prefix+'[price_data][product_data][name]','TEST — '+p.name+' / '+item.size+' / '+item.color)}
const response=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/x-www-form-urlencoded'},body:form});const data=await response.json();if(!response.ok||!data.url)return json(502,{error:'Stripe test checkout unavailable'});return json(200,{url:data.url})}
return json(404,{error:'Not found'});
}catch{return json(400,{error:'Request could not be processed'})}
}).listen(Number(process.env.PORT||3000));
