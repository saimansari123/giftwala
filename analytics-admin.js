(async function(){
  const view=document.querySelector('[data-view="seo-settings"]');
  if(!view)return;
  const panel=document.createElement('section');panel.className='settings-card card';panel.style.cssText='margin:16px 0;padding:16px';
  const title=document.createElement('h3');title.textContent='Google Analytics and Tag Manager';panel.append(title);
  const mode=document.createElement('select');mode.className='input';
  for(const [k,v] of [['none','Disabled'],['ga4','GA4 direct'],['gtm','Google Tag Manager']])mode.add(new Option(v,k));
  const ga=document.createElement('input'),gt=document.createElement('input');ga.className=gt.className='input';
  ga.placeholder='G-XXXXXXXXXX';gt.placeholder='GTM-XXXXXXX';
  for(const [label,el] of [['Mode',mode],['GA4 measurement ID',ga],['GTM container ID',gt]]){
    const l=document.createElement('label');l.textContent=label;l.append(el);panel.append(l);
  }
  const save=document.createElement('button');save.type='button';save.className='btn primary';save.textContent='Save analytics';panel.append(save);
  const msg=document.createElement('p');panel.append(msg);
  const target=document.querySelector('[data-section="seo-settings"]');
  if(!target)return;target.append(panel);
  async function load(){try{const cfg=await api('/api/admin/analytics-settings',{auth:true});mode.value=cfg.mode;ga.value=cfg.ga4;gt.value=cfg.gtm;}catch(e){msg.textContent=e.message;}}
  view.addEventListener('click',load);
  save.onclick=async()=>{try{await api('/api/admin/analytics-settings',{method:'PATCH',body:{mode:mode.value,ga4:ga.value,gtm:gt.value},auth:true});msg.textContent='Saved';}catch(e){msg.textContent=e.message;}};
})();
