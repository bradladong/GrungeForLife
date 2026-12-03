// Live checkout readiness is deliberately separate from the current test server.
export function paymentReadiness(env=process.env){
 const liveKey=env.STRIPE_LIVE_SECRET_KEY||'';
 const liveSigning=env.STRIPE_LIVE_WEBHOOK_SECRET||'';
 const checks={liveKey:/^(?:sk|rk)_live_\S+$/.test(liveKey),liveWebhook:/^whsec_\S+$/.test(liveSigning),database:Boolean(env.SUPABASE_SECRET_KEY),printify:Boolean(env.PRINTIFY_API_TOKEN),httpsOrigin:false,taxConfirmed:env.LIVE_TAX_CONFIRMED==='true',shippingConfirmed:env.LIVE_SHIPPING_CONFIRMED==='true'};
 try{const u=new URL(env.STORE_ORIGIN);checks.httpsOrigin=u.protocol==='https:'&&u.origin===env.STORE_ORIGIN}catch{}
 return {checks,ready:Object.values(checks).every(Boolean),liveRequested:env.LIVE_PAYMENTS_ENABLED==='true',fulfillmentRequested:env.FULFILLMENT_ENABLED==='true'};
}
