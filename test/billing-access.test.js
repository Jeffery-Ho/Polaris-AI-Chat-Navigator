import test from 'node:test';
import assert from 'node:assert/strict';
import {billingAllowsIndex,billingAllowsPlatform} from '../src/billing-access.js';

test('initialized free access auto-allows until 2 platforms are bound and supports daily long-chat trial',()=>{
 const freeEmpty={available:true,fullAccess:false,platforms:[]};
 assert.equal(billingAllowsPlatform(freeEmpty,'gemini'),true);
 assert.equal(billingAllowsIndex(freeEmpty),false);
 assert.equal(billingAllowsIndex(freeEmpty,true),true);
 const freeOne={available:true,fullAccess:false,platforms:['chatgpt']};
 assert.equal(billingAllowsPlatform(freeOne,'gemini'),true);
 const free={available:true,fullAccess:false,platforms:['chatgpt','claude']};
 assert.equal(billingAllowsIndex(free),false);
 assert.equal(billingAllowsIndex(free,true),true);
 assert.equal(billingAllowsPlatform(free,'chatgpt'),true);
 assert.equal(billingAllowsPlatform(free,'gemini'),false);
 for(const tier of ['trial','pro']){assert.equal(billingAllowsIndex({...free,tier,fullAccess:true}),true);assert.equal(billingAllowsPlatform({...free,tier,fullAccess:true},'gemini'),true)}
 assert.equal(billingAllowsIndex(null),true);assert.equal(billingAllowsPlatform({available:false},'gemini'),true);
});
