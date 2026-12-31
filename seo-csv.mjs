export function parseCsv(text) {
  const rows=[]; let row=[],cell='',quoted=false;
  text=String(text).replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"' && text[i+1]==='"'){cell+='"';i++;}
      else if(c==='"')quoted=false;
      else cell+=c;
    }else if(c==='"' && cell==='')quoted=true;
    else if(c===','){row.push(cell);cell='';}
    else if(c==='\n' || c==='\r'){
      if(c==='\r' && text[i+1]==='\n')i++;
      row.push(cell); if(row.some(x=>x!==''))rows.push(row);row=[];cell='';
    }else cell+=c;
  }
  if(quoted)throw Error('Unclosed CSV quotation');
  row.push(cell);if(row.some(x=>x!==''))rows.push(row);
  const headers=(rows.shift()||[]).map(x=>x.trim().toLowerCase());
  if(!headers.includes('sku') || new Set(headers).size!==headers.length)throw Error('CSV must contain a unique SKU column');
  return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,(r[i]||'').trim()])));
}
