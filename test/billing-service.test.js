import test from 'node:test';
import assert from 'node:assert/strict';
import { createBillingService } from '../src/billing-service.js';

function fixture({ checkoutUrl = 'https://checkout.stripe.com/c/pay/cs_test_fixture', stripeMode = 'test' } = {}) {
 const local = {}; const requests = []; let paid = false; let valid = true; let offline = false; let mainland = false; let checkoutCount = 0; let now = 1000000000;
 const storage = { async get(key) { return {[key]: structuredClone(local[key])}; }, async set(value) { Object.assign(local,structuredClone(value)); } };
 const fetch = async (url,options={}) => {
  if(offline)throw new Error('offline');
  const path=new URL(url).pathname; const data=options.body?JSON.parse(options.body):{};requests.push({path,data,headers:options.headers});
  if(path==='/api/trial/start')return Response.json({serverTime:now,trialEndsAt:now+604800000,offerEndsAt:now+604800000});
  if(path==='/api/plans')assert.equal(new URL(url).searchParams.has('billingRegion'),false);
  if(path==='/api/plans')return Response.json({serverTime:now,trialEndsAt:1000000000+604800000,offerEndsAt:1000000000+604800000,plans:[{id:'pro',billing:'one_time',...(mainland ? {amount:4200,currency:'cny'} : {amount:799,currency:'usd'})}]});
  if(path==='/api/checkout/session'){checkoutCount++;return Response.json({purchaseId:'purchase-1',claimToken:'secret-claim',amount:data.expectedAmount,currency:data.expectedCurrency,checkoutUrl})}
  if(path.endsWith('/status'))return Response.json({status:paid?'paid':'pending',activationReady:paid});
  if(path==='/api/licenses/claim'||path==='/api/licenses/redeem')return Response.json({activationToken:'device-secret',entitlement:{plan:'pro',status:'active',expiresAt:null},offlineUntil:now+86400000});
  if(path==='/api/licenses/validate')return Response.json({valid,entitlement:{plan:'pro',status:valid?'active':'revoked',expiresAt:null},offlineUntil:now+86400000});
  if(path==='/api/licenses/deactivate')return Response.json({deactivated:true});
  if(path==='/api/licenses/recover')return Response.json({message:'generic'});
  return Response.json({error:'unexpected'},{status:404});
 };
 const service=createBillingService({storage,fetch,now:()=>now,stripeMode});
 return {service,storage,local,requests,moveToMainland(){mainland=true},setPaid(){paid=true},revoke(){valid=false},setOffline(){offline=true},advance(ms){now+=ms},checkouts:()=>checkoutCount};
}

test('billing initializes one installation and never exposes credentials in UI state',async()=>{
 const f=fixture();const [a,b]=await Promise.all([f.service.getView(),f.service.getView()]);assert.equal(a.tier,'trial');assert.equal(b.tier,'trial');assert.equal(f.requests.filter(r=>r.path==='/api/trial/start').length,1);assert.equal(a.price.amount,799);assert.equal(JSON.stringify(a).includes('installationToken'),false);
});

test('concurrent checkout uses one purchase; only a confirmed claim enables Pro',async()=>{
 const f=fixture();const [a,b]=await Promise.all([f.service.checkout(),f.service.checkout()]);assert.equal(a.checkoutUrl,b.checkoutUrl);assert.equal(f.checkouts(),1);assert.equal((await f.service.purchaseStatus()).tier,'trial');f.setPaid();assert.equal((await f.service.purchaseStatus()).tier,'pro');const publicState=await f.service.getView();assert.equal(JSON.stringify(publicState).includes('device-secret'),false);assert.equal(JSON.stringify(publicState).includes('secret-claim'),false);
});

test('redemption uses an installation credential afterward, and offline access has a deadline',async()=>{
 const f=fixture();await f.service.redeem('POL-PRIVATE-KEY');assert.equal(JSON.stringify(f.local).includes('POL-PRIVATE-KEY'),false);f.setOffline();f.advance(600000);assert.equal((await f.service.refresh()).tier,'pro');f.advance(86400001);assert.equal((await f.service.refresh()).tier,'trial');
});

test('server revocation immediately removes cached Pro and validates no original license',async()=>{
 const f=fixture();await f.service.redeem('POL-PRIVATE-KEY');f.revoke();assert.notEqual((await f.service.refresh()).tier,'pro');const validation=f.requests.find(r=>r.path==='/api/licenses/validate');assert.deepEqual(validation.data,{activationToken:'device-secret'});
});

test('trial expiry requires two replaceable platforms without restarting the trial',async()=>{
 const f=fixture();await f.service.getView();await f.service.rememberPlatform('claude');await f.service.rememberPlatform('chatgpt');f.advance(8*86400000);const expired=await f.service.getView();assert.equal(expired.tier,'free');assert.equal(expired.needsPlatformChoice,true);assert.deepEqual(expired.suggestedPlatforms,['chatgpt','claude']);await assert.rejects(f.service.selectPlatforms(['chatgpt','claude','gemini']));await f.service.selectPlatforms(['chatgpt','gemini']);assert.equal((await f.service.getView()).needsPlatformChoice,false);await f.service.selectPlatforms(['kimi','grok']);assert.deepEqual((await f.service.getView()).platforms,['kimi','grok']);
});

test('installation stays stable across worker restarts and deactivation requires server confirmation',async()=>{
 const f=fixture();await f.service.redeem('POL-PRIVATE-KEY');const old=f.requests.find(r=>r.path==='/api/trial/start').data.installationId;const restarted=createBillingService({storage:f.storage,fetch:async(url,options)=>{assert.equal(options.headers['X-Installation-Token'].length>=32,true);if(url.endsWith('/api/licenses/validate'))return Response.json({valid:true,entitlement:{plan:'pro',status:'active'},offlineUntil:Date.now()+10000});return Response.json({serverTime:Date.now(),plans:[{id:'pro',billing:'one_time',amount:799,currency:'usd'}]})}});await restarted.getView();assert.equal(f.local['polaris-billing-v1'].installationId,old);await f.service.deactivate();assert.notEqual((await f.service.getView()).tier,'pro');
});

test('cached access checks never start network requests and recovery can initialize a previously unavailable service',async()=>{
 const local={};let online=false,calls=0;
 const storage={async get(key){return {[key]:local[key]}},async set(value){Object.assign(local,value)}};
 const service=createBillingService({storage,fetch:async url=>{calls++;if(!online)return Response.json({error:'not_found'},{status:404});if(url.endsWith('/api/trial/start'))return Response.json({serverTime:1000,trialEndsAt:604801000,offerEndsAt:604801000});return Response.json({serverTime:1000,trialEndsAt:604801000,offerEndsAt:604801000,plans:[{id:'pro',billing:'one_time',currency:'usd',amount:799}]})},now:()=>1000});
 assert.equal((await service.getAccess()).available,false);assert.equal(calls,0);assert.equal((await service.getView()).available,false);online=true;assert.equal((await service.refresh()).tier,'trial');
});

test('content access is available while a license network request is still pending',async()=>{
 const local={};let release;let started=false;
 const storage={async get(key){return {[key]:local[key]}},async set(value){Object.assign(local,value)}};
 const service=createBillingService({storage,fetch:async()=>{if(started)return Response.json({error:'unavailable'},{status:503});started=true;return new Promise(resolve=>{release=()=>resolve(Response.json({error:'unavailable'},{status:503}))})}});
 const refresh=service.getView();while(!started)await new Promise(resolve=>setTimeout(resolve,0));
 const access=await Promise.race([service.getAccess(),new Promise(resolve=>setTimeout(()=>resolve(null),100))]);release();await refresh;assert.equal(access?.available,false);
});

test('trial expiry preserves the quote and mainland checkout confirms CNY', async () => {
 const f = fixture();
 await f.service.getView();
 f.advance(604800001);
 assert.equal((await f.service.getView()).price.amount, 799);
 f.moveToMainland();
 await assert.rejects(f.service.checkout({amount:799,currency:'usd'}), /price_changed/);
 const regional = await f.service.getView();
 assert.deepEqual(regional.price, {amount:4200, currency:"cny"});
 await f.service.checkout(regional.price);
 const checkout = f.requests.find(row => row.path === '/api/checkout/session');
 assert.equal(Object.hasOwn(checkout.data, 'billingRegion'), false);
 assert.equal(checkout.data.expectedAmount, 4200);
 assert.equal(checkout.data.expectedCurrency, 'cny');
});

test('state from another license service registers again with the current one and keeps local choices',async()=>{
 const f=fixture();
 f.local['polaris-billing-v1']={installationId:'old-id',installationToken:'old-token',firstOpenedAt:1,platforms:['kimi','gemini'],recentPlatforms:['kimi'],trialEndsAt:1,offerEndsAt:1,activationToken:'test-device',entitlement:{plan:'pro',status:'active'},offlineUntil:9e15,purchase:{purchaseId:'p',claimToken:'c',status:'pending'}};
 const view=await f.service.getView();
 assert.deepEqual(f.requests.find(r=>r.path==='/api/trial/start').data,{installationId:'old-id',installationToken:'old-token'});
 assert.equal(f.requests.some(r=>r.path==='/api/licenses/validate'),false);
 assert.equal(view.tier,'trial');assert.equal(view.hasPurchase,false);assert.deepEqual(view.platforms,['kimi','gemini']);
 assert.equal(f.local['polaris-billing-v1'].apiOrigin,'https://license.polaris-ai.work/*');
 const again=fixture();again.local['polaris-billing-v1']=structuredClone(f.local['polaris-billing-v1']);
 await again.service.getView();assert.equal(again.requests.some(r=>r.path==='/api/trial/start'),false);
});

test('production custom domain preserves the entire existing license state and pending order offline', async () => {
 const f = fixture();
 const existing = {
  apiOrigin:'https://polaris-license-production.hexianji.workers.dev/*',
  installationId:'production-id', installationToken:'installation-token', trialEndsAt:1999999999,
  platforms:['kimi','gemini'], activationToken:'device', entitlement:{status:'active'}, offlineUntil:9e15,
  purchase:{purchaseId:'p',claimToken:'c',status:'pending'}
 };
 f.local['polaris-billing-v1'] = structuredClone(existing);
 f.setOffline();
 const view = await f.service.getAccess();
 assert.equal(view.tier, 'pro');
 assert.equal(view.hasPurchase, true);
 assert.deepEqual(f.local['polaris-billing-v1'], {...existing, apiOrigin:'https://license.polaris-ai.work/*'});
});

test('live checkout accepts only a secure cs_live_ session',async()=>{
 const rejected=fixture({stripeMode:'live'});
 await rejected.service.getView();
 await assert.rejects(rejected.service.checkout(),/invalid_live_checkout/);
 const accepted=fixture({checkoutUrl:'https://checkout.stripe.com/c/pay/cs_live_fixture',stripeMode:'live'});
 assert.equal((await accepted.service.checkout()).checkoutUrl.includes('cs_live_'),true);
});

test('platforms chosen during trial apply at expiry without deleting local data or extending the trial',async()=>{
 const f=fixture();const trial=await f.service.getView();await f.service.selectPlatforms(['kimi','gemini']);
 const selected=await f.service.getView();assert.equal(selected.fullAccess,true);assert.equal(selected.trialEndsAt,trial.trialEndsAt);
 f.advance(8*86400000);const free=await f.service.getView();assert.equal(free.tier,'free');assert.equal(free.needsPlatformChoice,false);assert.deepEqual(free.platforms,['kimi','gemini']);assert.equal(free.trialEndsAt,trial.trialEndsAt);
});

function slotFixture() {
 const local = {}; const requests = []; let full = true; let releasedReason = false;
 const list = [{id:'act-work',browser:'Dia',os:'macOS',activatedAt:1,lastSeenAt:2},{id:'act-home',browser:'Dia',os:'macOS',activatedAt:3,lastSeenAt:4},{id:'act-friend',browser:'Edge',os:'Windows',activatedAt:5,lastSeenAt:6}];
 const storage = { async get(key) { return {[key]: structuredClone(local[key])}; }, async set(value) { Object.assign(local,structuredClone(value)); } };
 const fetch = async (url,options={}) => {
  const path=new URL(url).pathname; const data=options.body?JSON.parse(options.body):{}; requests.push({path,data});
  if(path==='/api/trial/start')return Response.json({serverTime:1,trialEndsAt:9e12,offerEndsAt:9e12});
  if(path==='/api/plans')return Response.json({serverTime:1,plans:[{id:'pro',billing:'one_time',amount:799,originalAmount:1999,currency:'usd'}]});
  if(path==='/api/licenses/redeem'){
   if(data.licenseKey==='POL-RATE')return Response.json({error:'rate_limited'},{status:429});
   if(data.licenseKey==='POL-BAD')return Response.json({error:'invalid_license'},{status:400});
   if(full)return Response.json({error:'activation_limit_reached',limit:3,activations:list,installationHash:'leak'},{status:409});
   return Response.json({activationToken:'token-new',activationId:'act-new',entitlement:{plan:'pro',status:'active'},offlineUntil:9e12,activations:[list[0],list[2],{id:'act-new',browser:'Chrome',os:'macOS'}]});
  }
  if(path==='/api/licenses/release'){full=false;return Response.json({released:true,activations:[list[0],list[2]]});}
  if(path==='/api/licenses/deactivate'&&data.activationId)return Response.json({released:true,activations:[{id:'act-new',browser:'Chrome',os:'macOS'}]});
  if(path==='/api/licenses/validate')return releasedReason?Response.json({valid:false,entitlement:{status:'revoked'},reason:'deactivated'}):Response.json({valid:true,entitlement:{plan:'pro',status:'active'},offlineUntil:9e12,activationId:'act-new',activations:[list[0],{id:'act-new'}]});
  return Response.json({error:'unexpected'},{status:404});
 };
 const service=createBillingService({storage,fetch,now:()=>1,client:{browser:'Chrome',os:'macOS'}});
 return {service,requests,releaseThisBrowser(){releasedReason=true}};
}

test('a full license reports its browsers, and releasing one lets this browser activate',async()=>{
 const f=slotFixture();
 await assert.rejects(f.service.redeem('POL-BAD'),{message:'invalid_license'});
 await assert.rejects(f.service.redeem('POL-RATE'),{message:'rate_limited'});
 const failure=await f.service.redeem('POL-KEY').catch(error=>error);
 assert.equal(failure.message,'activation_limit_reached');
 assert.deepEqual(failure.activations.map(item=>item.id),['act-work','act-home','act-friend']);
 assert.equal(JSON.stringify(failure.activations).includes('leak'),false);
 assert.equal(f.requests.find(r=>r.path==='/api/licenses/redeem').data.client.browser,'Chrome');
 await f.service.release({activationId:'act-home',licenseKey:' POL-KEY '});
 assert.deepEqual(f.requests.find(r=>r.path==='/api/licenses/release').data,{licenseKey:'POL-KEY',installationId:f.requests[0].data.installationId,activationId:'act-home'});
 const view=await f.service.redeem('POL-KEY');
 assert.equal(view.tier,'pro');
 assert.deepEqual(view.activations.map(item=>[item.id,item.current]),[['act-work',false],['act-friend',false],['act-new',true]]);
 assert.equal(JSON.stringify(view).includes('token-new'),false);
});

test('another browser can be removed from settings, and a removed browser learns why',async()=>{
 const f=slotFixture();
 await f.service.redeem('POL-KEY').catch(()=>{});await f.service.release({activationId:'act-home',licenseKey:'POL-KEY'});await f.service.redeem('POL-KEY');
 const after=await f.service.deactivate('act-work');
 assert.equal(after.tier,'pro');
 assert.deepEqual(f.requests.at(-1).data,{activationToken:'token-new',activationId:'act-work'});
 assert.deepEqual(after.activations.map(item=>item.id),['act-new']);
 f.releaseThisBrowser();
 const removed=await f.service.refresh();
 assert.notEqual(removed.tier,'pro');
 assert.equal(removed.remoteDeactivated,true);
 assert.deepEqual(removed.activations,[]);
});

test('browser labels come from client hints, never from profile names',async()=>{
 const { describeBrowser }=await import('../src/billing-service.js');
 assert.deepEqual(describeBrowser({userAgentData:{brands:[{brand:'Not A(Brand'},{brand:'Microsoft Edge'},{brand:'Chromium'}],platform:'Windows'},userAgent:'Mozilla/5.0 (Windows NT 10.0) Chrome/130 Edg/130'}),{browser:'Edge',os:'Windows'});
 assert.deepEqual(describeBrowser({userAgentData:{brands:[{brand:'Chromium'}],platform:'macOS'},userAgent:'Mozilla/5.0 (Macintosh) Chrome/130'}),{browser:'Chromium',os:'macOS'});
 assert.deepEqual(describeBrowser({userAgent:'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0'}),{browser:'Firefox',os:'Linux'});
});
