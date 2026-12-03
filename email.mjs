// Disabled by default. Never send sandbox receipts.
export async function sendOrderConfirmation({order,session,fetcher=fetch,env=process.env}){
 if(env.ORDER_EMAIL_ENABLED!=='true'||session?.livemode!==true||!/^cs_live_/.test(session.id||''))return {status:'disabled'};
 if(order?.status!=='paid'||order.stripe_session_id!==session.id||session.payment_status!=='paid'||session.status!=='complete'||session.metadata?.store!=='grungeforlife')throw Error('Unverified order');
 const to=session.customer_details?.email;
 if(!to||!env.RESEND_API_KEY||!env.ORDER_EMAIL_FROM)throw Error('Email configuration missing');
 const number='GFL-'+order.id.toUpperCase();
 const lines=order.items.map(i=>i.name+' / '+i.size+' / '+i.color).join('\n');
 const body='Thank you for shopping Grunge For Life!\n\nOrder: '+number+'\n'+lines+'\n\nTotal: $'+(order.total_cents/100).toFixed(2)+'\nWe will send tracking information when your order ships.';
 const r=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'receipt/'+order.id},body:JSON.stringify({from:env.ORDER_EMAIL_FROM,to:[to],subject:'Grunge For Life order '+number,text:body}),signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('Email delivery request failed');
 return {status:'accepted'};
}
