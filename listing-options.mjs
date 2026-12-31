export const inputTypes = ['text','textarea','photo','name_date','font','colour'];
const str=(v,n)=>String(v??'').trim().slice(0,n);
const integer=(v,max)=>Number.isSafeInteger(Number(v)) && Number(v)>=0 && Number(v)<=max ? Number(v) : null;
export function normalizeListingOptions(input={}){
  const variants=(Array.isArray(input.variants)?input.variants:[]).slice(0,100).map(v=>{
    const sku=str(v.sku,100),price=integer(v.price,10000000),stock=integer(v.stock,100000);
    if(!sku || price===null || stock===null)throw Error('Each variant needs SKU, price and stock');
    const compare=integer(v.comparePrice||0,10000000);
    if(compare===null || (compare && compare<price))throw Error('Invalid comparison price');
    const options=Object.fromEntries(Object.entries(v.options||{}).slice(0,12).map(([k,val])=>[str(k,40),str(val,100)]).filter(([k,val])=>k&&val));
    return {id:str(v.id,100),sku,price,comparePrice:compare,stock,options,image:str(v.image,1000),active:v.active!==false};
  });
  if(new Set(variants.map(v=>v.sku)).size!==variants.length)throw Error('Duplicate variant SKU');
  const fields=(Array.isArray(input.fields)?input.fields:[]).slice(0,20).map((f,i)=>{
    if(!inputTypes.includes(f.type) || !str(f.label,100))throw Error('Invalid personalisation field');
    const extraPrice=integer(f.extraPrice||0,1000000),limit=integer(f.limit||200,2000);
    if(extraPrice===null || limit===null || limit<1)throw Error('Invalid field limit or price');
    return {key:str(f.key,60)||'field_'+i,type:f.type,label:str(f.label,100),help:str(f.help,200),
      required:!!f.required,limit,extraPrice,choices:str(f.choices,500)};
  });
  if(new Set(fields.map(f=>f.key)).size!==fields.length)throw Error('Duplicate personalisation field');
  return {variants,fields,enabled:!!input.enabled};
}
export function resolveListingSelection(config,variantId,values={}){
  const variants=config.variants||[];
  const needsVariant=config.variantMode || variants.length>0;
  const variant=needsVariant ? variants.find(v=>v.id===variantId && v.active) : null;
  if(needsVariant && !variant)throw Error('Choose an available variant');
  const clean={},fields=config.enabled ? config.fields||[] : [];let extra=0;
  for(const f of fields){
    const value=String(values[f.key]??'').trim();
    if(f.required && !value)throw Error(f.label+' is required');
    if(value.length>f.limit && f.type!=='photo')throw Error(f.label+' exceeds the character limit');
    if(value && ['font','colour'].includes(f.type) && !f.choices.split(',').map(x=>x.trim()).includes(value))
      throw Error('Invalid '+f.label);
    if(value && f.type==='photo' && !/^data:image\/(jpeg|png|webp);base64,/.test(value))throw Error('Invalid photo');
    if(f.type==='photo' && value.length>450000)throw Error('Photo is too large');
    if(value){clean[f.key]={label:f.label,type:f.type,value};extra+=f.extraPrice;}
  }
  return {variant,personalisation:clean,extra};
}
