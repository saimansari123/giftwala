import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../src/worker.js';

const product = {id:'p1',sku:'GW-1',name:'Silver Frame',category:'Frames',description:'A personalised frame',price:2500,sale_price:1999,stock:4,image_url:'/frame.webp',card_image_url:''};
const settings = [
  {key:'seo:product:p1',value:JSON.stringify({slug:'silver-frame',seo_title:'Silver Frame | GiftWALA',meta_description:'A silver frame',previous_slugs:['old-frame'],faqs:'Size? | 8 x 10 inches'})},
  {key:'seo:category:Frames',value:JSON.stringify({slug:'photo-frames',seo_title:'Photo Frames',intro:'Browse frames'})}
];
function environment(){
  const DB = {prepare(sql){
    let args=[];
    const statement = {bind(...v){args=v;return statement;},async all(){
      if(sql.includes('seo:product:%')) return {results:settings.filter(r=>r.key.startsWith('seo:product:'))};
      if(sql.includes('seo:category:%')) return {results:settings.filter(r=>r.key.startsWith('seo:category:'))};
      if(sql.includes('SELECT id,sku,name FROM products')) return {results:[product]};
      if(sql.includes('SELECT DISTINCT TRIM(category)')) return {results:[{name:'Frames'}]};
      if(sql.includes('FROM products')) return {results:[product]};
      return {results:[]};
    },async first(){
      if(sql.includes('FROM builder_settings')) return settings.find(r=>r.key===args[0]) || null;
      if(sql.includes('FROM products')) return product;
      return null;
    }};
    return statement;
  }};
  return {DB,ASSETS:{async fetch(req){
    const path=new URL(req.url).pathname;
    const file=path==='/product'?'product.html':'all-shop.html';
    return new Response(await readFile(new URL('../'+file,import.meta.url),'utf8'),{headers:{'content-type':'text/html'}});
  }}};
}
const get = path => worker.fetch(new Request('https://giftwalapk.store'+path),environment());
test('legacy product redirects to clean URL',async()=>{
  const r=await get('/product.html?id=GW-1');
  assert.equal(r.status,301);
  assert.equal(r.headers.get('location'),'https://giftwalapk.store/product/silver-frame');
});
test('product HTML includes editable SEO, content, schema and SKU',async()=>{
  const r=await get('/product/silver-frame');const html=await r.text();
  assert.equal(r.status,200);
  assert.match(html,/<title>Silver Frame \| GiftWALA<\/title>/);
  assert.match(html,/rel="canonical" href="https:\/\/giftwalapk.store\/product\/silver-frame"/);
  assert.match(html,/A personalised frame/);
  assert.match(html,/"priceCurrency":"PKR"/);
  assert.match(html,/GW_PRODUCT_SKU="GW-1"/);
  assert.match(html,/Frequently asked questions/);
});
test('previous product slug redirects',async()=>{
  const r=await get('/product/old-frame');assert.equal(r.status,301);
  assert.match(r.headers.get('location'),/\/product\/silver-frame$/);
});
test('category uses custom slug and SEO',async()=>{
  const r=await get('/category/photo-frames');const html=await r.text();
  assert.equal(r.status,200);assert.match(html,/<title>Photo Frames<\/title>/);assert.match(html,/Browse frames/);
  const old=await get('/category/frames');assert.equal(old.status,404);
});
test('sitemap uses canonical slugs',async()=>{
  const r=await get('/sitemap.xml');const xml=await r.text();
  assert.match(xml,/\/product\/silver-frame/);assert.match(xml,/\/category\/photo-frames/);
  assert.doesNotMatch(xml,/product.html\?id=/);
});
