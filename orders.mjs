export function createOrderStore({url,key,fetcher=fetch,live=false}){
 async function request(path,method='GET',body){
 if(!key)throw Error('Order store not configured');
 const response=await fetcher(url+'/rest/v1/'+path,{method,headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{}),'Content-Type':'application/json',Prefer:'return=representation'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Order store unavailable');
 return response.json();
 }
 return {
 async recordPrintifyOrder(id,external){if(!/^[0-9a-f-]{36}$/i.test(id)||typeof external!=='string'||!external||external.length>100)throw Error('Invalid order reference');const rows=await request('orders?id=eq.'+encodeURIComponent(id)+'&status=eq.paid&fulfillment_claimed_at=not.is.null&printify_order_id=is.null','PATCH',{printify_order_id:external});if(rows.length!==1)throw Error('Submission requires reconciliation')},
 async claimFulfillment(id){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Invalid order ID');return (await request('rpc/claim_fulfillment','POST',{p_order_id:id}))===true},
 async bySession(id){if(!new RegExp(live?'^cs_live_[A-Za-z0-9]+const rows=await request('orders?stripe_session_id=eq.'+encodeURIComponent(id));if(rows.length!==1)throw Error('Order missing');return rows[0]},
 async pending(id,items,total){if(!/^cs_test_/.test(id))throw Error('Test sessions only');return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){if(!new RegExp(live?'^cs_live_[A-Za-z0-9]+const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
:'^cs_test_[A-Za-z0-9]+const rows=await request('orders?stripe_session_id=eq.'+encodeURIComponent(id));if(rows.length!==1)throw Error('Order missing');return rows[0]},
 async pending(id,items,total){if(!/^cs_test_/.test(id))throw Error('Test sessions only');return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
).test(id))throw Error('Wrong payment mode');const rows=await request('orders?stripe_session_id=eq.'+encodeURIComponent(id));if(rows.length!==1)throw Error('Order missing');return rows[0]},
 async pending(id,items,total){if(!new RegExp(live?'^cs_live_[A-Za-z0-9]+return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
:'^cs_test_[A-Za-z0-9]+return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
).test(id))throw Error('Wrong payment mode');return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
:'^cs_test_[A-Za-z0-9]+const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
:'^cs_test_[A-Za-z0-9]+const rows=await request('orders?stripe_session_id=eq.'+encodeURIComponent(id));if(rows.length!==1)throw Error('Order missing');return rows[0]},
 async pending(id,items,total){if(!/^cs_test_/.test(id))throw Error('Test sessions only');return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
).test(id))throw Error('Wrong payment mode');const rows=await request('orders?stripe_session_id=eq.'+encodeURIComponent(id));if(rows.length!==1)throw Error('Order missing');return rows[0]},
 async pending(id,items,total){if(!new RegExp(live?'^cs_live_[A-Za-z0-9]+return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
:'^cs_test_[A-Za-z0-9]+return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
).test(id))throw Error('Wrong payment mode');return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
).test(id)||!Number.isSafeInteger(total)||total<0)throw Error('Invalid payment');const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
:'^cs_test_[A-Za-z0-9]+const rows=await request('orders?stripe_session_id=eq.'+encodeURIComponent(id));if(rows.length!==1)throw Error('Order missing');return rows[0]},
 async pending(id,items,total){if(!/^cs_test_/.test(id))throw Error('Test sessions only');return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
).test(id))throw Error('Wrong payment mode');const rows=await request('orders?stripe_session_id=eq.'+encodeURIComponent(id));if(rows.length!==1)throw Error('Order missing');return rows[0]},
 async pending(id,items,total){if(!new RegExp(live?'^cs_live_[A-Za-z0-9]+return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
:'^cs_test_[A-Za-z0-9]+return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
).test(id))throw Error('Wrong payment mode');return request('orders','POST',{stripe_session_id:id,items,total_cents:total,status:'pending'})},
 async paid(id,total){const filter='orders?stripe_session_id=eq.'+encodeURIComponent(id);const rows=await request(filter);if(rows.length!==1)throw Error('Order missing');if(rows[0].status==='pending')await request(filter+'&status=eq.pending','PATCH',{status:'paid',total_cents:total})},
 async discount(code){if(typeof code!=='string'||! /^[A-Z0-9_-]{1,40}$/.test(code.toUpperCase()))throw Error('Invalid discount');const rows=await request('discounts?select=percent&active=eq.true&code=eq.'+encodeURIComponent(code.toUpperCase()));if(rows.length!==1||!Number.isInteger(rows[0].percent)||rows[0].percent<1||rows[0].percent>90)throw Error('Invalid discount');return rows[0].percent}
 };
}
export function discountedPrice(cents,percent=0){if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(percent)||percent<0||percent>90)throw Error('Invalid price');return Math.max(1,Math.round(cents*(100-percent)/100))}
