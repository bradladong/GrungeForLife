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
return {shops:()=>get('shops.json'),product:(id,productId)=>{if(!/^\d+$/.test(String(id))||! /^[a-f0-9]{24}$/.test(productId))throw Error('Invalid product');return get('shops/'+id+'/products/'+productId+'.json')},products:(id,page=1)=>{if(!/^\d+$/.test(String(id))||!Number.isSafeInteger(page)||page<1)throw new Error('Invalid shop or page');return get('shops/'+id+'/products.json?page='+page)}};
}
