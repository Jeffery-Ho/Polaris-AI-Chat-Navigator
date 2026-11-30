import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createSidepanelBilling} from '../src/sidepanel-billing.js';

const base={available:true,tier:'trial',fullAccess:true,trialEndsAt:Date.now()+604800000,offerEndsAt:Date.now()+604800000,price:{amount:799,currency:'usd'},platforms:[],suggestedPlatforms:[],purchaseStatus:'none',hasPurchase:false};
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
async function fixture({tier='trial',locale='zh',redeemFails=false,statusFails=false,platformsFail=false,viewOverrides={}}={}){
 const dom=new JSDOM('<button id="trigger">Pro</button><div id="settings"></div>',{url:'https://extension.test/sidepanel.html',pretendToBeVisual:true});const w=dom.window; w.scrollTo=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'))};
 let view={...base,tier,fullAccess:tier==='pro'||tier==='trial',needsPlatformChoice:tier==='free',...viewOverrides};const requests=[],listeners=[];
 const chrome={runtime:{getURL:path=>`https://extension.test/${path}`,onMessage:{addListener:fn=>listeners.push(fn)},async sendMessage(m){requests.push(m);if(m.action==='redeem'){if(redeemFails)return {ok:false};view={...view,tier:'pro',fullAccess:true,hasPurchase:false};return {ok:true,view}}if(m.action==='checkout'){view={...view,hasPurchase:true,purchaseStatus:'pending'}}if(m.action==='purchase-status'&&statusFails)return {ok:false};if(m.action==='purchase-status')view={...view,tier:'pro',fullAccess:true,hasPurchase:false,purchaseStatus:'none'};if(m.action==='platforms')view={...view,platforms:m.platforms,needsPlatformChoice:false};return {ok:true,view}}}};
 const originalSend=chrome.runtime.sendMessage;let failPlatforms=platformsFail;
 chrome.runtime.sendMessage=async m=>m.action==='platforms'&&failPlatforms?(requests.push(m),{ok:false}):originalSend(m);
 const openedPages=[],enabledPlatforms=[];
 const billing=createSidepanelBilling({document:w.document,chrome,locale,onPlatformEnabled:platform=>enabledPlatforms.push(platform.key),onOpenPage:page=>{openedPages.push('license');w.document.body.append(page)}});await billing.ready;billing.mountSettings(w.document.querySelector('#settings'));
 const click=label=>{const b=[...w.document.querySelectorAll('button')].find(n=>n.textContent===label);assert.ok(b,label);b.click();return b};
 return {dom,w,billing,requests,click,listeners,openedPages,enabledPlatforms,allowPlatformSave(){failPlatforms=false}};
}

test('upgrade is dismissible and shows authoritative lifetime pricing in both languages',async()=>{
 for(const locale of ['zh','en']){const f=await fixture({locale});try{f.w.document.querySelector('#trigger').focus();f.billing.open();assert.match(f.w.document.querySelector('.billing-page').textContent,/7.99/);assert.equal(f.w.document.querySelector('s'),null);f.click(locale==='zh'?'继续免费使用':'Continue for free');assert.equal(f.w.document.querySelector('dialog'),null);assert.equal(f.w.document.activeElement.id,'trigger')}finally{f.dom.window.close()}}
});

function mountEntry(f) {
 const entry=f.w.document.createElement('section');entry.className='settings-pro-entry';f.w.document.body.append(entry);f.billing.mountSettingsEntry(entry);return entry;
}

test('the localized settings card opens the existing paywall without starting checkout',async()=>{
 for(const locale of ['zh','en'])for(const tier of ['free','trial']){
  const f=await fixture({locale,tier});
  try{
   const entry=mountEntry(f);const action=entry.querySelector('button');
   assert.equal(entry.hidden,false);
   assert.equal(entry.querySelector('.settings-pro-status').hidden,tier!=='trial');
   assert.equal(entry.querySelector('img').src,'https://extension.test/icons/pro-entry-star.svg');
   assert.equal(entry.querySelector('img').alt,'');
   assert.doesNotMatch(entry.textContent,/7\.99|19\.99/);
   assert.equal(action.textContent,locale==='zh'?'了解 Pro':'Explore Pro');
   action.focus();action.click();
   assert.ok(f.w.document.querySelector('.billing-page'));
   assert.match(f.w.document.querySelector('.billing-price').textContent,/7.99/);
   assert.equal(f.requests.some(r=>r.action==='checkout'),false);
   f.w.document.querySelector('.billing-header .window-settings-back').click();
   assert.equal(f.w.document.activeElement,action);
  }finally{f.dom.window.close()}
 }
});

test('an unfinished order opens pricing directly without automatic payment confirmation',async()=>{
 const f=await fixture({statusFails:true,viewOverrides:{hasPurchase:true,purchaseStatus:'pending'}});
 try{
  const entry=mountEntry(f); const action=entry.querySelector('button'); action.focus(); action.click(); await tick();
  assert.equal(f.w.document.querySelector('.billing-page').dataset.screen,'upgrade');
  assert.equal(f.requests.some(r=>r.action==='purchase-status'),false);
  assert.equal(f.requests.some(r=>r.action==='checkout'),false);
  assert.equal(f.w.document.querySelector('[role=alert]'),null);
  f.w.document.querySelector('.billing-plan-pro .billing-action').click();await tick();
  assert.equal(f.requests.filter(r=>r.action==='checkout').length,1);
  assert.equal(f.requests.some(r=>r.action==='purchase-status'),false);
  assert.equal(f.w.document.querySelector('.billing-page').dataset.screen,'upgrade');
 }finally{f.dom.window.close()}
});

test('license updates keep the settings card visible and switch between member details and purchase',async()=>{
 const f=await fixture({tier:'pro'});
 try{
  const entry=mountEntry(f);const action=entry.querySelector('button');
  assert.equal(entry.hidden,false);
  assert.equal(entry.querySelector('.settings-pro-title').textContent,'Polaris Pro');
  assert.equal(action.textContent,'查看会员信息');
  action.click();
  assert.ok(f.openedPages.length >= 1);assert.ok(f.w.document.querySelector('.billing-page'));
  assert.equal(f.w.document.querySelector('dialog'),null);
  for(const update of [
   {...base,tier:'trial'},
   {...base,tier:'free',hasPurchase:true,purchaseStatus:'failed'},
   {...base,tier:'unavailable',available:false,unavailable:true,price:null}
  ]){
   for(const listener of f.listeners)listener({type:'POLARIS_BILLING_UPDATED',view:update});
   assert.equal(entry.hidden,false);
   assert.equal(entry.querySelector('button'),action);
   assert.equal(action.textContent,'了解 Pro');
  }
  action.click();
  assert.ok(f.w.document.querySelector('.billing-page'));
  assert.equal(f.w.document.querySelector('.billing-plan-pro .billing-price'),null);
  assert.match(f.w.document.querySelector('.billing-price-unavailable').textContent,/¥42.*US\$7\.99/);
  assert.equal(f.requests.some(r=>r.action==='checkout'),false);
 }finally{f.dom.window.close()}
});

test('purchase opens through the background, and confirmed activation is required for success',async()=>{
 const f=await fixture();try{f.billing.open();f.click('以 $7.99 买断');await tick();assert.equal(f.requests.filter(r=>r.action==='checkout').length,1);assert.equal(f.w.document.querySelector('.billing-page').dataset.screen,'upgrade');assert.doesNotMatch(f.w.document.querySelector('.billing-title').textContent,/已激活/);f.click('我已付款，查看进度');await tick();assert.match(f.w.document.querySelector('.billing-title').textContent,/Pro 已激活/)}finally{f.dom.window.close()}
});

test('redemption errors preserve the license for correction; successful redemption clears it',async()=>{
 const f=await fixture({redeemFails:true});try{f.billing.open('redeem');const input=f.w.document.querySelector('input');input.value='bad-license';f.w.document.querySelector('form').dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert.equal(f.w.document.querySelector('input').value,'bad-license');assert.ok(f.w.document.querySelector('[role=alert]'));}finally{f.dom.window.close()}
 const ok=await fixture();try{ok.billing.open('redeem');ok.w.document.querySelector('input').value='POL-TEST';ok.w.document.querySelector('form').dispatchEvent(new ok.w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert.match(ok.w.document.querySelector('.billing-title').textContent,/已激活/);ok.billing.open('redeem');assert.equal(ok.w.document.querySelector('input').value,'')}finally{ok.dom.window.close()}
});

test('recovery shows a generic confirmation and the free plan requires exactly two platforms',async()=>{
 const f=await fixture({tier:'free'});try{f.billing.open('recover');f.w.document.querySelector('input').value='buyer@example.com';f.w.document.querySelector('form').dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert.match(f.w.document.querySelector('.billing-page .billing-copy').textContent,/如果此邮箱/);f.billing.open('platforms');f.click('ChatGPT');f.click('Claude');f.click('Gemini');assert.equal(f.w.document.querySelectorAll('[aria-pressed=true]').length,2);f.click('使用这两个平台');await tick();assert.equal(f.w.document.querySelector('dialog'),null);assert.deepEqual(f.requests.find(r=>r.action==='platforms').platforms,['chatgpt','claude'])}finally{f.dom.window.close()}
});

test('automatic upgrade is skipped for Pro; free platform choice only appears on next open',async()=>{
 const pro=await fixture({tier:'pro'});try{await pro.billing.afterOnboarding();assert.equal(pro.w.document.querySelector('dialog'),null)}finally{pro.dom.window.close()}
 const free=await fixture({tier:'free'});try{assert.equal(free.w.document.querySelector('dialog'),null);await free.billing.initialPrompt();assert.match(free.w.document.querySelector('.billing-title').textContent,/两个平台/)}finally{free.dom.window.close()}
});

test('license settings remain usable immediately after redemption or payment activation',async()=>{
 for(const flow of ['redeem','purchase']){
  const f=await fixture();
  try{
   f.billing.open(flow==='redeem'?'redeem':'upgrade');
   if(flow==='redeem'){
    f.w.document.querySelector('input').value='POL-TEST';
    f.w.document.querySelector('form').dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true}));
   }else{
    f.click('以 $7.99 买断');await tick();f.click('我已付款，查看进度');
   }
   await tick();f.click('开始使用');
   assert.equal(f.w.document.querySelector('dialog'),null);
   const settingsButtons=[...f.w.document.querySelectorAll('#settings button')];
   assert.ok(settingsButtons.length>0);
   assert.ok(settingsButtons.every(button=>!button.disabled),flow);
   f.click('停用本浏览器');
   assert.match(f.w.document.querySelector('dialog .billing-title').textContent,/停用本浏览器/);
  }finally{f.dom.window.close()}
 }
});


test('pending and paid orders remain recoverable without pricing; opening never starts another order', async()=>{
 for(const status of ['pending','paid']) {
  const f=await fixture({viewOverrides:{price:null,hasPurchase:true,purchaseStatus:status}});
  try { f.billing.open(); f.billing.open();
   assert.equal(f.w.document.querySelectorAll('.billing-page').length,1);
   assert.ok([...f.w.document.querySelectorAll('.billing-page button')].some(b=>b.textContent===(status==='paid'?'重试激活':'继续付款')));
   assert.equal(f.requests.some(r=>r.action==='checkout'),false);
   assert.equal(f.w.document.querySelector('dialog'),null);
  }finally{f.dom.window.close()}
 }
});

test('automatic mainland quote appears in English without a region selector', async () => {
 const f = await fixture({locale:'en',viewOverrides:{price:{currency:'cny',amount:4200}}});
 try {
  f.billing.open();
  assert.equal(f.w.document.querySelector('.billing-plan-pro select'), null);
  assert.match(f.w.document.querySelector('.billing-plan-pro .billing-price').textContent, /¥42/);
  assert.equal(f.w.document.querySelector('s'), null);
  f.click('Get lifetime access · ¥42');
  await tick();
  assert.deepEqual(f.requests.find(message => message.action === 'checkout').quote, {currency:'cny',amount:4200});
 } finally { f.dom.window.close(); }
});

test('background refresh preserves entered license and focus; deactivation stays a separate confirmation',async()=>{
 const f=await fixture();
 try{f.billing.open('redeem'); const input=f.w.document.querySelector('[name=license]');input.value='POL-EDIT';input.focus();input.setSelectionRange(3,5);
 f.listeners.forEach(fn=>fn({type:'POLARIS_BILLING_UPDATED',view:{...base,offerEndsAt:base.offerEndsAt+1}}));
 assert.equal(f.w.document.activeElement.value,'POL-EDIT');assert.equal(f.w.document.activeElement.selectionStart,3);
 f.billing.open('deactivate');assert.ok(f.w.document.querySelector('dialog[open]'));assert.ok(f.w.document.querySelector('.billing-page'));
 f.click('保留激活');assert.equal(f.w.document.querySelector('dialog'),null);
 }finally{f.dom.window.close()}
});

test('closing card buys once and uses server prices in both languages',async()=>{
 for(const locale of ['zh','en']){
  const f=await fixture({locale});
  try{f.billing.open();const card=f.w.document.querySelector('.billing-closing');
   assert.match(card.textContent,/7\.99/);assert.match(card.querySelector('button').textContent,locale==='zh'?/立即购买/:/Buy now/);
   card.querySelector('button').click();card.querySelector('button').click();await tick();
   assert.equal(f.requests.filter(r=>r.action==='checkout').length,1);
  }finally{f.dom.window.close()}
 }
});

test('closing card respects pending purchases, missing pricing and active licenses',async()=>{
 for(const [overrides,label] of [
  [{hasPurchase:true,purchaseStatus:'pending',price:null},'继续付款'],
  [{hasPurchase:true,purchaseStatus:'paid'},'重试激活'],
  [{price:null},'重试连接'],
  [{tier:'pro'},'返回 Polaris']
 ]){const f=await fixture({viewOverrides:overrides});try{
  f.billing.open();assert.equal(f.w.document.querySelector('.billing-closing-buy').textContent,label);
  assert.equal(f.requests.some(r=>r.action==='checkout'),false);
 }finally{f.dom.window.close()}}
});

test('plan selector switches visible cards without starting checkout', async () => {
 const f = await fixture();
 try {
  f.billing.open();
  const d = f.w.document;
  assert.equal(d.querySelector('.billing-plan-pro').hidden, false);
  assert.equal(d.querySelector('.billing-plan-free').hidden, true);
  d.querySelector('input[name="billing-plan"][value="free"]').click();
  assert.equal(d.querySelector('.billing-plan-pro').hidden, true);
  assert.equal(d.querySelector('.billing-plan-free').hidden, false);
  assert.equal(f.requests.some(r => r.action === 'checkout'), false);
  d.querySelector('input[name="billing-plan"][value="pro"]').click();
  assert.equal(d.querySelector('.billing-plan-pro').hidden, false);
 } finally { f.dom.window.close(); }
});

test('trial banner uses server clock offset and updates without resetting plan focus', async t => {
 let now = 1800000000000;
 t.mock.method(Date, 'now', () => now);
 const offset = 3600000;
 const trialEndsAt = now + offset + (2 * 1440 + 3 * 60 + 4) * 60000;
 const f = await fixture({locale:'en', viewOverrides:{clockOffset:offset, trialEndsAt}});
 try {
  f.billing.open();
  const d = f.w.document;
  const banner = d.querySelector('.billing-trial');
  assert.equal(d.querySelector('.billing-header').nextElementSibling, banner);
  assert.match(banner.querySelector('[role=timer]').getAttribute('aria-label'), /2 days, 3 hours, 4 minutes/);
  assert.match(d.querySelector('.billing-trial-details').textContent, /No automatic charge/);
  const choice = d.querySelector('input[name="billing-plan"][value="free"]');
  choice.click(); choice.focus();
  now += 60000;
  f.w.dispatchEvent(new f.w.Event('focus')); await tick();
  assert.match(banner.querySelector('[role=timer]').getAttribute('aria-label'), /2 days, 3 hours, 3 minutes/);
  assert.equal(d.activeElement, choice);
  assert.equal(d.querySelector('.billing-plan-free').hidden, false);
  now = trialEndsAt - offset;
  f.w.dispatchEvent(new f.w.Event('focus')); await tick();
  assert.equal(banner.hidden, true);
  assert.equal(d.querySelector('.billing-trial-details').hidden, true);
  assert.equal(f.requests.some(r => r.action === 'checkout'), false);
 } finally { f.dom.window.close(); }
});

test('trial banner is absent for Free, Pro and license forms; expired or invalid deadlines stay hidden', async () => {
 for (const tier of ['free','pro']) {
  const f = await fixture({tier});
  try { f.billing.open(); assert.equal(f.w.document.querySelector('.billing-trial'),null); }
  finally { f.dom.window.close(); }
 }
 for (const trialEndsAt of [Date.now()-1,'invalid']) {
  const f = await fixture({viewOverrides:{trialEndsAt}});
  try { f.billing.open(); assert.equal(f.w.document.querySelector('.billing-trial').hidden,true); }
  finally { f.dom.window.close(); }
 }
 const f = await fixture();
 try { f.billing.open('redeem'); assert.equal(f.w.document.querySelector('.billing-trial'),null); }
 finally { f.dom.window.close(); }
});

test('trial platform choices save for Free without ending full access, and cancellation keeps the old pair',async()=>{
 const f=await fixture({viewOverrides:{platforms:['chatgpt','kimi']}});
 try{
  f.billing.open('platforms');assert.doesNotMatch(f.w.document.querySelector('.billing-copy').textContent,/试用已结束/);
  f.click('Kimi');f.click('Gemini');f.click('取消');assert.deepEqual(f.billing.getView().platforms,['chatgpt','kimi']);assert.equal(f.requests.some(r=>r.action==='platforms'),false);
  f.billing.open('platforms');assert.equal(f.w.document.querySelector('[data-platform=kimi]').getAttribute('aria-pressed'),'true');
  f.click('Kimi');f.click('Gemini');f.click('使用这两个平台');await tick();
  assert.deepEqual(f.billing.getView().platforms,['chatgpt','gemini']);assert.equal(f.billing.getView().fullAccess,true);assert.equal(f.billing.getView().tier,'trial');
  assert.equal(f.w.document.querySelector('.billing-page'),null);
 }finally{f.dom.window.close()}
});

test('replacing a free platform requires an explicit choice and successful save before enabling the target',async()=>{
 const f=await fixture({tier:'free',platformsFail:true,viewOverrides:{platforms:['chatgpt','kimi'],needsPlatformChoice:false}});
 try{
  f.billing.open('platform-access',{platform:'gemini'});assert.match(f.w.document.querySelector('.billing-title').textContent,/Gemini/);
  f.click('更换免费平台，启用 Gemini');assert.equal(f.w.document.querySelector('.billing-page').dataset.screen,'replace-platform');
  assert.equal(f.w.document.querySelector('.billing-body > .billing-action').disabled,true);
  const choose=()=>f.w.document.querySelector('[name=replace-platform][value=kimi]').click();choose();assert.equal(f.requests.some(r=>r.action==='platforms'),false);
  f.click('替换并启用 Gemini');await tick();assert.ok(f.w.document.querySelector('[role=alert]'));assert.deepEqual(f.billing.getView().platforms,['chatgpt','kimi']);assert.deepEqual(f.enabledPlatforms,[]);
  assert.equal(f.w.document.querySelector('[value=kimi]').checked,true);f.allowPlatformSave();f.click('替换并启用 Gemini');await tick();
  assert.deepEqual(f.billing.getView().platforms,['chatgpt','gemini']);assert.deepEqual(f.enabledPlatforms,['gemini']);assert.equal(f.w.document.querySelector('.billing-page'),null);
  assert.equal(f.requests.some(r=>r.action==='checkout'),false);
 }finally{f.dom.window.close()}
});

test('platform screens return to reading with Back or Escape, and Pro remains an explicit action',async()=>{
 for(const locale of ['zh','en']){
  const f=await fixture({tier:'free',locale,viewOverrides:{platforms:['chatgpt','kimi'],needsPlatformChoice:false}});
  try{
   f.billing.open('platforms');f.billing.back();assert.equal(f.w.document.querySelector('.billing-page'),null);
   f.billing.open('platform-access',{platform:'gemini'});f.w.document.querySelector('.billing-body .secondary-button').click();
   assert.equal(f.w.document.querySelector('.billing-page').dataset.screen,'upgrade');assert.equal(f.requests.some(r=>r.action==='checkout'),false);
   f.billing.close();f.billing.open('replace-platform',{platform:'gemini'});f.w.document.querySelector('input').click();f.click(locale==='zh'?'取消':'Cancel');assert.equal(f.requests.some(r=>r.action==='platforms'),false);
  }finally{f.dom.window.close()}
 }
});

test('license activation celebrates once with confetti and concise copy',async()=>{
 const f=await fixture({locale:'en'});try{f.billing.open('redeem');f.w.document.querySelector('input').value='POL-TEST';f.w.document.querySelector('form').dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true}));await tick();
  const page=f.w.document.querySelector('.billing-page');assert.equal(page.dataset.screen,'success');assert.match(page.querySelector('.billing-title').textContent,/Welcome to Polaris Pro/);assert.ok(page.querySelector('.billing-success-star'));assert.equal(page.querySelector('.billing-note'),null);
  const layer=f.w.document.querySelectorAll('.billing-confetti');assert.equal(layer.length,1);assert.equal(layer[0].getAttribute('aria-hidden'),'true');assert.ok(layer[0].children.length>0);
  f.billing.open('success');assert.equal(f.w.document.querySelectorAll('.billing-confetti').length,1);
  f.click('Start exploring');assert.equal(f.w.document.querySelector('.billing-page'),null)}finally{f.dom.window.close()}
});

test('license activation skips confetti when reduced motion is requested',async()=>{
 const f=await fixture();try{f.w.matchMedia=query=>({matches:query.includes('reduce')});f.billing.open('redeem');f.w.document.querySelector('input').value='POL-TEST';f.w.document.querySelector('form').dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true}));await tick();
  assert.equal(f.w.document.querySelector('.billing-page').dataset.screen,'success');assert.equal(f.w.document.querySelector('.billing-confetti'),null)}finally{f.dom.window.close()}
});

test('pro owners see the closing card first without the purchase heading copy',async()=>{
 const f=await fixture({tier:'pro',locale:'en'});try{f.billing.open();const body=f.w.document.querySelector('.billing-body');
  const title=body.querySelector('#billing-title');assert.equal(title.textContent,'Your Polaris Pro');assert.ok(title.classList.contains('billing-visually-hidden'));
  assert.equal(title.nextElementSibling,body.querySelector('.billing-closing'));assert.equal(body.querySelector(':scope > .billing-copy'),null);assert.equal(body.querySelector(':scope > .billing-note'),null);
  assert.equal(body.querySelectorAll('.billing-closing').length,1);assert.equal([...body.querySelectorAll('button')].filter(b=>b.textContent==='Return to Polaris').length,1);
  assert.ok(body.querySelector('.billing-closing').contains([...body.querySelectorAll('button')].find(b=>b.textContent==='Deactivate this browser')))}finally{f.dom.window.close()}
});

test('pro owners do not see redeem or trial guidance on the upgrade page',async()=>{
 for(const tier of ['pro','trial']){const f=await fixture({tier,locale:'en'});try{f.billing.open();const page=f.w.document.querySelector('.billing-page');const labels=[...page.querySelectorAll('button')].map(b=>b.textContent);const questions=[...page.querySelectorAll('summary')].map(n=>n.textContent);
  assert.equal(labels.includes('Already have a license?'),tier!=='pro',tier);assert.ok(labels.includes('Recover your license'),tier);assert.equal(questions.includes('What happens after my trial?'),tier!=='pro',tier);assert.ok(questions.includes('How many browsers can I activate?'),tier)}finally{f.dom.window.close()}}
});

async function slotFixture({tier='trial',view={},handle}={}){
 const dom=new JSDOM('<div id="settings"></div>',{url:'https://extension.test/sidepanel.html',pretendToBeVisual:true});const w=dom.window;w.scrollTo=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};
 const state={view:{...base,tier,fullAccess:true,activations:[],...view}};const requests=[];
 const chrome={runtime:{getURL:path=>`https://extension.test/${path}`,onMessage:{addListener(){}},async sendMessage(m){requests.push(m);const result=await handle?.(m,state);return result||{ok:true,view:state.view}}}};
 const billing=createSidepanelBilling({document:w.document,chrome,locale:'zh',onOpenPage:page=>w.document.body.append(page)});await billing.ready;billing.mountSettings(w.document.querySelector('#settings'));
 const find=label=>[...w.document.querySelectorAll('button')].find(n=>n.textContent===label);
 return {dom,w,billing,requests,state,find,submit(value){w.document.querySelector('input[name=license]').value=value;w.document.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}))}};
}
const slots=[{id:'act-work',browser:'Dia',os:'macOS',activatedAt:Date.now()-86400000,lastSeenAt:Date.now()-7200000},{id:'act-home',browser:'Dia',os:'macOS',activatedAt:Date.now()-172800000,lastSeenAt:Date.now()-259200000},{id:'act-friend',browser:'Edge',os:'Windows',activatedAt:Date.now()-3600000,lastSeenAt:null}];

test('redeem errors are specific, and a full license lets the user deactivate one browser and continue',async()=>{
 let released=false;
 const f=await slotFixture({handle(m,state){
  if(m.action==='redeem'&&m.licenseKey==='bad')return {ok:false,error:'invalid_license'};
  if(m.action==='redeem'&&m.licenseKey==='busy')return {ok:false,error:'rate_limited'};
  if(m.action==='redeem'&&!released)return {ok:false,error:'activation_limit_reached',activations:slots};
  if(m.action==='release'){released=true;return {ok:true,view:state.view};}
  if(m.action==='redeem'){state.view={...state.view,tier:'pro'};return {ok:true,view:state.view};}
 }});
 try{
  f.billing.open('redeem');
  f.submit('bad');await tick();assert.match(f.w.document.querySelector('[role=alert]').textContent,/许可证无效/);
  f.submit('busy');await tick();assert.match(f.w.document.querySelector('[role=alert]').textContent,/请求过于频繁/);
  f.submit('POL-KEY');await tick();
  assert.match(f.w.document.querySelector('.billing-full').textContent,/3 个浏览器名额已用完/);
  assert.deepEqual([...f.w.document.querySelectorAll('.billing-device-name')].map(n=>n.textContent),['Dia · macOS','Dia · macOS','Edge · Windows']);
  assert.equal(f.w.document.querySelector('input[name=license]').value,'POL-KEY','the entered license is kept');
  f.w.document.querySelectorAll('.billing-device-action')[1].click();
  assert.match(f.w.document.querySelector('dialog .billing-title').textContent,/停用 Dia · macOS？/);
  f.find('取消').click();assert.equal(f.w.document.querySelector('dialog'),null);
  assert.equal(f.requests.some(r=>r.action==='release'),false);
  f.w.document.querySelectorAll('.billing-device-action')[1].click();
  f.find('停用并激活本浏览器').click();await tick();await tick();
  assert.deepEqual(f.requests.find(r=>r.action==='release'),{type:'POLARIS_BILLING',action:'release',activationId:'act-home',licenseKey:'POL-KEY'});
  assert.equal(f.requests.filter(r=>r.action==='redeem').at(-1).licenseKey,'POL-KEY');
  assert.equal(f.w.document.querySelector('.billing-page').dataset.screen,'success');
 }finally{f.dom.window.close()}
});

test('a paid order that hits the limit offers the same browser list and retries the claim',async()=>{
 let released=false;
 const f=await slotFixture({handle(m,state){
  if(m.action==='purchase-status'&&!released)return {ok:false,error:'activation_limit_reached',activations:slots};
  if(m.action==='release'){released=true;return {ok:true,view:state.view};}
  if(m.action==='purchase-status'){state.view={...state.view,tier:'pro',hasPurchase:false};return {ok:true,view:state.view};}
 },view:{hasPurchase:true,purchaseStatus:'paid'}});
 try{
  f.billing.open('upgrade');f.find('重试激活').click();await tick();await tick();
  assert.match(f.w.document.querySelector('.billing-title').textContent,/付款已确认，浏览器名额已满/);
  f.w.document.querySelector('.billing-device-action').click();f.find('停用并激活本浏览器').click();await tick();await tick();await tick();
  const release=f.requests.find(r=>r.action==='release');
  assert.equal(release.activationId,'act-work');assert.equal(release.licenseKey,undefined,'the purchase proves the license');
  assert.equal(f.w.document.querySelector('.billing-page').dataset.screen,'success');
 }finally{f.dom.window.close()}
});

test('settings list the active browsers and remove another one without leaving Pro',async()=>{
 const f=await slotFixture({tier:'pro',handle(m,state){if(m.action==='deactivate'){state.view={...state.view,activations:state.view.activations.filter(item=>item.id!==m.activationId)};return {ok:true,view:state.view};}},view:{activations:[{...slots[0],current:true},slots[2]]}});
 try{
  const settings=f.w.document.querySelector('#settings');
  assert.match(settings.textContent,/已激活的浏览器/);assert.match(settings.textContent,/最多 3 个浏览器/);
  assert.match(settings.querySelector('.billing-device-tag').textContent,/本浏览器/);
  settings.querySelectorAll('.billing-device-action')[1].click();
  assert.match(f.w.document.querySelector('dialog .billing-copy').textContent,/下次联网时生效/);
  f.find('确认停用').click();await tick();
  assert.deepEqual(f.requests.find(r=>r.action==='deactivate'),{type:'POLARIS_BILLING',action:'deactivate',activationId:'act-friend'});
  f.billing.mountSettings(settings);
  assert.equal(settings.querySelectorAll('.billing-device').length,1);
  settings.querySelector('.billing-device-action').click();
  assert.match(f.w.document.querySelector('dialog .billing-title').textContent,/停用本浏览器？/);
 }finally{f.dom.window.close()}
});

test('a browser removed elsewhere explains why it left Pro',async()=>{
 const f=await slotFixture({tier:'free',view:{remoteDeactivated:true}});
 try{assert.match(f.w.document.querySelector('#settings').textContent,/本浏览器已在另一个浏览器中停用/)}finally{f.dom.window.close()}
});

test('the feature comparison matches the website plans in both languages',async()=>{
 for(const [locale,rows] of [['zh',['同时启用的平台','目录跳转','长对话模式','大纲导出 Markdown / HTML','对话只留在本机，不会上传','深浅色模式与自定义设置','激活的浏览器']],['en',['Active platforms','Table of contents','Long conversation mode','Outline export to Markdown / HTML','Conversations stay on your device','Light and dark mode, adjustable settings','Activated browsers']]]){
  const f=await fixture({locale});
  try{f.billing.open();const table=f.w.document.querySelector('.billing-comparison');
   assert.deepEqual([...table.querySelectorAll('tbody th')].map(n=>n.textContent),rows);
   assert.deepEqual([...table.querySelectorAll('tbody tr:last-child td')].map(n=>n.textContent),locale==='zh'?['无需激活','最多 3 个']:['No activation','Up to 3']);
  }finally{f.dom.window.close()}
 }
});
