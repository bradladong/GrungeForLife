import test from 'node:test';
import assert from 'node:assert/strict';
import {submitVerifiedOrder} from '../submission.mjs';
function fixture(){let claimed=false;let calls=0;let recorded=0;const order={id:'example',status:'paid',stripe_session_id:'cs_live_example'};const session={id:order.stripe_session_id,livemode:true,payment_status:'paid',status:'complete',metadata:{store:'grungeforlife'}};return {args:{order,session,payload:{external_id:order.id},enabled:true,orders:{claimFulfillment:async()=>{if(claimed)return false;claimed=true;return true},recordPrintifyOrder:async()=>{recorded++}},submit:async()=>{calls++;return {id:'mock-printify'}}},counts:()=>[calls,recorded]}}
test('disabled',async()=>{const f=fixture();assert.equal((await submitVerifiedOrder({...f.args,enabled:false})).status,'disabled');assert.deepEqual(f.counts(),[0,0])});
test('test session',async()=>{const f=fixture();f.args.session.livemode=false;assert.equal((await submitVerifiedOrder(f.args)).status,'disabled');assert.deepEqual(f.counts(),[0,0])});
test('unpaid',async()=>{const f=fixture();f.args.session.payment_status='unpaid';await assert.rejects(submitVerifiedOrder(f.args));assert.deepEqual(f.counts(),[0,0])});
test('concurrent duplicate',async()=>{const f=fixture();const r=await Promise.all([submitVerifiedOrder(f.args),submitVerifiedOrder(f.args)]);assert.deepEqual(r.map(x=>x.status).sort(),['already_claimed','submitted']);assert.deepEqual(f.counts(),[1,1])});
test('ambiguous submission never retried',async()=>{const f=fixture();f.args.submit=async()=>{throw Error('timeout')};await assert.rejects(submitVerifiedOrder(f.args));assert.equal((await submitVerifiedOrder(f.args)).status,'already_claimed')});
