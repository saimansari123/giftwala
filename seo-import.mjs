import {parseCsv} from './seo-csv.mjs';
const button=document.getElementById('importSeoCsv');
button?.addEventListener('click',()=>document.getElementById('seoCsvFile').click());
document.getElementById('seoCsvFile')?.addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    const rows=parseCsv(await file.text());
    if(!rows.length || rows.length>500)throw Error('Import 1–500 rows at a time');
    const seen=new Set(),jobs=[];
    for(const row of rows){
      const p=state.products.find(p=>p.sku===row.sku);
      if(!p || seen.has(row.sku))throw Error('Unknown or duplicate SKU: '+row.sku);
      seen.add(row.sku);
      for(const key of ['price','stock'])if(row[key]!==undefined && row[key]!=='' &&
        (!Number.isFinite(Number(row[key])) || Number(row[key])<0 || (key==='stock' && !Number.isInteger(Number(row[key])))))
        throw Error('Invalid '+key+' for '+row.sku);
      jobs.push({row,p});
    }
    if(!confirm('Import updates for '+jobs.length+' existing products? Non-empty CSV values will overwrite matching fields.'))return;
    let done=0;
    for(const {row,p} of jobs){
      const listing={};
      for(const key of ['name','description','price','stock'])if(row[key]!==undefined && row[key]!=='')
        listing[key]=['price','stock'].includes(key)?Number(row[key]):row[key];
      if(Object.keys(listing).length)await api('/api/products/'+encodeURIComponent(p.id),{method:'PATCH',body:listing,auth:true});
      const seo={};
      for(const key of ['slug','seo_title','meta_description','tags','alt_text','short_description'])
        if(row[key])seo[key]=row[key];
      if(Object.keys(seo).length)await api('/api/admin/seo-fields',{method:'PATCH',body:{type:'product',id:p.id,...seo},auth:true});
      done++;
    }
    await loadAll();toast('Imported '+done+' products');
  }catch(err){toast('Import stopped: '+err.message+'. Earlier rows may have been saved.',true);await loadAll();}
});
