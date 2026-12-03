import {createHmac,timingSafeEqual} from 'node:crypto';
export function verifyStripeEvent(raw,header,secret,now=Date.now()){
 if(!secret||!Buffer.isBuffer(raw))throw Error('Webhook not configured');
 const parts=String(header||'').split(',');
 const t=parts.find(x=>x.startsWith('t='))?.slice(2);
 if(!/^\d+$/.test(t||'')||Math.abs(now/1000-Number(t))>300)throw Error('Invalid timestamp');
 const expected=createHmac('sha256',secret).update(t+'.').update(raw).digest();
 if(!parts.filter(x=>/^v1=[a-f0-9]{64}$/i.test(x)).some(x=>timingSafeEqual(expected,Buffer.from(x.slice(3),'hex'))))throw Error('Invalid signature');
 return JSON.parse(raw.toString('utf8'));
}
export function paidTestSession(event){
 const s=event.data?.object;
 if(event.livemode!==false||!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)||s?.payment_status!=='paid'||s?.metadata?.store!=='grungeforlife')return null;
 if(!/^cs_test_/.test(s.id)||s.currency!=='usd'||!Number.isSafeInteger(s.amount_total)||s.amount_total<0)throw Error('Invalid session');
 return {id:s.id,total_cents:s.amount_total};
}

// Separate live event validator; not connected to the test webhook.
export function paidLiveSession(event){
 const s=event?.data?.object;
 if(event?.livemode!==true||!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)||s?.payment_status!=='paid'||s?.metadata?.store!=='grungeforlife')return null;
 if(s.livemode!==true||s.status!=='complete'||!/^cs_live_[A-Za-z0-9]+$/.test(s.id)||s.currency!=='usd'||!Number.isSafeInteger(s.amount_total)||s.amount_total<0)throw Error('Invalid live session');
 return {id:s.id,total_cents:s.amount_total};
}
