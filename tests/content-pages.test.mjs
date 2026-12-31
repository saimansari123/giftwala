import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../src/worker.js';

const page = {title:'Birthday Gifts',slug:'birthday-ideas',status:'published',content:'## Gift ideas\n\nChoose a personalised gift.',faqs:'Delivery? | Nationwide.'};
function env(meta=page){
 const settings=[{key:'seo:page:birthday-gifts-pakistan.html',value:JSON.stringify(meta)}];
 const DB={prepare(sql){let args=[];const q={bind(...v){args=v;return q;},async all(){
  return {results:sql.includes("seo:page:%")?settings:[]};
 },async first(){return settings.find(r=>r.key===args[0])||null;}};return q;}};
 return {DB,ASSETS:{async fetch(){return new Response('<html><head><title>Original</title><meta name="description" content="Original"></head><body><main>Original</main></body></html>');}}};
}
const get=(path,meta)=>worker.fetch(new Request('https://giftwalapk.store'+path),env(meta));
test('edited landing page renders content and FAQ schema',async()=>{
 const r=await get('/pages/birthday-ideas');const html=await r.text();
 assert.equal(r.status,200);assert.match(html,/<h1>Birthday Gifts<\/h1>/);
 assert.match(html,/<h2>Gift ideas<\/h2>/);assert.match(html,/FAQPage/);
 assert.match(html,/canonical" href="https:\/\/giftwalapk.store\/pages\/birthday-ideas"/);
});
test('original URL redirects and drafts are excluded',async()=>{
 const r=await get('/birthday-gifts-pakistan.html');assert.equal(r.status,301);
 const draft=await get('/pages/birthday-ideas',{...page,status:'draft'});assert.equal(draft.status,404);
 const xml=await (await get('/sitemap.xml',{...page,status:'draft'})).text();
 assert.doesNotMatch(xml,/birthday-ideas/);
});
test('legacy sitemap redirects',async()=>{
 const r=await get('/sitemap-live.xml');assert.equal(r.status,301);
 assert.equal(r.headers.get('location'),'https://giftwalapk.store/sitemap.xml');
});
