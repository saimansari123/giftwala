(function(){
  const root=document.querySelector('[data-section="seo-settings"]');if(!root)return;
  const panel=document.createElement('section');panel.className='settings-card card';panel.style.cssText='margin:16px 0;padding:16px';
  const title=document.createElement('h3');title.textContent='Redirect manager and sitemap';panel.append(title);
  const search=document.createElement('input');search.className='input';search.placeholder='Search redirects';panel.append(search);
  const list=document.createElement('div');panel.append(list);let rules=[];
  const msg=document.createElement('p');panel.append(msg);
  function button(parent,text,fn){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;b.onclick=fn;parent.append(b);return b;}
  function input(row,value,placeholder,fn){const i=document.createElement('input');i.className='input';i.value=value||'';i.placeholder=placeholder;i.oninput=()=>fn(i.value);row.append(i);}
  function draw(){list.replaceChildren();rules.forEach((r,index)=>{
    if(search.value&&!JSON.stringify(r).toLowerCase().includes(search.value.toLowerCase()))return;
    const row=document.createElement('div');row.className='form';list.append(row);
    input(row,r.from,'Old path /old',v=>r.from=v);input(row,r.to,'New path /new',v=>r.to=v);
    const select=document.createElement('select');for(const n of [301,302])select.add(new Option(String(n),n));select.value=r.status;select.onchange=()=>r.status=Number(select.value);row.append(select);
    button(row,'Remove',()=>{rules.splice(index,1);draw();});
  });}
  search.oninput=draw;
  button(panel,'Add redirect',()=>{search.value='';rules.push({from:'',to:'',status:301});draw();});
  button(panel,'Save redirects',async()=>{try{await api('/api/admin/redirects',{method:'PATCH',body:{rules},auth:true});msg.textContent='Saved';}catch(e){msg.textContent=e.message;}});
  for(const path of ['/robots.txt','/sitemap.xml']){const a=document.createElement('a');a.href=path;a.target='_blank';a.textContent=' View '+path;panel.append(a);}
  root.append(panel);
  const back=document.createElement('section');back.className='settings-card card';back.style.cssText='margin:16px 0;padding:16px';
  const h=document.createElement('h3');h.textContent='SEO backfill preview';back.append(h);
  const preview=document.createElement('pre');preview.style.cssText='white-space:pre-wrap;max-height:240px;overflow:auto';back.append(preview);
  let jobs=[];
  button(back,'Preview missing fields',async()=>{
    try{
      const [products,fields]=await Promise.all([api('/api/admin/products',{auth:true}),api('/api/admin/seo-export',{auth:true})]);
      const byId=new Map(fields.filter(x=>x.type==='product').map(x=>[x.id,x]));
      jobs=[];
      for(const p of products){
        const f=byId.get(p.id)||{},patch={};
        if(!f.seo_title)patch.seo_title=(p.name+' | GiftWALA Pakistan').slice(0,200);
        if(!f.alt_text)patch.alt_text=p.name.slice(0,300);
        const desc=String(p.description||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
        if(desc&&!f.meta_description)patch.meta_description=desc.slice(0,155);
        if(desc&&!f.short_description)patch.short_description=desc.slice(0,200);
        if(Object.keys(patch).length)jobs.push({id:p.id,patch});
      }
      preview.textContent=jobs.length+' products have missing fields.\n'+JSON.stringify(jobs.slice(0,3),null,2);
    }catch(e){preview.textContent=e.message;}
  });
  button(back,'Apply preview',async()=>{
    if(!jobs.length||!confirm('Fill missing SEO fields for '+jobs.length+' products?'))return;
    let n=0;try{for(const j of jobs){await api('/api/admin/seo-fields',{method:'PATCH',body:{type:'product',id:j.id,...j.patch},auth:true});n++;}
      preview.textContent='Updated '+n+' products.';jobs=[];
    }catch(e){preview.textContent='Stopped after '+n+': '+e.message;}
  });
  root.append(back);
  document.querySelector('[data-view="seo-settings"]')?.addEventListener('click',async()=>{
    try{const data=await api('/api/admin/redirects',{auth:true});rules=data.rules||[];draw();}catch(e){msg.textContent=e.message;}
  });
})();
