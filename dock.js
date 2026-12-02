const fs=require('fs');
for(const f of ['css/game.css','css/coach-base.css']){
  const t=fs.readFileSync(f,'utf8');
  const i=t.indexOf('.top-dock');
  console.log('===== '+f+' @'+i+' =====');
  console.log(t.slice(i, i+2600));
}
