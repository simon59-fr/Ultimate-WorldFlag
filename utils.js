// utils + effects
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function normalizeAnswer(s){return (s||'').toString().trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’`]/g,'').replace(/[^a-z0-9\s-]/g,'').replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim();}
function formatTime(sec){const m=Math.floor(sec/60),s=sec%60;return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');}
async function loadJSON(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok) throw new Error('Failed to load '+path);return await r.json();}
function flagUrl(alpha2){return `https://flagcdn.com/w640/${alpha2.toLowerCase()}.png`;}
function getDisplayNames(lang){try{if(Intl?.DisplayNames) return new Intl.DisplayNames([lang],{type:'region'});}catch(e){}return null;}

// Confetti / particles effects (lightweight canvas)
const FX=(()=>{
  const cv=document.getElementById('fx'); const ctx=cv.getContext('2d');
  let W,H,parts=[]; let raf=0; let running=false;
  function resize(){W=cv.width=innerWidth*devicePixelRatio;H=cv.height=innerHeight*devicePixelRatio;}
  function add(x,y,count,spread=8,vy0=-8){
    for(let i=0;i<count;i++) parts.push({x:x*devicePixelRatio,y:y*devicePixelRatio,vx:(Math.random()-0.5)*spread,vy:(Math.random()-1)*(-vy0),g:0.25+Math.random()*0.15,life:60+Math.random()*50,color:`hsl(${Math.random()*360},85%,65%)`,r:2+Math.random()*3});
  }
  function burstCenterDense(){add(innerWidth*0.5, innerHeight*0.35, 140, 10, -9);} // big
  function burstSmall(){add(innerWidth*0.5, innerHeight*0.4, 90, 9, -8);} // medium
  function loop(){ctx.clearRect(0,0,W,H); for(const p of parts){p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.life--;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}
    parts=parts.filter(p=>p.life>0 && p.y<H+10);
    if(parts.length){raf=requestAnimationFrame(loop)} else {running=false;cancelAnimationFrame(raf);} }
  function play(f){f(); if(!running){running=true;loop();}}
  addEventListener('resize',resize,{passive:true}); resize();
  return {burstCenterDense, burstSmall, play};
})();

// Small Levenshtein distance for typo tolerance
function editDistance(a,b){a=normalizeAnswer(a); b=normalizeAnswer(b); const m=a.length,n=b.length; if(m===0) return n; if(n===0) return m; const dp=new Array((m+1)*(n+1)).fill(0); const I=(i,j)=>i*(n+1)+j; for(let i=0;i<=m;i++) dp[I(i,0)]=i; for(let j=0;j<=n;j++) dp[I(0,j)]=j; for(let i=1;i<=m;i++){for(let j=1;j<=n;j++){const c=a[i-1]===b[j-1]?0:1; dp[I(i,j)]=Math.min(dp[I(i-1,j)]+1, dp[I(i,j-1)]+1, dp[I(i-1,j-1)]+c);} } return dp[I(m,n)];}
