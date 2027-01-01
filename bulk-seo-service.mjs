import {schemas,exportRow,planImport,publicPlan} from './bulk-seo.mjs';
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json;charset=utf-8','cache-control':'no-store'}});
const historyPrefix='bulkseo:history:';
const recordKey=(type,id)=>'seo:'+({categories:'category',products:'product',pages:'page'}[type])+':'+id;
const historyKey=id=>historyPrefix+id;
const statement=(db,key,value)=>db.prepare('INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(key,value);
export async function handleBulkSeo(req,env,loadRecords){
 const url=new URL(req.url);
 try{
  if(req.method==='GET'&&url.searchParams.get('action')==='history'){
   const {results=[]}=await env.DB.prepare("SELECT value FROM builder_settings WHERE key LIKE 'bulkseo:history:%'").all();
   return response(results.map(x=>{const {backup,...summary}=JSON.parse(x.value);return summary;}).sort((a,b)=>b.date.localeCompare(a.date)));
  }
  if(req.method==='GET'&&url.searchParams.get('action')==='backup'){
   const row=await env.DB.prepare('SELECT value FROM builder_settings WHERE key=?').bind(historyKey(url.searchParams.get('id'))).first();
   return row?response(JSON.parse(row.value)):response({message:'Import not found'},404);
  }
  if(req.method==='GET'&&url.searchParams.get('action')==='export'){
   const type=url.searchParams.get('type');if(!schemas[type])return response({message:'Unknown type'},400);
   const records=await loadRecords(type);return response({headers:schemas[type],rows:records.map(r=>exportRow(type,r))});
  }
  if(req.method!=='POST')return response({message:'Unsupported request'},405);
  const input=await req.json(),type=input.type;
  if(input.action==='restore'){
   const row=await env.DB.prepare('SELECT value FROM builder_settings WHERE key=?').bind(historyKey(input.id)).first();
   if(!row)return response({message:'Import not found'},404);
   const log=JSON.parse(row.value);if(log.restored)return response({message:'Already restored'},409);
   for(const b of log.backup){
    const current=await env.DB.prepare('SELECT value FROM builder_settings WHERE key=?').bind(b.key).first();
    if((current?.value||'{}')!==b.after)return response({message:'A record changed after import. Restore stopped.'},409);
   }
   log.restored=new Date().toISOString();
   const guard=env.DB.prepare(`UPDATE builder_settings SET value=CASE WHEN NOT EXISTS (
     SELECT 1 FROM json_each(?) b LEFT JOIN builder_settings s ON s.key=json_extract(b.value,'$.key')
     WHERE s.value IS NULL OR json(s.value)<>json(json_extract(b.value,'$.after'))
   ) THEN ? ELSE NULL END WHERE key=?`).bind(JSON.stringify(log.backup),JSON.stringify(log),historyKey(input.id));
   await env.DB.batch([guard,...log.backup.map(b=>statement(env.DB,b.key,b.before))]);
   return response({ok:true,restored:log.backup.length});
  }
  if(!schemas[type]||!['preview','apply'].includes(input.action))return response({message:'Invalid import type or action'},400);
  const table=input.table;
  if(!Array.isArray(table?.headers)||!Array.isArray(table.rows)||!table.rows.length||table.rows.length>300||
     JSON.stringify(table).length>1100000||new Set(table.headers).size!==table.headers.length)
   return response({message:'Use 1–300 rows and at most 1 MB of CSV data'},400);
  const options={overwrite:input.overwrite===true,allowSlug:input.allowSlug===true,allowClear:input.allowClear===true,matches:input.matches||{}};
  const records=await loadRecords(type);
  const plan=planImport(type,table,records,options),visible=publicPlan(plan);
  const counts={total:plan.length,matched:plan.filter(r=>r.matched).length,unmatched:plan.filter(r=>!r.matched).length,
    errors:plan.filter(r=>r.errors.length).length,warnings:plan.filter(r=>r.warnings.length).length,changes:plan.filter(r=>r.diff.length&&!r.errors.length).length};
  const fingerprint=JSON.stringify(visible);
  if(input.action==='preview')return response({counts,rows:visible,choices:options.allowSlug?records.map(r=>({slug:r.slug,name:r.name})):[],fingerprint});
  if(input.confirm!==true||input.fingerprint!==fingerprint)return response({message:'Preview is out of date. Run a fresh preview.'},409);
  if(counts.errors)return response({message:'Resolve all row errors before applying'},400);
  const changed=plan.filter(r=>r.diff.length),backup=changed.map(r=>{
   const original=records.find(x=>x.id===r.id);
   return {key:recordKey(type,r.id),before:JSON.stringify(original.storedMeta||{}),after:JSON.stringify(r.next)};
  });
  if(!backup.length)return response({message:'No changes to apply'},400);
  if(JSON.stringify(backup).length>1000000)return response({message:'Backup too large. Split the import into smaller batches.'},400);
  const id=crypto.randomUUID(),log={id,date:new Date().toISOString(),admin:env.ADMIN_EMAIL||'owner',file:String(input.filename||'import.csv').slice(0,160),
    type,matched:counts.matched,updated:backup.length,skipped:counts.total-backup.length,errors:counts.errors,backup};
  // The first statement makes the batch fail if any record changed since preview.
  const guard=env.DB.prepare(`INSERT INTO builder_settings (key,value)
    VALUES (?,CASE WHEN NOT EXISTS (
      SELECT 1 FROM json_each(?) b LEFT JOIN builder_settings s ON s.key=json_extract(b.value,'$.key')
      WHERE json(COALESCE(s.value,'{}'))<>json(json_extract(b.value,'$.before'))
    ) THEN ? ELSE NULL END)`).bind(historyKey(id),JSON.stringify(backup),JSON.stringify(log));
  await env.DB.batch([guard,...backup.map(b=>statement(env.DB,b.key,b.after))]);
  return response({ok:true,id,updated:backup.length});
 }catch(e){return response({message:String(e.message||'Import failed')},400);}
}
