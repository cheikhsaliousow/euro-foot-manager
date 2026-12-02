const fs=require('fs');
const t=fs.readFileSync('css/game.css','utf8');
for(const sel of ['.hub-btn {','.hub-btn--primary','.hub-btn--ghost','.data-table {','.data-table thead th','.mini-table','.page-bar {','.chip-stat','body {','#mainContent','.view']){
  const i=t.indexOf(sel);
  if(i<0){ console.log('===== '+sel+' NOT FOUND ===='); continue; }
  let depth=0,j=i,started=false;
  for(;j<t.length;j++){ if(t[j]==='{'){depth++;started=true;} else if(t[j]==='}'){depth--; if(started&&depth===0){j++;break;}} }
  console.log('===== '+sel+' =====');
  console.log(t.slice(i,j));
}
