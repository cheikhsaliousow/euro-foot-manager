const fs=require('fs');
const t=fs.readFileSync('css/game.css','utf8');
for(const sel of ['.panel {','.panel-head','.panel-title','.panel-sub','.panel-body','.stat-tile','.stat-label','.stat-value','.stat-sub','.data-table','.hub-btn','.hub-btn--primary','.hub-btn--ghost','.view','#mainContent','body {','.chip-stat']){
  const i=t.indexOf(sel);
  if(i>=0){ console.log('===== '+sel+' @'+i+' ====='); console.log(t.slice(i,i+900)); }
  else console.log('===== '+sel+' NOT FOUND =====');
}
