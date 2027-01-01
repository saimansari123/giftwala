import test from 'node:test';
import assert from 'node:assert/strict';
import {schemas,parseTable,csvText,exportRow,planImport} from '../bulk-seo.mjs';
const cats=Array.from({length:13},(_,i)=>({id:'c'+i,name:i===0?'Hoodies':'Category '+i,slug:i===0?'hoodies':'category-'+i,meta:i===0?{description:'Existing description'}:{}}));
test('13 categories preview without changing existing content and Unicode round trips',()=>{
 const rows=cats.map(c=>({category_slug:c.slug,description:'Reviewed تحفے',seo_title:c.name+' | GiftWALA'}));
 const table=parseTable(csvText(schemas.categories,rows));
 const plan=planImport('categories',table,cats);
 assert.equal(plan.filter(r=>r.matched&&!r.errors.length).length,13);
 assert.equal(plan[0].next.description,'Existing description');
 assert.deepEqual(cats[1].meta,{});
 const row=exportRow('categories',{...cats[1],meta:plan[1].next});
 assert.equal(parseTable(csvText(schemas.categories,[row])).rows[0].description,'Reviewed تحفے');
});
test('SKU matching, clear confirmation, invalid FAQ and duplicates',()=>{
 const products=[{id:'p1',sku:'SKU1',slug:'gift-one',name:'Gift',meta:{seo_title:'Old'}}];
 const table=parseTable(csvText(['sku','seo_title','faqs_json'],[
  {sku:'SKU1',seo_title:'__CLEAR__',faqs_json:'{bad'},
  {sku:'SKU1',seo_title:'Other'},{sku:'missing'}]));
 const plan=planImport('products',table,products);
 assert.ok(plan[0].errors.length>=2);assert.ok(plan[1].errors.length);assert.ok(!plan[2].matched);
 const clear=planImport('products',parseTable('sku,seo_title\nSKU1,__CLEAR__'),products,{allowClear:true});
 assert.equal(clear[0].next.seo_title,'');
});
test('page slug and explicit product slug change preserve old redirects',()=>{
 const pages=[{id:'about.html',slug:'about',name:'About',meta:{}}];
 assert.equal(planImport('pages',parseTable('page_slug,seo_title\nabout,About GiftWALA'),pages)[0].next.seo_title,'About GiftWALA');
 const p=[{id:'p1',sku:'A',slug:'old',name:'A',meta:{}}],table=parseTable('sku,product_slug\nA,new');
 assert.equal(planImport('products',table,p)[0].next.slug,undefined);
 assert.deepEqual(planImport('products',table,p,{allowSlug:true})[0].next.previous_slugs,['old']);
});
test('unknown columns and malformed CSV rejected',()=>{
 assert.throws(()=>planImport('categories',parseTable('category_slug,price\nhoodies,3'),cats));
 assert.throws(()=>parseTable('sku,seo_title\nA,"unfinished'));
});
