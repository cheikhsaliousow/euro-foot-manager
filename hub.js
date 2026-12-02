const fs=require('fs');
for(const f of ['css/game.css','css/coach-base.css']){
  const t=fs.readFileSync(f,'utf8');
  for(const sel of ['.hub-card','.hub-icon','.hub-btn','.hub-actions','.hero-card','.hero-stat']){
    let i=t.indexOf(sel);
    if(i<0) continue;
    let depth=0,j=i,started=false;
    for(;j<t.length;j++){ if(t[j]==='{'){depth++;started=true;} else if(t[j]==='}'){depth--; if(started&&depth===0){j++;break;}} }
    console.log('===== '+f+' / '+sel+' =====');
    console.log(t.slice(i,j));
  }
}
