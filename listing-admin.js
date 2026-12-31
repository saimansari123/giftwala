let listingDraft={variants:[],fields:[],enabled:false},listingDirty=false,listingReady=false;
const listingRoot=()=>document.getElementById('listingOptionsEditor');
async function loadListingOptions(id){
  listingDirty=false;listingReady=false;listingDraft={variants:[],fields:[],enabled:false};
  const root=listingRoot();root.textContent='Loading listing options...';
  try{
    if(id)listingDraft=await api('/api/admin/listing-options?id='+encodeURIComponent(id),{auth:true});
    listingReady=true;drawListingOptions();
  }catch(e){root.textContent='Listing options unavailable. Existing options will be preserved.';}
}
function listingInput(parent,label,value,change,type='text'){
  const wrap=document.createElement('label');wrap.textContent=label+' ';
  const input=document.createElement('input');input.className='input';input.type=type;
  if(type==='checkbox')input.checked=!!value;else input.value=value??'';
  input.oninput=()=>{listingDirty=true;change(type==='checkbox'?input.checked:input.value);};
  wrap.append(input);parent.append(wrap);return input;
}
function listingButton(parent,label,fn){
  const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;
  b.onclick=()=>{listingDirty=true;fn();drawListingOptions();};parent.append(b);
}
function drawListingOptions(){
  const root=listingRoot();root.replaceChildren();
  const details=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='Variants and personalisation';details.append(summary);root.append(details);
  const grid=document.createElement('div');grid.className='form';details.append(grid);
  listingButton(grid,'Add variant',()=>listingDraft.variants.push({sku:'',price:0,stock:0,options:{},active:true}));
  const product=state.editingProduct;
  const sizes=product?parseSizeList(product.sizes):[];
  if(sizes.length && !listingDraft.variants.length){
    const hint=document.createElement('p');hint.className='full';
    hint.textContent='Preview sizes as variants. Review stock per size before saving.';
    grid.append(hint);
    listingButton(grid,'Draft variants from sizes',()=>{
      const stock=Number(product.stock)||0,base=Math.floor(stock/sizes.length),remainder=stock%sizes.length;
      listingDraft.variants=sizes.map((size,i)=>({sku:product.sku+'-'+size.toUpperCase().replace(/[^A-Z0-9]+/g,'-'),
        price:Number(product.salePrice||product.price),comparePrice:product.salePrice?Number(product.price):0,
        stock:base+(i<remainder?1:0),image:product.imageUrl||'',options:{Size:size},active:true}));
    });
  }

  for(const v of listingDraft.variants){
    const row=document.createElement('div');row.className='full form';grid.append(row);
    listingInput(row,'Variant SKU',v.sku,x=>v.sku=x);
    listingInput(row,'Options (Size=S, Colour=Red)',Object.entries(v.options||{}).map(([k,x])=>k+'='+x).join(', '),x=>{
      v.options=Object.fromEntries(x.split(',').map(s=>s.split('=').map(t=>t.trim())).filter(a=>a.length===2&&a[0]&&a[1]));
    });
    listingInput(row,'Price PKR',v.price,x=>v.price=Number(x),'number');
    listingInput(row,'Compare price',v.comparePrice,x=>v.comparePrice=Number(x),'number');
    listingInput(row,'Stock',v.stock,x=>v.stock=Number(x),'number');
    listingInput(row,'Image URL',v.image,x=>v.image=x);
    listingInput(row,'Active',v.active!==false,x=>v.active=x,'checkbox');
    listingButton(row,'Remove variant',()=>listingDraft.variants.splice(listingDraft.variants.indexOf(v),1));
  }
  listingInput(grid,'Enable personalisation',listingDraft.enabled,x=>listingDraft.enabled=x,'checkbox');
  listingButton(grid,'Add personalisation field',()=>listingDraft.fields.push({key:'field_'+Date.now(),type:'text',label:'',required:false,limit:200,extraPrice:0,choices:''}));
  for(const f of listingDraft.fields){
    const row=document.createElement('div');row.className='full form';grid.append(row);
    const select=document.createElement('select');select.className='input';
    for(const type of ['text','textarea','photo','name_date','font','colour'])select.add(new Option(type,type));
    select.value=f.type;select.onchange=()=>{listingDirty=true;f.type=select.value;};row.append(select);
    listingInput(row,'Field label',f.label,x=>f.label=x);
    listingInput(row,'Help text',f.help,x=>f.help=x);
    listingInput(row,'Required',f.required,x=>f.required=x,'checkbox');
    listingInput(row,'Character limit',f.limit,x=>f.limit=Number(x),'number');
    listingInput(row,'Extra price PKR',f.extraPrice,x=>f.extraPrice=Number(x),'number');
    listingInput(row,'Font/colour choices (comma separated)',f.choices,x=>f.choices=x);
    listingButton(row,'Remove field',()=>listingDraft.fields.splice(listingDraft.fields.indexOf(f),1));
  }
}
async function saveListingOptions(id){
  if(!listingReady || !listingDirty)return;
  await api('/api/admin/listing-options',{method:'PATCH',body:{id,...listingDraft},auth:true});
  listingDirty=false;
}
