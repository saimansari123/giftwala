(function(){
  const queue=[];let mode='none',ready=false;
  window.dataLayer=window.dataLayer||[];
  function send(name,data){
    const ecommerce={currency:data.currency||'PKR',value:Number(data.value||0)};
    if(data.content_ids)ecommerce.items=data.content_ids.map(id=>({item_id:id,item_name:data.content_name||undefined}));
    if(mode==='ga4')window.gtag('event',name,ecommerce);
    else if(mode==='gtm'){window.dataLayer.push({ecommerce:null});window.dataLayer.push({event:name,ecommerce});}
  }
  window.gwAnalytics=(name,data={})=>{if(!ready)queue.push([name,data]);else send(name,data);};
  fetch('/api/analytics-settings').then(r=>r.json()).then(cfg=>{
    mode=cfg.mode;
    if(mode==='ga4'&&cfg.ga4){
      window.gtag=function(){window.dataLayer.push(arguments);};
      window.gtag('js',new Date());window.gtag('config',cfg.ga4);
      const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(cfg.ga4);document.head.append(s);
    }else if(mode==='gtm'&&cfg.gtm){
      window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
      const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(cfg.gtm);document.head.append(s);
    }else mode='none';
  }).catch(()=>{}).finally(()=>{ready=true;for(const [name,data] of queue)send(name,data);});
})();
