const fs=require('fs');
const t=fs.readFileSync('css/coach-base.css','utf8');
for(const sel of ['body:not(.map-view) header {','body:not(.map-view) header','body > header > div','body > header nav .nav-item','#appBackground']){
  let i=t.indexOf(sel);
  if(i<0){ console.log('NOT FOUND '+sel); continue; }
  let depth=0,j=i,started=false;
  for(;j<t.length;j++){ if(t[j]==='{'){depth++;started=true;} else if(t[j]==='}'){depth--; if(started&&depth===0){j++;break;}} }
  console.log('===== '+sel+' ====='); console.log(t.slice(i,j));
}
