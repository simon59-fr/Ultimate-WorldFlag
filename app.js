// WorldFlag VFINAL ULTRA (3 modes + i18n fix + aliases + effects)
// Reliable init: attach listeners first, then fetch dataset; enable start buttons when ready
window.AppState={lang:(localStorage.getItem('wf_lang')||'en'), regions:[], names_en:{}, aliases:{}, easy:null, learn:null, quiz:null};
const $=sel=>document.querySelector(sel), $all=sel=>Array.from(document.querySelectorAll(sel));
const Views={home:$('#view-home'), easy:$('#view-easy'), learn:$('#view-learn'), quiz:$('#view-quiz')};
function showView(n){Object.entries(Views).forEach(([k,el])=>el.hidden=(k!==n)); applyI18n();}

function correctName(code){const up=code?.toUpperCase?.()||'';const dn=getDisplayNames(AppState.lang);return dn?.of(up)||AppState.names_en[up]||up;}

// ----- ACCEPTED ANSWERS (ULTRA) -----
function acceptedAnswersFor(code){
  const up=code.toUpperCase(); const out=[]; const langs=['fr','de','en'];
  for(const lg of langs){const dn=getDisplayNames(lg); if(dn){const name=dn.of(up); if(name) out.push(name);}}
  if(AppState.names_en[up]) out.push(AppState.names_en[up]);
  const a=AppState.aliases[up]; if(a){Object.keys(a).forEach(lg=>out.push(...a[lg]));}
  // ISO codes
  out.push(up); // alpha-2
  if(AppState.alpha3 && AppState.alpha3[up]) out.push(AppState.alpha3[up]); // alpha-3
  // Congo rule
  if(up==='CG'||up==='CD'){out.push('congo');}
  return Array.from(new Set(out.map(normalizeAnswer).filter(Boolean)));
}
function isCorrect(code,txt){
  const ans=normalizeAnswer(txt);
  const list=acceptedAnswersFor(code);
  // EXACT
  if(list.includes(ans)) return true;
  // TYPO tolerance (edit distance <=1 for short, <=2 otherwise)
  for(const v of list){
    const d=editDistance(ans,v);
    if((v.length<=5 && d<=1) || (v.length>5 && d<=2)) return true;
  }
  // Special: Korea (must be North/South). We do NOT accept generic 'korea'.
  if(['KR','KP'].includes(code.toUpperCase())){
    if(['korea','coree'].includes(ans)) return false;
  }
  return false;
}

function flagUrl(alpha2){return `https://flagcdn.com/w640/${alpha2.toLowerCase()}.png`;}

// ----- EASY (MCQ) -----
function startEasy(){const all=[...AppState.regions];shuffle(all);AppState.easy={list:all,idx:0,correct:0,faults:0,done:false};$('#easy-results').hidden=true;setEasyQ();showView('easy');}
function setEasyQ(){const st=AppState.easy; const code=st.list[st.idx]; $('#easy-progress').textContent=`${st.idx+1}/${st.list.length}`; const img=$('#easy-flag'); img.src=flagUrl(code); img.alt='flag '+code; $('#easy-feedback').textContent=''; $('#easy-next').disabled=true; $('#easy-frame').classList.remove('good');
  // Build distractors with mixed strategies
  const pool=[...AppState.regions].filter(c=>c!==code);
  const answers=[code];
  // strategy: region/name proxy by first letter; random fallback
  const base=(AppState.names_en[code]||'').toLowerCase();
  const cands1=pool.filter(c=>(AppState.names_en[c]||'').toLowerCase().charAt(0)===base.charAt(0)); shuffle(cands1);
  const cands2=[...pool]; shuffle(cands2);
  const candmix=[...cands1.slice(0,2), ...cands2].filter((v,i,self)=>self.indexOf(v)===i);
  answers.push(...candmix.slice(0,3));
  shuffle(answers);
  const wrap=$('#easy-choices'); wrap.innerHTML='';
  answers.forEach(a=>{
    const btn=document.createElement('button'); btn.className='choice'; btn.textContent=correctName(a);
    btn.addEventListener('click',()=>{
      $all('.choice').forEach(b=>b.disabled=true);
      if(a===code){ st.correct++; $('#easy-feedback').textContent=t('correct'); $('#easy-frame').classList.add('good'); btn.classList.add('ok'); FX.play(FX.burstSmall); setTimeout(()=>{ nextEasy(); }, 350); }
      else { st.faults++; $('#easy-feedback').textContent=`${t('wrong')} ${t('answer_was')} ${correctName(code)}`; btn.classList.add('bad'); $('#easy-next').disabled=false; }
    });
    wrap.appendChild(btn);
  });
}
function nextEasy(){const st=AppState.easy; st.idx++; if(st.idx>=st.list.length){ $('#easy-results').hidden=false; $('#easy-score').textContent=t('score_line',st.correct,st.list.length); $('#easy-faults').textContent=t('faults',st.faults); return;} setEasyQ();}

// ----- LEARN (HARD) -----
function startLearn(){const all=[...AppState.regions];shuffle(all);AppState.learn={list:all,idx:0,correct:0,faults:0,done:false};$('#learn-results').hidden=true;setLearnQ();showView('learn');}
function setLearnQ(){const st=AppState.learn; const code=st.list[st.idx]; $('#learn-progress').textContent=`${st.idx+1}/${st.list.length}`; const img=$('#learn-flag'); img.src=flagUrl(code); img.alt='flag '+code; const inp=$('#learn-input'); inp.value=''; inp.disabled=false; inp.focus(); const fb=$('#learn-feedback'); fb.textContent=''; fb.className='feedback'; $('#learn-check').disabled=false; $('#learn-next').disabled=true; $('#learn-frame').classList.remove('good');}
function learnCheck(){const st=AppState.learn; const code=st.list[st.idx]; const inp=$('#learn-input'); const ok=isCorrect(code,inp.value); const fb=$('#learn-feedback'); if(ok){ st.correct++; fb.textContent=t('correct'); fb.className='feedback ok'; $('#learn-frame').classList.add('good'); FX.play(FX.burstSmall); setTimeout(()=>learnNext(), 300); } else { st.faults++; fb.textContent=`${t('wrong')} ${t('answer_was')} ${correctName(code)}`; fb.className='feedback bad'; $('#learn-next').disabled=false; }
  inp.disabled=true; $('#learn-check').disabled=true; }
function learnNext(){const st=AppState.learn; st.idx++; if(st.idx>=st.list.length){ $('#learn-results').hidden=false; $('#learn-score').textContent=t('score_line',st.correct,st.list.length); $('#learn-faults').textContent=t('faults',st.faults); return;} setLearnQ();}

// ----- QUIZ -----
let timerId=null;
const EASY_CODES=new Set(['US','GB','FR','DE','IT','ES','PT','CH','AT','NL','BE','IE','SE','NO','DK','FI','PL','CZ','HU','RO','GR','TR','RU','CN','JP','KR','CA','MX','BR','AR','CL','CO','PE','AU','NZ','ZA','EG','MA','TN','DZ','SA','AE','IN','PK','ID','TH','VN','PH','MY','SG','IL','IR','UA','SK','BG','HR','RS','SI','LT','LV','EE','KE','NG','GH','ET','QA','KW']);
function weightedSample(arr, n){const easy=arr.filter(c=>EASY_CODES.has(c)); const hard=arr.filter(c=>!EASY_CODES.has(c)); shuffle(easy); shuffle(hard); const kEasy=Math.min(Math.floor(n*0.7), easy.length); const kHard=Math.min(n-kEasy, hard.length); return shuffle([...easy.slice(0,kEasy), ...hard.slice(0,kHard)]);}
function startQuiz(){const all=[...AppState.regions]; const list=weightedSample(all, Math.min(100, all.length)); AppState.quiz={list,idx:0,correct:0,faults:0,done:false,start:performance.now()}; $('#quiz-results').hidden=true; setQuizQ(); startTimer(); showView('quiz');}
function setQuizQ(){const st=AppState.quiz; const code=st.list[st.idx]; $('#quiz-progress').textContent=`${st.idx+1}/${st.list.length}`; const img=$('#quiz-flag'); img.src=flagUrl(code); img.alt='flag '+code; const inp=$('#quiz-input'); inp.value=''; inp.disabled=false; inp.focus(); const fb=$('#quiz-feedback'); fb.textContent=''; fb.className='feedback'; $('#quiz-check').disabled=false; $('#quiz-next').disabled=true; $('#quiz-frame').classList.remove('good');}
function quizCheck(){const st=AppState.quiz; const code=st.list[st.idx]; const inp=$('#quiz-input'); const ok=isCorrect(code,inp.value); const fb=$('#quiz-feedback'); if(ok){ st.correct++; fb.textContent=t('correct'); fb.className='feedback ok'; $('#quiz-frame').classList.add('good'); FX.play(FX.burstCenterDense); setTimeout(()=>quizNext(), 250); } else { st.faults++; fb.textContent=`${t('wrong')} ${t('answer_was')} ${correctName(code)}`; fb.className='feedback bad'; $('#quiz-next').disabled=false; }
  inp.disabled=true; $('#quiz-check').disabled=true; }
function quizNext(){const st=AppState.quiz; st.idx++; if(st.idx>=st.list.length){ endQuiz(false); return;} setQuizQ();}
function startTimer(){ if(timerId) clearInterval(timerId); timerId=setInterval(()=>{ const st=AppState.quiz; if(!st||st.done) return; const elapsed=Math.floor((performance.now()-st.start)/1000); const rem=Math.max(0,15*60-elapsed); $('#quiz-timer').textContent=formatTime(rem); if(rem<=0) endQuiz(true); }, 250); }
function endQuiz(timeUp){ const st=AppState.quiz; if(!st||st.done) return; st.done=true; if(timerId){clearInterval(timerId); timerId=null;} $('#quiz-input').disabled=true; $('#quiz-check').disabled=true; $('#quiz-next').disabled=true; $('#quiz-results').hidden=false; $('#quiz-score').textContent=(timeUp? t('time_up')+' ':'')+t('score_line',st.correct,st.list.length); $('#quiz-faults').textContent=t('faults',st.faults); }

// ----- INIT -----
$all('.lang-btn').forEach(b=>b.addEventListener('click',()=>{AppState.lang=b.dataset.lang; localStorage.setItem('wf_lang',AppState.lang); applyI18n();}));
$('#go-easy').addEventListener('click',()=>{if(!AppState.regions.length)return; startEasy();});
$('#go-learn').addEventListener('click',()=>{if(!AppState.regions.length)return; startLearn();});
$('#go-quiz').addEventListener('click',()=>{if(!AppState.regions.length)return; startQuiz();});
$('#back-home-e').addEventListener('click',()=>showView('home'));
$('#back-home-1').addEventListener('click',()=>showView('home'));
$('#back-home-2').addEventListener('click',()=>{if(timerId) clearInterval(timerId); timerId=null; showView('home');});
$('#learn-check').addEventListener('click',learnCheck);
$('#learn-next').addEventListener('click',learnNext);
$('#learn-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('#learn-check').disabled) learnCheck();});
$('#learn-restart').addEventListener('click',startLearn);
$('#quiz-check').addEventListener('click',quizCheck);
$('#quiz-next').addEventListener('click',quizNext);
$('#quiz-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('#quiz-check').disabled) quizCheck();});
$('#quiz-restart').addEventListener('click',startQuiz);
$('#easy-next').addEventListener('click',nextEasy);
$('#easy-restart').addEventListener('click',startEasy);

applyI18n(); showView('home');

(async()=>{
  try{
    try{AppState.aliases=await loadJSON('aliases.json');}catch(e){AppState.aliases={};}
    // dataset
    const url='https://raw.githubusercontent.com/mledoze/countries/master/countries.json';
    const all=await fetch(url).then(r=>{if(!r.ok) throw new Error('dataset'); return r.json();});
    const list=all.filter(c=>c.unMember===true||c.cca2==='VA'||c.cca2==='PS');
    AppState.regions=list.map(c=>c.cca2).sort();
    AppState.names_en=Object.fromEntries(list.map(c=>[c.cca2, c.name?.common||c.cca2]).map(([k,v])=>[k.toUpperCase(),v]));
    // store alpha-3 map
    AppState.alpha3=Object.fromEntries(list.map(c=>[c.cca2.toUpperCase(), (c.cca3||'').toUpperCase() ]));
    // enable
    $all('.start-btn').forEach(b=>b.disabled=false); const l=$('#loader'); if(l) l.remove();
  }catch(e){ const l=$('#loader'); if(l){l.textContent='Dataset load failed.'} }
})();
