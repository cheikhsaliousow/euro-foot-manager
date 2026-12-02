const fs=require('fs');
for(const f of ['css/coach-base.css','css/game.css']){
  const t=fs.readFileSync(f,'utf8');
  console.log('===== '+f+' ('+t.length+' bytes) =====');
  const sels=[...t.matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim()).filter(s=>!s.startsWith('@')&&!s.startsWith('from')&&!s.startsWith('to')&&!s.includes('%'));
  // print selectors containing key words
  const keys=['top-dock','nav-item','nav-icon','count-badge','app-header','header','btn','card','view','pageTitle','stat','pill','badge','tab','panel','well','row'];
  for(const k of keys){
    const hits=sels.filter(s=>s.toLowerCase().includes(k)).slice(0,12);
    if(hits.length) console.log('-- '+k+': '+hits.join(' | '));
  }
}
