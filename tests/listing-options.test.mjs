import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeListingOptions,resolveListingSelection} from '../listing-options.mjs';
import {parseCsv} from '../seo-csv.mjs';
test('CSV supports quoted commas, newlines and BOM',()=>{
  assert.deepEqual(parseCsv('\uFEFFsku,description\r\nABC,"hello,\nworld"'),[{sku:'ABC',description:'hello,\nworld'}]);
  assert.throws(()=>parseCsv('name\nGift'));
  assert.throws(()=>parseCsv('sku,description\nABC,"unfinished'));
});
test('variant and personalisation prices are determined from configuration',()=>{
  const cfg=normalizeListingOptions({enabled:true,variants:[{id:'v1',sku:'RED',price:1999,stock:3}],
    fields:[{key:'name',type:'text',label:'Name',required:true,extraPrice:100}]});
  const result=resolveListingSelection(cfg,'v1',{name:'Ayesha'});
  assert.equal(result.variant.price,1999);assert.equal(result.extra,100);
  assert.equal(result.personalisation.name.value,'Ayesha');
  assert.throws(()=>resolveListingSelection(cfg,'missing',{name:'A'}));
  assert.throws(()=>resolveListingSelection(cfg,'v1',{}));
});
test('reject duplicate variants and invalid choices',()=>{
  assert.throws(()=>normalizeListingOptions({variants:[{sku:'A',price:1,stock:1},{sku:'A',price:1,stock:1}]}));
  const cfg=normalizeListingOptions({enabled:true,fields:[{key:'font',type:'font',label:'Font',choices:'Serif,Sans'}]});
  assert.throws(()=>resolveListingSelection(cfg,'',{font:'Other'}));
});
