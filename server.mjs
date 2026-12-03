import {processLivePayment} from './live-payment.mjs';
function variantParts(title){const [a,b='One size']=String(title).split(' / ');return /^(?:XS|S|M|L|XL|[2-9]XL|XXL|XXXL|One size)$/i.test(a)?{size:a,color:b}:{color:a,size:b}}
import {paymentReadiness} from './payment-readiness.mjs';
import {submitVerifiedOrder} from './submission.mjs';
import {prepareFulfillment} from './fulfillment.mjs';
import {createPrintify} from './printify.mjs';
import {verifyStripeEvent,paidTestSession} from './webhook.mjs';
import {createOrderStore,discountedPrice} from './orders.mjs';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
const db='https://ozckyqjnrhcbarbpdsgu.supabase.co', publicKey="sb_publishable__bVqhEnjijpxjXc-BkJjiQ_XSfAFw8D";
async function catalog(){const r=await fetch(db+'/rest/v1/products?select=id,name,price_cents,category,image_url,variants(id,size,color)&active=eq.true',{headers:{apikey:publicKey},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Catalog unavailable');return await r.json()}
const files={'/':'index.html','/index.html':'index.html','/admin.html':'admin.html','/policies.html':'policies.html','/order-confirmation.html':'order-confirmation.html'};
const key=process.env.STRIPE_TEST_SECRET_KEY||'';
const signing=process.env.STRIPE_WEBHOOK_SECRET||'';
const dbKey=process.env.SUPABASE_SECRET_KEY||'';
const orders=createOrderStore({url:db,key:dbKey});
const liveOrders=createOrderStore({url:db,key:dbKey,live:true});
const liveKey=process.env.STRIPE_LIVE_SECRET_KEY||'';
const liveSigning=process.env.STRIPE_LIVE_WEBHOOK_SECRET||'';
// Launch explicitly authorized; environment flags remain independent safety controls.
const liveLaunchApproved=true;
const liveEnabled=()=>liveLaunchApproved&&paymentReadiness().ready&&process.env.LIVE_PAYMENTS_ENABLED==='true';
const mockupCache=new Map();
const origin=process.env.STORE_ORIGIN||'http://localhost:3000';
async function colorImages(local){const id=local.id;
const external=id.slice(9);let entry=mockupCache.get(external);
if(!entry||entry.expires<Date.now()){
if(!entry||!entry.pending){const pending=(async()=>{const client=createPrintify();const p=await client.product('30002533',external);const images=(p.images||[]).filter(i=>{try{return ['https://images.printify.com','https://images-api.printify.com'].includes(new URL(i.src).origin)&&Array.isArray(i.variant_ids)}catch{return false}});const result=Object.create(null);for(const v of (p.variants||[])){if(!v.is_enabled||v.is_available===false)continue;const color=variantParts(v.title).color;if(!local.variants.some(x=>x.color===color))continue;const matches=images.filter(i=>i.variant_ids.some(n=>String(n)===String(v.id)));const exact=matches.filter(i=>{const parts=new URL(i.src).pathname.split('/');return parts[3]===String(v.id)});const sameColor=matches.filter(i=>i.variant_ids.every(n=>{const variant=(p.variants||[]).find(x=>String(x.id)===String(n));return variant&&variantParts(variant.title).color===color}));const candidates=exact.length?exact:sameColor;const image=candidates.find(i=>i.position==='front')||candidates.find(i=>i.is_default)||candidates[0];if(image&&!result[color])result[color]=image.src}return result})();entry={pending,expires:Date.now()+600000};mockupCache.set(external,entry);if(mockupCache.size>200)mockupCache.delete(mockupCache.keys().next().value);pending.then(data=>{entry.data=data;entry.pending=null},()=>{if(mockupCache.get(external)===entry)mockupCache.delete(external)})}}
return entry.data||await entry.pending;
}
http.createServer(async(req,res)=>{
const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
try{
if(req.method==='GET'&&files[new URL(req.url,'http://localhost').pathname]){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(await readFile(new URL(files[new URL(req.url,'http://localhost').pathname],import.meta.url)))}
if(req.method==='POST'&&req.url==='/api/stripe/live-webhook'){
if(!liveSigning||!liveKey||!dbKey)return json(503,{error:'Live verification unavailable'});
const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>1048576)return json(413,{error:'Too large'});chunks.push(chunk)}
try{const result=await processLivePayment({raw:Buffer.concat(chunks),signature:req.headers['stripe-signature'],secret:liveSigning,orders:liveOrders,client:createPrintify(),enabled:true,fulfillmentEnabled:liveEnabled()&&process.env.FULFILLMENT_ENABLED==='true',fetchSession:async id=>{const response=await fetch('https://api.stripe.com/v1/checkout/sessions/'+encodeURIComponent(id)+'?expand%5B%5D=shipping_cost.shipping_rate',{headers:{Authorization:'Bearer '+liveKey},signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Session unavailable');return response.json()}});console.info('Live fulfillment status: '+result.status);return json(200,{received:true})}catch{console.error('Live payment processing requires review');return json(503,{error:'Retry later'})}
}
if(req.method==='POST'&&req.url==='/api/stripe/webhook'){
if(!signing||!dbKey)return json(503,{error:'Webhook not configured'});
const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>1048576)return json(413,{error:'Too large'});chunks.push(chunk)}
let paid;try{paid=paidTestSession(verifyStripeEvent(Buffer.concat(chunks),req.headers['stripe-signature'],signing))}catch{return json(400,{error:'Invalid event'})}
try{if(paid){await orders.paid(paid.id,paid.total_cents);try{const order=await orders.bySession(paid.id);if(order.items.every(i=>i.id.startsWith('printify-'))){const response=await fetch('https://api.stripe.com/v1/checkout/sessions/'+encodeURIComponent(paid.id)+'?expand%5B%5D=shipping_cost.shipping_rate',{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Session unavailable');const session=await response.json();const client=createPrintify();const products=await Promise.all([...new Set(order.items.map(i=>i.id.slice(9)))].map(id=>client.product('30002533',id)));const payload=prepareFulfillment({order,session,products});const submission=await submitVerifiedOrder({order,session,payload,orders,enabled:false,submit:()=>{throw Error('Production disabled in test backend')}});if(submission.status!=='disabled')throw Error('Unexpected submission status');console.info('Fulfillment dry run passed: '+(payload.shipping_method===4?'Economy':'Standard'));try{const actual=await client.shippingQuote('30002533',payload.line_items,payload.address_to);const charged=session.shipping_cost?.amount_subtotal;if(Number.isSafeInteger(charged))console.info('Shipping comparison (cents): charged='+charged+' quoted='+actual+' difference='+(charged-actual)+' quantity='+payload.line_items.reduce((n,i)=>n+i.quantity,0));}catch(e){const message=String(e?.message||'');console.warn('Shipping quote comparison unavailable: '+(/^(Shipping quote HTTP [1-5][0-9]{2}|Standard shipping unavailable; response fields: [a-z_,]*|Invalid shipping quote)$/.test(message)?message:'Network or unexpected response error'));}}}catch(e){const safe=['Economy unavailable','Unknown shipping method','Incomplete shipping details','Unavailable or ambiguous variant','Verified paid test order required','Session unavailable','Order missing','Non-Printify item','Missing items'];console.warn('Fulfillment dry run not ready: '+(safe.includes(e?.message)?e.message:'Upstream request or unexpected validation failure'))}}return json(200,{received:true})}catch{return json(503,{error:'Retry later'})}
}
if(req.method==='GET'&&new URL(req.url,'http://localhost').pathname==='/api/order-confirmation'){
const id=new URL(req.url,'http://localhost').searchParams.get('session_id')||'';
if(!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id))return json(400,{error:'Invalid session'});
const isLive=id.startsWith('cs_live_');const key=isLive?liveKey:process.env.STRIPE_TEST_SECRET_KEY||'';const orders=isLive?liveOrders:createOrderStore({url:db,key:dbKey});
if(isLive&&!liveKey)return json(503,{error:'Live confirmation disabled'});
if(!(isLive?/^(?:sk|rk)_live_/:/^sk_test_/).test(key))return json(503,{error:'Checkout unavailable'});
try{const r=await fetch('https://api.stripe.com/v1/checkout/sessions/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(10000)});const d=await r.json();if(!r.ok||d.metadata?.store!=='grungeforlife'||d.livemode!==isLive||d.id!==id)return json(404,{error:'Order unavailable'});if(d.payment_status!=='paid'||d.status!=='complete'||!Number.isSafeInteger(d.amount_total)||d.currency!=='usd')return json(200,{paid:false});const order=await orders.bySession(id);const rateId=d.shipping_cost?.shipping_rate;let shipping_method=null;if(typeof rateId==='string'&&/^shr_[A-Za-z0-9]+$/.test(rateId)){const rateResponse=await fetch('https://api.stripe.com/v1/shipping_rates/'+encodeURIComponent(rateId),{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(10000)});if(rateResponse.ok){const rate=await rateResponse.json();if(['economy','standard'].includes(rate.metadata?.method))shipping_method=rate.metadata.method}}return json(200,{paid:true,reference:'GFL-'+order.id.toUpperCase(),total_cents:d.amount_total,shipping_method,items:order.items.map(i=>({id:i.id,name:i.name,size:i.size,color:i.color,price_cents:i.price_cents}))})}catch{return json(503,{error:'Verification unavailable'})}
}
if((req.method==='GET'&&['/api/admin/printify/shops','/api/admin/printify/products','/api/admin/payment-readiness'].includes(new URL(req.url,'http://localhost').pathname))||(req.method==='POST'&&req.url==='/api/admin/printify/import')){
const auth=req.headers.authorization||'';
if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return json(401,{error:'Sign in required'});
try{
const check=await fetch(db+'/rest/v1/store_admins?select=user_id',{headers:{apikey:publicKey,Authorization:auth},signal:AbortSignal.timeout(10000)});
if(!check.ok)return json(403,{error:'Admin permission required'});
const rows=await check.json();if(!Array.isArray(rows)||rows.length!==1)return json(403,{error:'Admin permission required'});
if(req.method==='GET'&&req.url==='/api/admin/payment-readiness'){
const readiness=paymentReadiness();let liveApiVerified=false;let liveApiStatus=null;
if(readiness.checks.liveKey){try{const response=await fetch('https://api.stripe.com/v1/checkout/sessions?limit=1',{headers:{Authorization:'Bearer '+liveKey},signal:AbortSignal.timeout(10000)});liveApiStatus=response.status;liveApiVerified=response.ok; }catch{}}
return json(200,{...readiness,liveApiVerified,liveApiStatus,liveCheckoutImplemented:true,automaticFulfillmentImplemented:true,launchLocked:!liveLaunchApproved});
}
const client=createPrintify();
if(req.method==='POST'){
if(!dbKey)return json(503,{error:'Database unavailable'});
let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)return json(413,{error:'Too large'})}
const {id,page}=JSON.parse(raw);if(typeof id!=='string'||!/^\w{1,80}$/.test(id)||!Number.isSafeInteger(page)||page<1||page>1000)return json(400,{error:'Invalid product'});
const result=await client.products('30002533',page);const p=result.data.find(x=>x.id===id);if(!p)return json(404,{error:'Product not found'});
const variants=(p.variants||[]).filter(v=>v.is_enabled&&v.is_available!==false);if(!variants.length||variants.some(v=>!Number.isSafeInteger(v.price)||v.price<=0))return json(400,{error:'No valid variants'});
const rows=variants.map(v=>{return {external_id:String(v.id),...variantParts(v.title)}});
if(new Set(rows.map(v=>JSON.stringify([v.color,v.size]))).size!==rows.length)return json(400,{error:'Ambiguous variant options'});
const image=(p.images||[]).find(i=>i.is_default)||(p.images||[])[0];
const response=await fetch(db+'/rest/v1/rpc/import_printify_product',{method:'POST',headers:{apikey:dbKey,'Content-Type':'application/json'},body:JSON.stringify({pid:'printify-'+id,pname:p.title,price:Math.max(...variants.map(v=>v.price)),image:image?.src||null,options:rows}),signal:AbortSignal.timeout(15000)});
if(!response.ok)return json(409,{error:'Import failed or product already imported'});
return json(200,{imported:true,variants:rows.length});
}
if(new URL(req.url,'http://localhost').pathname==='/api/admin/printify/products'){
const page=Number(new URL(req.url,'http://localhost').searchParams.get('page')||1);if(!Number.isSafeInteger(page)||page<1||page>1000)return json(400,{error:'Invalid page'});
const result=await client.products('30002533',page);if(!Array.isArray(result.data))throw Error('Invalid product response');
return json(200,{products:result.data.map(p=>({id:p.id,title:p.title,variants:(p.variants||[]).filter(v=>v.is_enabled).map(v=>({id:v.id,title:v.title,price_cents:v.price}))})),page,has_more:Boolean(result.next_page_url)||Number(result.last_page)>page});
}
const shops=await client.shops();if(!Array.isArray(shops))throw Error('Invalid shop response');
return json(200,{shops:shops.map(s=>({id:s.id,title:s.title}))});
}catch{return json(503,{error:'Printify connection unavailable'})}
}
if(req.method==='GET'&&new URL(req.url,'http://localhost').pathname==='/api/product-images'){
const id=new URL(req.url,'http://localhost').searchParams.get('id')||'';
if(!/^printify-[a-f0-9]{24}$/.test(id))return json(404,{error:'Product unavailable'});
try{
const products=await catalog();const local=products.find(p=>p.id===id);if(!local)return json(404,{error:'Product unavailable'});
return json(200,{images:await colorImages(local)});
}catch{return json(503,{error:'Product photos unavailable'})}
}
if(req.method==='GET'&&req.url==='/health')return json(200,{ok:true});
if(req.method==='GET'&&new URL(req.url,'http://localhost').pathname==='/api/catalog-photo'){
const id=new URL(req.url,'http://localhost').searchParams.get('id');if(!id||!/^printify-[a-f0-9]{24}$/i.test(id))return json(400,{error:'Invalid product'});
const local=(await catalog()).find(p=>p.id===id);if(!local)return json(404,{error:'Product unavailable'});
const p=await createPrintify().product('30002533',id.slice(9));const candidates=[...(p.images||[]).filter(i=>i.position==='front'),...(p.images||[])];
for(const src of [...new Set(candidates.map(i=>i.src))].slice(0,12)){try{const u=new URL(src);if(!['https://images.printify.com','https://images-api.printify.com'].includes(u.origin))continue;const response=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(5000)});const type=response.headers.get('content-type')?.split(';')[0];if(!response.ok||!['image/jpeg','image/png','image/webp'].includes(type))continue;const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length<1000||bytes.length>8000000)continue;res.writeHead(200,{'Content-Type':type,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'});return res.end(bytes)}catch{}}
return json(404,{error:'Photo unavailable'});
}
if(req.method==='GET'&&req.url==='/api/store-status'){return json(200,{mode:liveEnabled()?'live':process.env.LIVE_PAYMENTS_ENABLED==='true'?'unavailable':'test'})}
if(req.method==='GET'&&req.url==='/api/catalog'){try{return json(200,await catalog())}catch{return json(503,{error:'Catalog unavailable'})}}
if(req.method==='POST'&&['/api/checkout','/api/admin/live-checkout'].includes(req.url)){
const controlled=req.url==='/api/admin/live-checkout';
if(controlled){const auth=req.headers.authorization||'';if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return json(401,{error:'Sign in required'});const check=await fetch(db+'/rest/v1/store_admins?select=user_id',{headers:{apikey:publicKey,Authorization:auth},signal:AbortSignal.timeout(10000)});if(!check.ok)return json(403,{error:'Admin permission required'});const rows=await check.json();if(!Array.isArray(rows)||rows.length!==1)return json(403,{error:'Admin permission required'});if(!paymentReadiness().ready||process.env.FULFILLMENT_ENABLED==='true')return json(503,{error:'Controlled checkout not ready'});}
const isLive=controlled||liveEnabled();const key=isLive?liveKey:process.env.STRIPE_TEST_SECRET_KEY||'';const signing=isLive?liveSigning:process.env.STRIPE_WEBHOOK_SECRET||'';const orders=isLive?liveOrders:createOrderStore({url:db,key:dbKey});
if(process.env.LIVE_PAYMENTS_ENABLED==='true'&&!isLive)return json(503,{error:'Live checkout locked'});
if(!(isLive?/^(?:sk|rk)_live_/:/^sk_test_/).test(key)||!dbKey||!signing)return json(503,{error:'Checkout not configured'});
let body='';for await(const chunk of req){body+=chunk;if(body.length>16000)return json(413,{error:'Request too large'})}
const {items,discount}=JSON.parse(body);if(!Array.isArray(items)||!items.length||items.length>(controlled?1:20))return json(400,{error:'Invalid cart'});
let products;try{products=await catalog()}catch{return json(503,{error:'Catalog unavailable'})}
let percent=0;if(discount&&!controlled){try{percent=await orders.discount(discount)}catch{return json(400,{error:'Discount unavailable'})}}let total=0;const snapshot=[];
const form=new URLSearchParams({mode:'payment','metadata[store]':'grungeforlife',success_url:origin+'/order-confirmation.html?session_id={CHECKOUT_SESSION_ID}',cancel_url:origin+(isLive?'/?checkout=cancel':'/?test=cancel'),'shipping_address_collection[allowed_countries][0]':'US','automatic_tax[enabled]':'true','phone_number_collection[enabled]':'true'});
for(const [i,item] of items.entries()){const p=products.find(p=>p.id===item?.id);if(!p||!p.variants.some(v=>v.size===item.size&&v.color===item.color))return json(400,{error:'Invalid variant'});if(p.id.startsWith('printify-')){let images;try{images=await colorImages(p)}catch{return json(503,{error:'Product photos unavailable; try again later'})}if(!Object.hasOwn(images,item.color))return json(400,{error:'Selected color unavailable'})}const amount=discountedPrice(p.price_cents,percent);total+=amount;snapshot.push({id:p.id,name:p.name,size:item.size,color:item.color,price_cents:amount});const prefix='line_items['+i+']';form.set(prefix+'[quantity]','1');form.set(prefix+'[price_data][currency]','usd');form.set(prefix+'[price_data][unit_amount]',String(amount));form.set(prefix+'[price_data][product_data][name]',(isLive?'':'TEST — ')+p.name+' / '+item.size+' / '+item.color)}
for(const [i,rate] of [{name:'Standard — 4–7 business days',amount:500+380*(snapshot.length-1)}].entries()){const prefix='shipping_options['+i+'][shipping_rate_data]';form.set(prefix+'[type]','fixed_amount');form.set(prefix+'[fixed_amount][amount]',String(rate.amount));form.set(prefix+'[fixed_amount][currency]','usd');form.set(prefix+'[display_name]',rate.name);form.set(prefix+'[metadata][method]','standard')}
const response=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/x-www-form-urlencoded'},body:form});const data=await response.json();if(!response.ok||!data.url||data.livemode!==isLive||!data.id?.startsWith(isLive?'cs_live_':'cs_test_'))return json(502,{error:'Stripe checkout unavailable'});try{await orders.pending(data.id,snapshot,total)}catch{return json(503,{error:'Order recording unavailable'})}return json(200,{url:data.url,session_id:data.id})}
return json(404,{error:'Not found'});
}catch{return json(400,{error:'Request could not be processed'})}
}).listen(Number(process.env.PORT||3000));
