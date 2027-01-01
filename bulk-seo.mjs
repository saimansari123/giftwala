export const schemas={
 categories:'category_slug,category_name,seo_title,meta_description,description,intro_content,keywords,og_title,og_description,og_image,hero_image_alt,index_status,publish_status,faqs_json'.split(','),
 products:'sku,product_slug,product_name,seo_title,meta_description,focus_keyword,canonical_url,og_title,og_description,og_image,image_alt_text,short_description,highlights,specifications,whats_in_the_box,delivery_returns_note,personalisation_instructions,faqs_json,related_skus,occasion_tags,recipient_tags,index_status,publish_status'.split(','),
 pages:'page_slug,page_title,seo_title,meta_description,intro_content,body_content,hero_image_alt,og_title,og_description,og_image,featured_skus,faqs_json,index_status,publish_status'.split(',')
};
const maps={
 categories:{seo_title:'seo_title',meta_description:'meta_description',description:'description',intro_content:'intro',keywords:'tags',og_title:'og_title',og_description:'og_description',og_image:'og_image',hero_image_alt:'banner_alt',index_status:'index_status',publish_status:'status',faqs_json:'faqs'},
 products:{seo_title:'seo_title',meta_description:'meta_description',focus_keyword:'focus_keyword',canonical_url:'canonical_url',og_title:'og_title',og_description:'og_description',og_image:'og_image',image_alt_text:'alt_text',short_description:'short_description',highlights:'key_features',specifications:'specifications',whats_in_the_box:'whats_in_the_box',delivery_returns_note:'delivery_returns_note',personalisation_instructions:'personalisation_instructions',faqs_json:'faqs',related_skus:'related_products',occasion_tags:'occasions',recipient_tags:'recipient',index_status:'index_status',publish_status:'status'},
 pages:{seo_title:'seo_title',meta_description:'meta_description',intro_content:'intro_content',body_content:'content',hero_image_alt:'hero_alt',og_title:'og_title',og_description:'og_description',og_image:'og_image',featured_skus:'products',faqs_json:'faqs',index_status:'index_status',publish_status:'status'}
};
const pipes=new Set(['highlights','specifications','related_skus','occasion_tags','recipient_tags','featured_skus']);
const comma=new Set(['related_skus','featured_skus','occasion_tags','recipient_tags']);
const clean=v=>String(v??'').trim();
export function parseTable(text){
 text=String(text).replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false,closed=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"'){quoted=false;closed=true;}else cell+=c;}
  else if(c==='"'&&!cell&&!closed)quoted=true;
  else if(c===','){row.push(cell);cell='';closed=false;}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x!==''))rows.push(row);row=[];cell='';closed=false;}
  else {if(closed)throw Error('Unexpected character after quoted field');cell+=c;}
 }
 if(quoted)throw Error('Unclosed CSV quotation');row.push(cell);if(row.some(x=>x!==''))rows.push(row);
 const headers=(rows.shift()||[]).map(clean);
 if(!headers.length||new Set(headers).size!==headers.length)throw Error('Missing or duplicate headers');
 if(rows.some(r=>r.length!==headers.length))throw Error('CSV row has incorrect number of columns');
 return {headers,rows:rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,clean(r[i])])) )};
}
export function csvText(headers,rows,bom=true){
 const q=v=>{const s=String(v??'');return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
 return (bom?'\uFEFF':'')+[headers.map(q).join(','),...rows.map(r=>headers.map(h=>q(r[h])).join(','))].join('\r\n')+'\r\n';
}
export function exportRow(type,r){
 const m=r.meta||{},out={};
 if(type==='categories'){out.category_slug=r.slug;out.category_name=r.name;}
 if(type==='products'){out.sku=r.sku;out.product_slug=r.slug;out.product_name=r.name;}
 if(type==='pages'){out.page_slug=r.slug;out.page_title=r.name;}
 for(const [col,key] of Object.entries(maps[type])){
  let v=clean(m[key]);
  if(col==='faqs_json'&&v){try{JSON.parse(v); }catch{v=JSON.stringify(v.split('\n').map(l=>{const i=l.indexOf('|');return i<0?null:{q:clean(l.slice(0,i)),a:clean(l.slice(i+1))};}).filter(x=>x?.q&&x.a));}}
  if(pipes.has(col)){v=v.split(comma.has(col)||col==='keywords'?/,/:/\n/).map(clean).filter(Boolean).join('|');}
  out[col]=v|| (col==='index_status'?'index':col==='publish_status'?'published':'');
 }
 return out;
}
export function planImport(type,table,records,options={}){
 if(!schemas[type])throw Error('Unknown import type');
 const unknown=table.headers.filter(h=>!schemas[type].includes(h));
 if(unknown.length)throw Error('Unknown columns: '+unknown.join(', '));
 const key=type==='products'?'sku':type==='categories'?'category_slug':'page_slug';
 if(!table.headers.includes(key)&&!(type==='products'&&table.headers.includes('product_slug')))throw Error('Missing match column');
 const seen=new Set(),used=new Set(),result=[],bySku=new Map(records.map(r=>[r.sku,r])),bySlug=new Map(records.map(r=>[r.slug,r]));
 for(let i=0;i<table.rows.length;i++){
  const row=table.rows[i],errors=[],warnings=[],diff=[];
  const matchKey=clean(row[key])||(type==='products'?clean(row.product_slug):'');
  if(!matchKey)errors.push('Missing match key');
  if(seen.has(matchKey))errors.push('Duplicate match key');seen.add(matchKey);
  const mapped=options.allowSlug?bySlug.get(options.matches?.[i+2]):null;
  const record=type==='products'?(bySku.get(row.sku)||bySlug.get(row.product_slug)):(bySlug.get(row[key])||mapped);
  if(!record)errors.push('No matching record');
  if(record&&used.has(record.id))errors.push('Record matched more than once');
  if(record)used.add(record.id);
  const next={...(record?.meta||{})};
  if(record)for(const [col,field] of Object.entries(maps[type])){
   const raw=clean(row[col]);if(!raw)continue;
   let value=raw;
   if(raw==='__CLEAR__'){
    if(!options.allowClear){errors.push(col+': clearing requires confirmation');continue;}
    if(['index_status','publish_status'].includes(col)){errors.push(col+': cannot clear status');continue;}
    value='';
   }else if(col==='index_status'&&!['index','noindex'].includes(raw)||col==='publish_status'&&!['published','draft'].includes(raw)){
    errors.push(col+': invalid status');continue;
   }else if(col==='faqs_json'){
    try{const a=JSON.parse(raw);if(!Array.isArray(a)||a.some(x=>!x||typeof x.q!=='string'||!clean(x.q)||typeof x.a!=='string'||!clean(x.a)))throw Error();value=JSON.stringify(a.map(x=>({q:clean(x.q),a:clean(x.a)})));}
    catch{errors.push('faqs_json: expected array of q/a objects');continue;}
   }else if(pipes.has(col)){
    const parts=raw.split('|').map(clean).filter(Boolean);
    if(col==='specifications'&&parts.some(x=>!x.includes(':'))){errors.push('specifications: use Key: Value');continue;}
    value=parts.join(comma.has(col)||col==='keywords'?',':'\n');
   }
   if(col==='seo_title'&&raw.length>60)warnings.push('SEO title exceeds 60 characters');
   if(col==='meta_description'&&raw.length>160)warnings.push('Meta description exceeds 160 characters');
   if(!next[field] && ((field==='status' && value==='published') || (field==='index_status' && value==='index')))continue;
   const old=clean(next[field]);
   if(!options.overwrite&&old&&raw!=='__CLEAR__')continue;
   if(old!==value){diff.push({field:col,old,value});next[field]=value;}
  }
  const slug=type==='products'?clean(row.product_slug):clean(row[key]);
  if(record&&slug&&slug!==record.slug){
   if(!options.allowSlug)warnings.push('Slug change ignored');
   else if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>180||records.some(r=>r.id!==record.id&&(r.slug===slug||(r.meta?.previous_slugs||[]).includes(slug))))errors.push('Invalid or duplicate slug');
   else{next.slug=slug;next.previous_slugs=[...new Set([...(next.previous_slugs||[]),record.slug])].filter(x=>x!==slug);diff.push({field:type==='products'?'product_slug':key,old:record.slug,value:slug});}
  }
  result.push({row:i+2,matched:!!record,id:record?.id||'',name:record?.name||matchKey,slug:record?.slug||'',errors,warnings,diff,next});
 }
 const newSlugs=new Map();
 for(const r of result)if(r.matched&&r.next.slug){const slug=r.next.slug; if(newSlugs.has(slug)&&newSlugs.get(slug)!==r.id)r.errors.push('Duplicate proposed slug');newSlugs.set(slug,r.id);}
 for(const field of ['seo_title','meta_description']){
  const counts=new Map();for(const r of result)if(r.matched){const v=clean(r.next[field]).toLowerCase();if(v)counts.set(v,(counts.get(v)||0)+1);}
  for(const r of result)if(r.matched){const v=clean(r.next[field]).toLowerCase();if(v&&(counts.get(v)>1||records.some(x=>x.id!==r.id&&clean(x.meta?.[field]).toLowerCase()===v)))r.warnings.push('Duplicate '+field);}
 }
 return result;
}
export function publicPlan(plan){return plan.map(({next,...r})=>r);}
