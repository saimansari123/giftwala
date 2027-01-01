import {schemas,parseTable,csvText} from './bulk-seo.mjs';
const download=(name,data,type='text/csv;charset=utf-8')=>{
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
};
const root=document.querySelector('[data-section="seo-settings"]');
const dialog=document.createElement('dialog');dialog.style.cssText='width:min(960px,96vw);max-height:90vh;overflow:auto;padding:22px;border-radius:14px';
dialog.innerHTML=`<h2>Import SEO CSV</h2><p>Choose a type, download its template or current export, then preview before applying.</p>
<label>Import type <select id="bulkType" class="input"><option value="categories">Categories</option><option value="products">Products</option><option value="pages">Pages</option></select></label>
<p><button class="btn" id="bulkTemplate">Download template</button> <button class="btn" id="bulkExport">Download current export</button>
<label><input type="checkbox" id="bulkBom" checked> UTF-8 BOM for Excel</label></p>
<label>CSV file, maximum 1 MB / 300 rows <input id="bulkFile" type="file" accept=".csv,text/csv"></label>
<p>Use | between list values. Specifications use Key: Value|Key: Value. FAQs use a JSON array of q/a objects.</p>
<label><input type="checkbox" id="bulkOverwrite"> Overwrite existing fields (default only fills empty fields)</label><br>
<label><input type="checkbox" id="bulkSlug"> Allow slug changes with 301 redirects</label><br>
<label><input type="checkbox" id="bulkClear"> Confirm __CLEAR__ values in preview</label>
<p><button class="btn" id="bulkPreview">Dry-run preview</button> <button class="btn primary" id="bulkApply" disabled>Apply import</button>
<button class="btn" id="bulkErrors" disabled>Download error report</button></p>
<p id="bulkMessage" role="status"></p><div id="bulkResult" style="max-height:340px;overflow:auto"></div>
<hr><h3>Import history</h3><button class="btn" id="bulkHistory">Refresh history</button><div id="bulkLogs"></div>
<p><button class="btn" id="bulkClose">Close</button></p>`;
document.body.append(dialog);
const el=id=>dialog.querySelector('#'+id);
let table=null,preview=null,filename='',choices={},lastOptions='';
const opts=()=>({overwrite:el('bulkOverwrite').checked,allowSlug:el('bulkSlug').checked,allowClear:el('bulkClear').checked,matches:choices});
const message=t=>el('bulkMessage').textContent=t;
function invalidate(){preview=null;el('bulkApply').disabled=true;el('bulkErrors').disabled=true;el('bulkResult').replaceChildren();}
function button(text,fn){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;b.onclick=fn;return b;}
function text(tag,value){const n=document.createElement(tag);n.textContent=value;return n;}
async function request(action,extra={}){
 return api('/api/admin/bulk-seo',{method:'POST',auth:true,body:{action,type:el('bulkType').value,table,filename,...opts(),...extra}});
}
el('bulkFile').onchange=async e=>{
 invalidate();table=null;choices={};const file=e.target.files[0];if(!file)return;
 try{if(!/\.csv$/i.test(file.name)||file.size>1048576)throw Error('Choose a CSV smaller than 1 MB');
  table=parseTable(await file.text());filename=file.name;if(table.rows.length>300)throw Error('Maximum 300 rows');message('File loaded. Run dry-run preview.');
 }catch(err){table=null;message(err.message);}
};
el('bulkType').onchange=()=>{table=null;choices={};el('bulkFile').value='';invalidate();message('');};
for(const id of ['bulkOverwrite','bulkSlug','bulkClear'])el(id).onchange=()=>{choices={};invalidate();message('Run preview again.');};
el('bulkTemplate').onclick=()=>{const t=el('bulkType').value;download('GiftWALA_'+t+'_template.csv',csvText(schemas[t],[],el('bulkBom').checked));};
el('bulkExport').onclick=async()=>{try{const t=el('bulkType').value,d=await api('/api/admin/bulk-seo?action=export&type='+t,{auth:true});
 download('GiftWALA_'+t+'_current.csv',csvText(d.headers,d.rows,el('bulkBom').checked));}catch(e){message(e.message);}};
el('bulkPreview').onclick=async()=>{
 if(!table){message('Select a CSV file first.');return;}
 invalidate();message('Preparing preview…');
 try{
  preview=await request('preview');lastOptions=JSON.stringify(opts());
  const c=preview.counts;message('Total '+c.total+' · Matched '+c.matched+' · Unmatched '+c.unmatched+' · Errors '+c.errors+' · Warnings '+c.warnings+' · Changes '+c.changes);
  const out=el('bulkResult');
  for(const r of preview.rows){
   const row=document.createElement('details');row.append(text('summary','Row '+r.row+' · '+r.name+' · '+r.diff.length+' changes'));
   for(const e of r.errors)row.append(text('p','Error: '+e));
   for(const w of r.warnings)row.append(text('p','Warning: '+w));
   if(!r.matched&&el('bulkSlug').checked&&el('bulkType').value!=='products'){
    const select=document.createElement('select');select.add(new Option('Select current slug',''));
    for(const x of preview.choices)select.add(new Option(x.slug+' · '+x.name,x.slug));
    select.value=choices[r.row]||'';select.onchange=()=>{choices[r.row]=select.value;preview=null;el('bulkApply').disabled=true;message('Run preview again to use the selected match.');};row.append(select);
   }
   for(const d of r.diff)row.append(text('p',d.field+'\nOld: '+d.old+'\nNew: '+d.value));
   out.append(row);
  }
  el('bulkApply').disabled=!!c.errors||!c.changes;el('bulkErrors').disabled=!c.errors&&!c.warnings;
 }catch(e){message(e.message);}
};
el('bulkErrors').onclick=()=>{if(!preview)return;const rows=preview.rows.filter(r=>r.errors.length||r.warnings.length).map(r=>({row:r.row,record:r.name,errors:r.errors.join(' | '),warnings:r.warnings.join(' | ')}));
 download('GiftWALA_import_report.csv',csvText(['row','record','errors','warnings'],rows));};
el('bulkApply').onclick=async()=>{
 if(!preview||lastOptions!==JSON.stringify(opts()))return;
 if(!confirm('Apply the previewed SEO changes? A backup will be saved first.'))return;
 el('bulkApply').disabled=true;message('Applying batch…');
 try{const r=await request('apply',{confirm:true,fingerprint:preview.fingerprint});message('Import completed. '+r.updated+' records updated.');preview=null;await history();}
 catch(e){message(e.message);preview=null;}
};
async function history(){
 const target=el('bulkLogs');target.replaceChildren();
 try{const logs=await api('/api/admin/bulk-seo?action=history',{auth:true});
  if(!logs.length)target.append(text('p','No imports yet.'));
  for(const log of logs){
   const row=document.createElement('p');row.append(text('span',log.date+' · '+log.admin+' · '+log.file+' · '+log.type+' · '+log.updated+' updated '));
   row.append(button('Backup',async()=>{try{const data=await api('/api/admin/bulk-seo?action=backup&id='+encodeURIComponent(log.id),{auth:true});download('GiftWALA_backup_'+log.id+'.json',JSON.stringify(data,null,2),'application/json');}catch(e){message(e.message);}}));
   if(!log.restored)row.append(button('Restore',async()=>{if(!confirm('Restore this import backup?'))return;try{await api('/api/admin/bulk-seo',{method:'POST',auth:true,body:{action:'restore',id:log.id}});message('Backup restored.');await history();}catch(e){message(e.message);}}));
   target.append(row);
  }
 }catch(e){target.append(text('p',e.message));}
}
el('bulkHistory').onclick=history;el('bulkClose').onclick=()=>dialog.close();
function open(type){if(type){el('bulkType').value=type;el('bulkType').onchange();}dialog.showModal();history();}
for(const id of ['importSeoCsv','exportSeoCsv'])document.getElementById(id)?.addEventListener('click',()=>open('products'));
if(root){const b=button('Import SEO CSV',()=>open());root.prepend(b);}
