const fs=require('fs');
const t=fs.readFileSync('js/ui.js','utf8');
for(const k of ['view-plus','plus-grid','plusGrid','hub-btn','pageTitle','view-accueil']){
  let i=t.indexOf(k);
  console.log('===== '+k+' @'+i+' =====');
  if(i>=0) console.log(t.slice(Math.max(0,i-600), i+1200));
}
