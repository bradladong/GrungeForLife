// Not wired to live checkout. Test sessions always remain dry runs.
export async function submitVerifiedOrder({order,session,payload,orders,submit,enabled=false}){
 if(!enabled||session?.livemode!==true||!/^cs_live_/.test(session.id||''))return {status:'disabled'};
 if(order?.status!=='paid'||order.stripe_session_id!==session.id||session.payment_status!=='paid'||session.status!=='complete'||session.metadata?.store!=='grungeforlife'||payload?.external_id!==order.id)throw Error('Unverified order');
 if(!await orders.claimFulfillment(order.id))return {status:'already_claimed'};
 // Never automatically retry an ambiguous submission. Reconcile by external_id first.
 const result=await submit({...payload,send_shipping_notification:true});
 if(typeof result?.id!=='string'||!result.id)throw Error('Submission requires reconciliation');
 await orders.recordPrintifyOrder(order.id,result.id);
 return {status:'submitted',id:result.id};
}
