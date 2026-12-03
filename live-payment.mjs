import {verifyStripeEvent,paidLiveSession} from './webhook.mjs';
import {prepareFulfillment} from './fulfillment.mjs';
import {submitVerifiedOrder} from './submission.mjs';
export async function processLivePayment({raw,signature,secret,orders,fetchSession,client,enabled=false}){
 if(!enabled)return {status:'disabled'};
 const paid=paidLiveSession(verifyStripeEvent(raw,signature,secret));
 if(!paid)return {status:'ignored'};
 const session=await fetchSession(paid.id);
 const verified=paidLiveSession({livemode:true,type:'checkout.session.completed',data:{object:session}});
 if(!verified||verified.id!==paid.id||verified.total_cents!==paid.total_cents)throw Error('Payment verification mismatch');
 const existing=await orders.bySession(paid.id);
 if(!Array.isArray(existing.items)||!existing.items.length||existing.items.some(i=>!/^printify-[a-f0-9]{24}$/.test(i.id)))throw Error('Invalid merchandise');
 if(existing.items.reduce((n,i)=>n+i.price_cents,0)!==session.amount_subtotal)throw Error('Merchandise total mismatch');
 await orders.paid(paid.id,paid.total_cents);
 const order=await orders.bySession(paid.id);
 if(order.printify_order_id||order.fulfillment_claimed_at)return {status:'already_claimed'};
 const products=await Promise.all([...new Set(order.items.map(i=>i.id.slice(9)))].map(id=>client.product('30002533',id)));
 const payload=prepareFulfillment({order,session,products,live:true});
 return submitVerifiedOrder({order,session,payload,orders,enabled,submit:p=>client.submitOrder('30002533',p)});
}
