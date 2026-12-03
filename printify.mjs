const base='https://api.printify.com/v1';
export async function listPrintifyProducts({token,shopId,page=1}) {
 if(!token||!/^\d+$/.test(String(shopId))||!Number.isSafeInteger(page)||page<1)throw Error('Printify configuration missing or invalid');
 const response=await fetch(base+'/shops/'+shopId+'/products.json?page='+page,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Printify catalog unavailable');
 return response.json();
}
export function normalizeProduct(product){
 if(!product?.id||!Array.isArray(product.variants))throw Error('Invalid product');
 return {external_id:String(product.id),name:String(product.title||''),active:false,variants:product.variants.filter(v=>v.is_enabled).map(v=>({external_id:String(v.id),title:String(v.title||''),price_cents:v.price}))};
}

export function createPrintify({token=process.env.PRINTIFY_API_TOKEN,fetcher=fetch}={}){
async function get(path){
if(!token)throw new Error('Printify token not configured');
const r=await fetcher(base+'/'+path,{headers:{Authorization:'Bearer '+token,Accept:'application/json','User-Agent':'GrungeForLife/1.0'},signal:AbortSignal.timeout(15000)});
if(!r.ok)throw new Error('Printify request failed: '+r.status);
return r.json();
}
async function shippingQuote(id,lineItems,address){
if(!token||!/^\d+$/.test(String(id))||!Array.isArray(lineItems)||!lineItems.length||address?.country!=='US')throw Error('Invalid shipping quote');
const response=await fetcher(base+'/shops/'+id+'/orders/shipping.json',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json','User-Agent':'GrungeForLife/1.0'},body:JSON.stringify({line_items:lineItems.map((item,i)=>({...item,external_id:'quote-line-'+(i+1)})),address_to:address}),signal:AbortSignal.timeout(15000)});
if(!response.ok)throw Error('Shipping quote HTTP '+response.status);
const quote=await response.json();if(!Number.isSafeInteger(quote.standard)||quote.standard<0)throw Error('Standard shipping unavailable; response fields: '+Object.keys(quote||{}).filter(k=>/^[a-z_]{1,30}$/.test(k)).slice(0,15).join(','));return quote.standard;
}
async function submitOrder(id,payload){if(process.env.FULFILLMENT_ENABLED!=='true'||!token||!/^\d+$/.test(String(id)))throw Error('Submission disabled');const r=await fetcher(base+'/shops/'+id+'/orders.json',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Submission requires reconciliation');return r.json()}
return {submitOrder,shippingQuote,shops:()=>get('shops.json'),product:(id,productId)=>{if(!/^\d+$/.test(String(id))||! /^[a-f0-9]{24}$/.test(productId))throw Error('Invalid product');return get('shops/'+id+'/products/'+productId+'.json')},products:(id,page=1)=>{if(!/^\d+$/.test(String(id))||!Number.isSafeInteger(page)||page<1)throw new Error('Invalid shop or page');return get('shops/'+id+'/products.json?page='+page)}};
}
