import {resolveListingSelection} from './listing-options.mjs';
const sku=window.GW_PRODUCT_SKU||new URLSearchParams(location.search).get('id');
let product,config,selected='',values={};
const money=n=>'Rs. '+Number(n||0).toLocaleString('en-PK');
function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
function mount(){
  const details=document.querySelector('.details');
  if(!details||!config||(!config.variantMode&&!config.enabled)||details.querySelector('.gw-listing-options'))return;
  const box=node('section');box.className='gw-listing-options';
  box.style.cssText='display:grid;gap:12px;margin:16px 0;padding:14px;border:1px solid #bda66c;border-radius:12px';
  box.append(node('strong','Choose your options'));
  const price=node('strong');price.setAttribute('aria-live','polite');
  function update(){
    const v=config.variants.find(x=>x.id===selected);
    let extra=0;for(const f of config.fields)if(config.enabled&&values[f.key])extra+=f.extraPrice;
    price.textContent=money((v?v.price:Number(product.salePrice||product.price))+extra)+(v?' · '+v.stock+' available':'');
  }
  if(config.variantMode){
    const label=node('label','Product option');const select=node('select');select.required=true;
    select.add(new Option('Choose an option',''));
    for(const v of config.variants)if(v.active&&v.stock>0)
      select.add(new Option(Object.entries(v.options).map(([k,x])=>k+': '+x).join(' / ')||v.sku,v.id));
    select.value=selected;select.onchange=()=>{selected=select.value;update();};label.append(select);box.append(label);
  }
  for(const f of config.enabled?config.fields:[]){
    const label=node('label',f.label+(f.required?' *':''));
    const input=node(f.type==='textarea'?'textarea':['font','colour'].includes(f.type)?'select':'input');
    if(f.type==='photo'){input.type='file';input.accept='image/jpeg,image/png,image/webp';}
    else if(['font','colour'].includes(f.type)){
      input.add(new Option('Choose '+f.label,''));
      for(const x of f.choices.split(',').map(x=>x.trim()).filter(Boolean))input.add(new Option(x,x));
      input.value=values[f.key]||'';
    }else{input.maxLength=f.limit;input.value=values[f.key]||'';}
    input.style.cssText='display:block;width:100%;padding:10px;border:1px solid #aaa;border-radius:8px;margin-top:5px;background:inherit;color:inherit';
    input.oninput=async()=>{
      if(f.type==='photo'){
        values[f.key]='';const file=input.files[0];if(!file){update();return;}
        if(file.size>330000){input.value='';alert('Please choose a photo smaller than 330 KB.');update();return;}
        values[f.key]=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});
      }else values[f.key]=input.value;
      update();
    };
    label.append(input);if(f.help)label.append(node('small',f.help));box.append(label);
  }
  box.append(price);update();
  const anchor=details.querySelector('.total')||details.querySelector('#add');if(anchor)anchor.before(box);else details.append(box);
}
async function init(){
  if(!sku)return;
  try{const res=await fetch('/api/products/'+encodeURIComponent(sku));if(!res.ok)return;
    product=await res.json();config=product.listingOptions;if(!config)return;
    mount();new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});
  }catch(e){}
}
window.addEventListener('click',e=>{
  const button=e.target.closest?.('#add,#buyNow');if(!button||!config||(!config.variantMode&&!config.enabled))return;
  e.preventDefault();e.stopImmediatePropagation();
  try{
    const {variant,extra}=resolveListingSelection(config,selected,values);
    if(variant&&variant.stock<1)throw Error('This option is out of stock');
    const qty=Number(document.querySelector('.qty span')?.textContent||1);
    if(variant&&qty>variant.stock)throw Error('Not enough stock for this option');
    const item={id:product.id,sku:product.sku,name:product.name,price:(variant?variant.price:Number(product.salePrice||product.price))+extra,
      qty,imageUrl:variant?.image||product.imageUrl,variantId:variant?.id||'',variantLabel:variant?Object.values(variant.options).join(' / '):'',personalisation:{...values},
      personalisationLabels:Object.fromEntries(config.fields.map(f=>[f.key,{label:f.label,type:f.type}]))};
    if(button.id==='buyNow'){
      const data=JSON.stringify([item]);sessionStorage.setItem('giftwala_buy_now',data);localStorage.setItem('giftwala_checkout_cart',data);location.href='/checkout.html';
    }else{
      const cart=JSON.parse(localStorage.getItem('giftwalaCart')||'[]');cart.push(item);
      localStorage.setItem('giftwalaCart',JSON.stringify(cart));localStorage.setItem('giftwala_checkout_cart',JSON.stringify(cart));
      if(typeof toast==='function')toast('Added to cart');else alert('Added to cart');
    }
  }catch(err){alert(err.message);}
},true);
init();
