/* קודון: המסכים. בית עם המשחקים שלי, עורך (קוד / מה הבנתי / פקודות) ומסך משחק. המנוע והשפה ב-codon.js */
window.SDA_CODON_APP=(()=>{
const C=window.SDA_CODON,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const TPL=[['תופסים מטבעות',`// המשחק הראשון שלי
title "Coin Cat"
background day
music happy
player cat at 50 85 size 16 speed 70
controls sides
lives 3

spawn coin every 0.8 from top speed 35 size 10
spawn bomb every 2 from top speed 45 size 11

when player touches coin
  score + 1
  remove coin
  sound coin
end

when player touches bomb
  lives - 1
  explode bomb red
  shake 12
end

when score = 20
  win "20 coins!"
end`],['רוח רודפת',`title "Run!"
background night
music spooky
player rabbit at 50 80 speed 55
controls arrows

make ghost at 10 10 size 14
make ghost at 90 10 size 14
ghosts chase player 20
make carrot at random count 6 size 9

when player touches carrot
  score + 1
  remove carrot
  sound pop
  ghost.size = ghost.size + 1
end

when player touches ghost
  lose "The ghost got you"
end

when count(carrot) = 0
  win "All the carrots!"
end`],['ציפור עפה',`title "Flap"
background sunset
player bird at 25 40 size 12
controls fly
gravity 120
score 0

every 1.6
  set gap = random(20, 60)
  make box at 110 gap - 30 width 14 height 40 color green as pipe
  make box at 110 gap + 52 width 14 height 50 color green as pipe
  make star at 110 gap + 8 size 8
end

forever
  each pipe
    pipe.x = pipe.x - 0.6
  end
  each star
    star.x = star.x - 0.6
  end
end

when player touches star
  score + 1
  remove star
  sound coin
end

when player touches pipe
  lose
end

when player touches ground
  lose
end`],['קרב חלל',`title "Space Battle"
background space
music boss
player rocket at 50 88 size 13 speed 75
controls sides
lives 3

make alien at 50 15 size 22 as boss
boss.health = 25
boss patrols 35
text "Boss {boss.health}" at 50 5 size 7 color yellow

every 0.35
  shoot laser from player up speed 120 size 7
end

every 1.1
  shoot fire from boss to player speed 45 size 9
end

when laser touches boss
  remove laser
  boss.health - 1
  sound hit
  if boss.health < 1
    explode boss
    win "Space is safe"
  end
end

when player touches fire
  remove fire
  lives - 1
  flash red
  shake 14
end`],['קופצים על מדפים',`title "Jump Up"
background candy
music fast
player frog at 15 90 size 11 speed 55
controls platform
gravity 170

platform at 45 80 width 26
platform at 78 66 width 26
platform at 40 52 width 26
platform at 14 38 width 24
platform at 60 26 width 30

make candy at 45 74 size 8
make candy at 78 60 size 8
make candy at 40 46 size 8
make candy at 14 32 size 8
make trophy at 66 19 size 13
make bee at 50 36 size 9
bee patrols 25

when player touches candy
  score + 1
  remove candy
  sound coin
end

when player touches bee
  move player to 15 90
  sound hit
end

when player touches trophy
  win "{score} candies"
end`],['בלי קוד בכלל',`// כאן אין אף פקודה. כותבים מה רוצים, ולוחצים להריץ
תעשה רקע של ים ודולפין שאני מזיז עם האצבע
דגים שוחים מהצדדים, וכל דג שאני תופס נותן נקודה
כל כמה שניות מגיע כריש שרודף אחריי, ואם הוא נוגע בי הפסדתי
אחרי 15 דגים ניצחתי ויש זיקוקים`]],
/* [פקודה לדוגמה, מה היא עושה] */
REF=[['התחלה',[['title "My Game"','השם של המשחק'],['background space','רקע: day, night, space, sea, forest, desert, city, snow, lava, candy, sunset, grass, cave, grid'],['music happy','מוזיקה: happy, boss, calm, fast, spooky, off'],['player cat at 50 80 size 12 speed 60','הדמות שלך. המיקום באחוזים מהמסך'],['controls arrows','איך משחקים: arrows, sides, fly, drag, platform, none'],['gravity 150','כוח משיכה'],['lives 3','חיים. כשנגמרים, מפסידים'],['timer 30','שעון שיורד לאפס']]],
['דברים על המסך',[['make ghost at 20 20 size 14','יוצר משהו'],['make coin at random count 5','יוצר כמה, במקומות אקראיים'],['spawn rock every 1 from top speed 40','יוצר שוב ושוב, מלמעלה או מהצדדים'],['wall at 50 50 width 6 height 30','קיר'],['platform at 50 70 width 30','מדף לעמוד עליו'],['text "Score {score}" at 50 10 size 8','טקסט. בתוך { } מופיע ערך'],['button "Fire" at 82 88','כפתור']]],
['תנועה',[['ghost chases player 20','רודף'],['mouse flees player 25','בורח'],['ball bounces 40','קופץ מהקירות'],['bird patrols 30','הולך הלוך ושוב'],['bee wanders 20','מסתובב לבד'],['star spins 90','מסתובב סביב עצמו'],['move player left 5','מזיז'],['shoot laser from player up speed 100','יורה'],['shoot fire from ghost to player speed 40','יורה לכיוון מישהו'],['jump 90','השחקן קופץ']]],
['מתי דברים קורים',[['when player touches coin\n  score + 1\n  remove coin\nend','כשנוגעים. כל בלוק נגמר ב-end'],['when tap\n  jump\nend','כשנוגעים במסך'],['when button "Fire"\n  shoot laser from player up\nend','כשלוחצים על כפתור'],['when score = 10\n  win "Yes!"\nend','כשמשהו נהיה נכון'],['every 2\n  sound beep\nend','כל כמה שניות'],['after 5\n  say player "Go!"\nend','פעם אחת, אחרי זמן'],['forever\n  star.y = star.y - 1\nend','כל הזמן'],['if score > 5\n  flash gold\nelse\n  shake\nend','תנאי'],['repeat 5\n  make star at random\nend','חוזר כמה פעמים'],['each ghost\n  ghost.size = random(8, 20)\nend','על כל אחד מהם']]],
['פעולות',[['score + 1','נקודה'],['lives - 1','מוריד חיים'],['set power = 5','משתנה משלך'],['player.speed = 90','משנה תכונה: x, y, size, speed, angle, color, health'],['remove coin','מעלים'],['explode ghost red','מפוצץ'],['grow player 2','מגדיל. יש גם shrink'],['say player "Hi!"','בועת דיבור'],['sound coin','צליל: coin, jump, boom, win, lose, laser, pop, hit, magic, beep'],['shake 10','רעידה'],['flash red','הבזק'],['win "Yes!"','ניצחון'],['lose "Oops"','הפסד']]],
['דמות משלך',[['sprite hero\n  .rrrr.\n  .fkfk.\n  .ffff.\n  bbbbbb\n  .b..b.\nend\nplayer hero at 50 80','מציירים באותיות. כל אות היא צבע, ונקודה היא ריק']]]],
CHIPS=['player cat at 50 80','make coin at random count 5','spawn rock every 1 from top speed 40','when player touches coin\n  score + 1\n  remove coin\nend','ghost chases player 20','when tap\n  jump\nend','every 2\n  \nend','text "Score {score}" at 50 10','background space','lives 3','win "Yes!"'],
ERR={none:'כדי להבין שורות שהן לא פקודות צריך חיבור ל-Claude, והוא לא זמין כאן.',not_granted:'כדי להבין שורות שהן לא פקודות צריך לאשר גישה בחלון שנפתח.',rate_limited:'היו הרבה בקשות. מנסים שוב בעוד כמה דקות.',part:'חלק מהשורות לא הצלחתי להפוך למשחק. אפשר לנסח אותן אחרת.',refused:'את זה אי אפשר לבנות כאן. מנסים רעיון אחר.',cancelled:''},
IC={play:'<path d="M8 5l12 7-12 7z" fill="currentColor"/>',plus:'<path d="M12 5v14M5 12h14"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',bin:'<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',wand:'<path d="M5 19L15 9M17 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM7 5l.6 1.600L9 7l-1.400.6L7 9l-.6-1.400L5 7l1.400-.4z"/>'},sv=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const mute={sound(){},music(){}},thumb=(c,pr)=>{const g=c.getContext('2d');try{const W=new C.World(C.build(pr).ast,mute,c.height/c.width,0);for(let i=0;i<70&&!W.over;i++)W.step(1/60);W.ps_=[];W.shk=0;W.fl=null;C.paint(g,W,c.width,c.height,1)}catch(e){C.back(g,{bg:['grid']},c.width,c.height,1)}};
const app=(body,X)=>{const st=X.st,K=st.kod=st.kod||{p:[]},E=X.esc,root=body.parentElement,AR=root.querySelector('#apR'),AT=root.querySelector('#apT');let dead=false,stop=null,ab=null,cur=null,tab='code',mus=null;const q=s=>body.querySelector(s),all=(s,f)=>body.querySelectorAll(s).forEach(f),
 leave=()=>{stop&&stop();stop=null;ab&&ab.abort();ab=null;root.classList.remove('bare')},back=(t,f)=>{AR.innerHTML=t?`<button id="bk">${t}</button>`:'';if(t)AR.firstChild.onclick=f},ttl=pr=>{const m=/^\s*title\s+["“”״]([^"“”״]+)/im.exec(pr.c);return m?m[1]:''},
 mk=(n,c)=>{if(K.p.length>=40){X.say('יש כבר 40 משחקים. מוחקים אחד כדי להוסיף');return null}const p={id:Date.now(),n,c,w:{},at:Date.now(),b:0};K.p.unshift(p);X.save();return p},
 home=()=>{leave();cur=null;AT.textContent='קודון';back('');body.scrollTop=0;const P=[...K.p].sort((a,b)=>b.at-a.at);
  body.innerHTML=`<div class="kdn"><button class="kd-new">${sv('plus')}<span><b>משחק חדש</b><small>כותבים פקודות באנגלית, או סתם מה שרוצים שיקרה</small></span></button>${P.length?`<h2>המשחקים שלי</h2><div class="kd-g">${P.map(p=>`<div><button data-e="${p.id}" aria-label="עריכה: ${E(p.n)}"><canvas width="300" height="360" data-c="${p.id}"></canvas></button><button class="kd-go" data-p="${p.id}" aria-label="לשחק: ${E(p.n)}">${sv('play')}</button><b dir="auto">${E(p.n)}</b><small>${p.b?'שיא '+p.b:'עוד אין שיא'}</small></div>`).join('')}</div>`:''}<h2>להתחיל ממשחק מוכן</h2><div class="kd-g">${TPL.map((t,i)=>`<div><button data-t="${i}" aria-label="${t[0]}">${i<5?`<canvas width="300" height="360" data-tc="${i}"></canvas>`:`<span class="kd-w" dir="rtl">${E(t[1].split('\n').slice(1,4).join(' '))}</span>`}</button><b>${t[0]}</b></div>`).join('')}</div><p class="kd-f">המשחקים נשמרים רק במכשיר הזה. שורות שהן לא פקודות נשלחות ל-Claude יחד עם הקוד, והוא הופך אותן לפקודות.</p></div>`;
  all('[data-c]',c=>thumb(c,K.p.find(p=>p.id==c.dataset.c)));all('[data-tc]',c=>thumb(c,{c:TPL[c.dataset.tc][1],w:{}}));q('.kd-new').onclick=()=>{const p=mk('משחק '+(K.p.length+1),'');if(p){tab='code';edit(p)}};all('[data-e]',b=>b.onclick=()=>{tab='code';edit(K.p.find(p=>p.id==b.dataset.e))});all('[data-p]',b=>b.onclick=()=>run(K.p.find(p=>p.id==b.dataset.p),home));all('[data-t]',b=>b.onclick=()=>{const t=TPL[b.dataset.t],p=mk(t[0],t[1]);if(p){tab='code';edit(p)}})},
 stat=pr=>{const p=C.parse(pr.c),n=p.lines.filter(l=>l.k=='cmd').length,w=p.wishes.length,nw=p.wishes.filter(x=>!pr.w[x.t]).length;return{p,h:!pr.c.trim()?'עוד לא כתבת כלום':[n?n==1?'פקודה אחת':n+' פקודות':'',w?`<i>${w==1?'בקשה אחת במילים':w+' בקשות במילים'}${nw?'':', מוכנות'}</i>`:''].filter(Boolean).join(' · ')||'רק הערות'}},
 edit=pr=>{leave();cur=pr;AT.textContent='';back('למשחקים',home);body.scrollTop=0;body.innerHTML=`<div class="kdn kd-ed"><div class="kd-n"><input maxlength="28" aria-label="שם המשחק" value="${E(pr.n)}"><button data-dup aria-label="לשכפל">${sv('copy')}</button><button data-del aria-label="למחוק">${sv('bin')}</button></div><div class="kd-t" role="tablist">${[['code','הקוד'],['got','מה הבנתי'],['ref','פקודות']].map(([k,t])=>`<button role="tab" data-tb="${k}" aria-selected="${tab==k}">${t}</button>`).join('')}</div><div class="kd-b"></div><div class="kd-r"><span class="kd-s"></span><button class="kd-run">${sv('play')}להריץ</button></div></div>`;
  let sure=0,sT;q('.kd-n input').onchange=e=>{pr.n=e.target.value.trim()||'משחק';pr.at=Date.now();X.save()};q('[data-dup]').onclick=()=>{const p=mk((pr.n+' 2').slice(0,28),pr.c);if(p){p.w={...pr.w};X.save();X.say('שוכפל');edit(p)}};q('[data-del]').onclick=()=>{if(!sure){sure=1;X.say('נוגעים שוב כדי למחוק את המשחק');setTimeout(()=>sure=0,3500);return}K.p=K.p.filter(p=>p!=pr);X.save();home()};q('.kd-run').onclick=()=>run(pr,()=>edit(pr));all('[data-tb]',b=>b.onclick=()=>{tab=b.dataset.tb;all('[data-tb]',x=>x.setAttribute('aria-selected',x==b));pane()});
  const S=()=>{const e=q('.kd-s');if(e)e.innerHTML=stat(pr).h},put=t=>{const a=q('textarea');if(a){const s=a.selectionStart,v=a.value,p=v.lastIndexOf('\n',s-1)+1,l=v.slice(p).split('\n')[0],at=l.trim()?p+l.length:p,ins=(l.trim()?'\n':'')+t;a.value=v.slice(0,at)+ins+v.slice(l.trim()?at:p+l.length);const n=at+ins.length;a.focus();a.setSelectionRange(n,n);a.oninput()}else{pr.c=(pr.c.trimEnd()?pr.c.trimEnd()+'\n':'')+t+'\n';pr.at=Date.now();X.save();X.say('נוסף לסוף הקוד');S()}},
  pane=()=>{const B=q('.kd-b');if(tab=='code'){B.innerHTML=`<div class="kd-c">${CHIPS.map((c,i)=>`<button data-i="${i}" dir="ltr">${E(c.split('\n')[0])}</button>`).join('')}</div><textarea dir="auto" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" maxlength="12000" aria-label="הקוד של המשחק" placeholder="player cat at 50 80&#10;coins fall from the sky&#10;אם הרוח נוגעת בי הפסדתי"></textarea>`;const a=q('textarea');a.value=pr.c;const fit=()=>{a.style.height='auto';a.style.height=Math.max(a.scrollHeight+4,innerHeight*.42)+'px'};a.oninput=()=>{pr.c=a.value;pr.at=Date.now();fit();clearTimeout(sT);sT=setTimeout(()=>{X.save();if(!dead)S()},350)};a.onkeydown=e=>{if(e.key=='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();q('.kd-run').click()}};fit();all('[data-i]',b=>b.onclick=()=>put(CHIPS[b.dataset.i]))}
   else if(tab=='ref'){B.innerHTML=`<p class="kd-f">נוגעים בפקודה והיא נכנסת לקוד. במקום פקודה אפשר תמיד לכתוב מה שרוצים, בעברית או באנגלית.</p>${REF.map(([t,l],i)=>`<h3>${t}</h3><div class="kd-ref">${l.map((c,j)=>`<button data-r="${i},${j}"><code dir="ltr">${E(c[0])}</code><span>${c[1]}</span></button>`).join('')}</div>`).join('')}<h3>דמויות</h3><p class="kd-f">יש ${Object.keys(C.SP).length} דמויות לפי שם. אפשר גם לכתוב כל אימוג׳י, או צורה: ball, box, triangle, diamond, ring.</p><div class="kd-sp">${Object.entries(C.SP).map(([k,v])=>`<button data-sp="${k}"><i>${v}</i>${k}</button>`).join('')}</div>`;all('[data-r]',b=>b.onclick=()=>{const[i,j]=b.dataset.r.split(',');put(REF[i][1][j][0])});all('[data-sp]',b=>b.onclick=()=>put('make '+b.dataset.sp+' at 50 40'))}
   else{const p=C.parse(pr.c),out=[];for(let i=0;i<p.lines.length;i++){const l=p.lines[i];if(l.k=='cmt'){if(l.t.trim())out.push(`<div class="kd-l kd-m"><code dir="auto">${E(l.t.trim())}</code></div>`);continue}if(l.k=='cmd'){out.push(`<div class="kd-l"><code dir="ltr">${E(l.t)}</code></div>`);continue}if(l.k=='err'){out.push(`<div class="kd-l kd-x"><code dir="ltr">${E(l.t)}</code><p>${E(l.m||'')}</p></div>`);continue}const w=p.wishes.find(w=>w.i==i);if(!w)continue;const r=pr.w[w.t];out.push(`<div class="kd-l kd-y"><code dir="auto">${E(w.t)}</code>${r?`<p>${sv('wand')}${E(r.x||'הפך לפקודות:')}</p><pre dir="ltr">${E(r.c)}</pre><div><button data-k="${i}">להפוך לקוד שלי</button><button data-a="${i}">לתרגם שוב</button></div>`:`<p>${sv('wand')}זאת לא פקודה, אז אבין אותה כשתריצו.</p>`}</div>`)}B.innerHTML=out.length?`<p class="kd-f">לבן: פקודה. צהוב: מילים שלך, ומה שהן הפכו להיות.</p>${out.join('')}`:'<p class="kd-f">עוד אין קוד. כותבים משהו בלשונית "הקוד".</p>';all('[data-a]',b=>b.onclick=()=>{const w=p.wishes.find(w=>w.i==b.dataset.a);delete pr.w[w.t];X.save();run(pr,()=>edit(pr))});all('[data-k]',b=>b.onclick=()=>{const w=p.wishes.find(w=>w.i==b.dataset.k),n=w.t.split('\n').length,L=pr.c.split('\n');L.splice(w.i,n,'// '+w.t.split('\n')[0],...pr.w[w.t].c.split('\n'));pr.c=L.join('\n');pr.at=Date.now();X.save();X.say('עכשיו זה קוד שלך');pane();S()})}S()};pane()},
 /* ===== הרצה ===== */
 run=async(pr,ret)=>{if(ab)return;if(!pr.c.trim())return X.say('קודם כותבים משהו בקוד');document.activeElement&&document.activeElement.blur();
  if(C.build(pr).miss.length){const me=ab=new AbortController,o=document.createElement('div');o.className='kd-o';o.innerHTML=`<div role="status"><i class="kd-spin">${sv('wand')}</i><h2>מבין מה כתבת…</h2><p>הופך את המילים שלך לפקודות. זה יכול לקחת חצי דקה.</p><button>ביטול</button></div>`;body.append(o);let bad='';o.querySelector('button').onclick=()=>{me.abort();if(ab==me)ab=null;o.remove()};try{await C.translate(X,pr,me.signal,n=>{const h=o.querySelector('h2');if(h)h.textContent=n==1?'מבין את הבקשה שלך…':`מבין ${n} בקשות…`})}catch(e){bad=ERR[e&&e.code]??'משהו השתבש בדרך. ננסה שוב?'}if(dead||ab!=me)return;ab=null;X.save();
   if(bad||C.build(pr).miss.length){const n=C.build(pr).miss.length;if(!o.isConnected)return;o.innerHTML=`<div><h2>לא הכול הובן</h2><p>${bad||ERR.part}</p>${n?`<ul>${C.build(pr).miss.slice(0,4).map(m=>`<li dir="auto">${E(m.t.split('\n')[0])}</li>`).join('')}</ul>`:''}<button data-g>להריץ בלי ${n==1?'השורה הזאת':'השורות האלה'}</button><button data-b>לחזור לקוד</button></div>`;o.querySelector('[data-g]').onclick=()=>{o.remove();play(pr,ret)};o.querySelector('[data-b]').onclick=()=>{o.remove();edit(pr)};return}o.remove()}play(pr,ret)},
 play=(pr,ret)=>{leave();back('');root.classList.add('bare');body.scrollTop=0;body.innerHTML=`<div class="gk kd-p"><canvas class="gm" tabindex="-1" aria-label="${E(pr.n)}"></canvas><div class="kd-h"><button aria-label="לעצור ולחזור">${sv('x')}</button><b class="kd-sc"></b><span class="kd-lv"></span><b class="kd-tm"></b></div><div class="kd-end" hidden></div></div>`;
  const c=q('canvas'),g=c.getContext('2d'),end=q('.kd-end');let W,raf,last=0,gone=false,ended=0,mode='';const SX={coin:[[8,.12],[12,.2]],jump:[[5,.08],[9,.1]],boom:[[-12,.3],[-16,.4]],win:[[4,.15],[7,.15],[9,.15],[12,.4]],lose:[[5,.2],[2,.2],[-1,.4]],laser:[[14,.05],[8,.07]],pop:[[10,.08]],hit:[[-5,.12]],magic:[[7,.1],[11,.1],[14,.1],[16,.2]],beep:[[9,.12]]},MU={happy:{bpm:116,a:[0,3,-2,1],r:'0.2.4.2.3.1.0.2.',d:1},boss:{bpm:138,a:[-3,-3,-2,-5],r:'0.0.3.0.5.3.2.0.',w:'sawtooth',d:1},calm:{bpm:74,a:[0,-2,1,-1],r:'0...2...4...2...'},fast:{bpm:150,a:[0,2,-1,1],r:'0.4.2.4.3.4.2.1.',d:1},spooky:{bpm:88,a:[-4,-5,-4,-7],r:'0..1..3..1..0...'}};let ls={};
  const H={sound(s){const n=performance.now();if(n-(ls[s]||0)<60)return;ls[s]=n;(SX[s]||SX.pop).forEach(([k,d],i)=>setTimeout(()=>!gone&&X.note(X.hz(k),d,.1,s=='boom'||s=='hit'||s=='laser'?'sawtooth':'triangle'),i*75))},music(m){if(mode==m)return;mode=m;mus&&mus.off();mus=null;if(MU[m]){mus=SDA_KIT.music(X,MU[m]);mus.on()}}};
  const size=()=>{const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=w*d;c.height=h*d;if(W)W.R=h/w},fail=e=>{gone=true;cancelAnimationFrame(raf);mus&&mus.off();end.hidden=false;end.innerHTML='<div><h2>המשחק נתקע</h2><p>משהו בקוד לא הסתדר. בודקים בלשונית "מה הבנתי".</p><button data-b>לקוד</button></div>';end.querySelector('[data-b]').onclick=()=>edit(pr);console.warn(e)},
  start=()=>{ended=0;end.hidden=true;mode='';mus&&mus.off();mus=null;size();W=new C.World(C.build(pr).ast,H,c.height/c.width||1.6,pr.b||0);if(W.title)c.setAttribute('aria-label',W.title);last=0},
  hud=()=>{const v=W.v,u=W.used;q('.kd-sc').textContent=u.score?Math.round(v.score*10)/10:'';q('.kd-lv').textContent=u.lives?v.lives>5?'♥ '+v.lives:'♥'.repeat(Math.max(0,Math.round(v.lives))):'';q('.kd-tm').textContent=u.timer?Math.ceil(v.timer):''},
  over=()=>{const o=W.over,s=Math.round(W.v.score*10)/10,rec=W.used.score&&s>(pr.b||0);if(rec){pr.b=s;X.save()}mus&&mus.off();mus=null;mode='';end.hidden=false;end.innerHTML=`<div><h2>${o.w=='win'?'ניצחון!':o.w=='time'?'נגמר הזמן!':'נגמר המשחק'}</h2>${o.s?`<p dir="auto">${E(o.s)}</p>`:''}${W.used.score?`<b class="kd-big">${s}</b><small>${rec?'שיא חדש!':'השיא: '+(pr.b||0)}</small>`:''}<button data-g>עוד פעם</button><button data-b>${ret==home?'לתפריט':'לקוד'}</button></div>`;end.querySelector('[data-g]').onclick=()=>{try{start()}catch(e){fail(e)}};end.querySelector('[data-b]').onclick=()=>{leave();ret()}};
  /* מגע: ג'ויסטיק צף, צדדים, כפתורים של platform או גרירה */
  const PT=new Map,xy=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100]},ctl=()=>W.ctl||'arrows',inp=()=>{let j=[0,0];const k=ctl();W.ptr=null;for(const p of PT.values()){if(p.b)continue;if(k=='arrows'){const dx=p.x-p.x0,dy=(p.y-p.y0)*W.R,h=Math.hypot(dx,dy);if(h>2)j=[dx/Math.max(h,9),dy/Math.max(h,9)]}else if(k=='sides')j[0]=p.x<50?-1:1;else if(k=='platform'){if(p.y>70&&p.x<24)j[0]=-1;else if(p.y>70&&p.x<50)j[0]=1}else if(k=='drag')W.ptr=[p.x,p.y]}W.joy=j};
  c.onpointerdown=e=>{if(!W||W.over)return;try{c.setPointerCapture(e.pointerId)}catch(x){}const[x,y]=xy(e),b=W.tap(x,y);PT.set(e.pointerId,{x0:x,y0:y,x,y,b});if(ctl()=='platform'&&!b&&(x>=50||y<=70))W.hop();inp()};c.onpointermove=e=>{const p=PT.get(e.pointerId);if(!p||!W)return;[p.x,p.y]=xy(e);inp()};c.onpointerup=c.onpointercancel=e=>{PT.delete(e.pointerId);W&&inp()};
  const KN={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'space',a:'left',d:'right',w:'up',s:'down'},kd=e=>{if(!W)return;const k=KN[e.key]||e.key.toLowerCase();if(KN[e.key])e.preventDefault();if(!W.keys[k]){W.keys[k]=1;W.key(k)}},ku=e=>{if(W)delete W.keys[KN[e.key]||e.key.toLowerCase()]};addEventListener('keydown',kd);addEventListener('keyup',ku);const ro=new ResizeObserver(size);ro.observe(c);
  const pads=(w,h)=>{const k=ctl();g.save();if(k=='platform'){const b=(x,s)=>{g.globalAlpha=.42;g.fillStyle='#17112b';g.beginPath();g.arc(x/100*w,h*.89,w*.085,0,7);g.fill();g.globalAlpha=.95;g.fillStyle='#fff';g.beginPath();const X0=x/100*w,Y=h*.89,r=w*.036;s==2?(g.moveTo(X0,Y-r),g.lineTo(X0+r,Y+r*.7),g.lineTo(X0-r,Y+r*.7)):(g.moveTo(X0+s*r,Y),g.lineTo(X0-s*r*.7,Y-r),g.lineTo(X0-s*r*.7,Y+r));g.fill()};b(13,-1);b(35,1);b(86,2)}else if(k=='arrows'&&W.pl)for(const p of PT.values())if(!p.b){g.globalAlpha=.3;g.fillStyle='#fff';g.beginPath();g.arc(p.x0/100*w,p.y0/100*h,w*.1,0,7);g.fill();g.globalAlpha=.75;g.beginPath();const dx=p.x-p.x0,dy=(p.y-p.y0)*W.R,H_=Math.max(1,Math.hypot(dx,dy)/8);g.arc((p.x0+dx/H_)/100*w,p.y0/100*h+dy/H_/100*w,w*.045,0,7);g.fill()}g.restore()};
  const loop=n=>{if(gone)return;raf=requestAnimationFrame(loop);const dt=Math.min(.034,last?(n-last)/1000:0);last=n;try{if(!document.hidden){W.step(dt);W.fx(dt)}if(W.re){W.re=0;start()}C.paint(g,W,c.width,c.height,n/1000);if(!W.over)pads(c.width,c.height);hud();if(W.over&&!ended){ended=1;setTimeout(()=>!gone&&over(),W.over.w=='win'?1100:600)}}catch(e){fail(e)}};
  stop=()=>{gone=true;cancelAnimationFrame(raf);mus&&mus.off();mus=null;ro.disconnect();removeEventListener('keydown',kd);removeEventListener('keyup',ku)};q('.kd-h button').onclick=()=>{leave();ret()};try{start();raf=requestAnimationFrame(loop);c.focus({preventScroll:true})}catch(e){fail(e)}};
 home();return()=>{dead=true;leave();if(cur)X.save();AR.innerHTML=''}};
const css=document.createElement('style');css.textContent=`
.kdn{max-width:680px;margin:0 auto;padding:4px 16px calc(34px + env(safe-area-inset-bottom,0px));color:#fff}.kdn h2{font-size:34px;margin:26px 2px 11px}.kdn h3{font-size:28px;margin:22px 2px 8px}.kdn svg,.kd-o svg,.kd-p svg{width:24px;flex:none}.kd-f{font-size:16px;line-height:1.5;color:#c9e8da;margin:14px 2px}
.kd-new{display:flex;align-items:center;gap:16px;width:100%;background:#c8f04a;color:#0d2419;border-radius:30px 30px 30px 10px;padding:19px 20px;text-align:start}.kd-new svg{width:42px;stroke-width:3}.kd-new b{display:block;font-size:23px}.kd-new small{font-size:16px;line-height:1.35;display:block}
.kd-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:20px 13px}.kd-g>div{position:relative;min-width:0}.kd-g>div>button:first-child{display:block;width:100%;border-radius:26px 26px 26px 9px;overflow:hidden;padding:0;aspect-ratio:5/6;background:#0b1f17}.kd-g canvas{display:block;width:100%;height:100%}.kd-g>div>b{display:block;font-size:17.500px;margin-top:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:start}.kd-g small{font-size:15px;color:#c9e8da}.kd-go{position:absolute;left:10px;top:10px;width:54px;height:54px;padding:0;border-radius:50%;background:#c8f04a;color:#0d2419;display:grid;place-items:center;box-shadow:0 3px 12px #0006}.kd-go svg{width:29px;margin-left:3px}.kd-w{display:block;padding:18px 16px;background:#fff3b8;color:#2b1f05;font-size:16px;font-weight:700;line-height:1.5;height:100%;text-align:right;overflow:hidden}
.kd-ed{padding-bottom:110px}.kd-n{display:flex;gap:8px}.kd-n input{flex:1;min-width:0;height:50px;border:0;border-radius:18px;background:#1f5a42;color:#fff;font:700 30px Karantina,Assistant;padding:0 16px;user-select:text;-webkit-user-select:text}.kd-n button{width:50px;height:50px;padding:0;border-radius:50%;background:#1f5a42;color:#fff;display:grid;place-items:center}
.kd-t{display:flex;gap:6px;margin:12px 0}.kd-t button{flex:1;min-height:46px;border-radius:23px;color:#fff;font-weight:800;font-size:17px;background:#1f5a42}.kd-t [aria-selected=true]{background:#fff;color:#0d2419}
.kd-c{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;margin:0 -16px 9px;padding:0 16px;direction:ltr}.kd-c button{flex:none;min-height:44px;border-radius:14px;background:#0b2119;color:#c8f04a;font:600 14.500px ui-monospace,Menlo,Consolas,monospace;padding:0 13px;white-space:nowrap}
.kdn textarea{display:block;width:100%;box-sizing:border-box;resize:none;overflow:hidden;border:0;border-radius:24px 24px 24px 9px;background:#0b2119;color:#eafff4;padding:16px;font:500 16px/1.65 ui-monospace,Menlo,Consolas,"Courier New",Assistant,monospace;unicode-bidi:plaintext;text-align:start;white-space:pre-wrap;overflow-wrap:anywhere;caret-color:#c8f04a;outline:0;user-select:text;-webkit-user-select:text}.kdn textarea:focus{box-shadow:0 0 0 3px #c8f04a!important;outline:0!important}.kdn textarea::placeholder{color:#8fb8a6}
.kd-r{position:fixed;inset:auto 0 0;z-index:3;display:flex;align-items:center;gap:12px;background:#0b2119;padding:11px 16px calc(11px + env(safe-area-inset-bottom,0px))}.kd-s{flex:1;font-size:15.500px;font-weight:700;line-height:1.3}.kd-s i{font-style:normal;color:#ffe04a}.kd-run{display:flex;align-items:center;gap:8px;min-height:54px;border-radius:27px;background:#c8f04a;color:#0d2419;font-weight:800;font-size:20px;padding:0 28px 0 30px}
.kd-ref button{display:block;width:100%;text-align:start;background:#1f5a42;border-radius:18px 18px 18px 7px;color:#fff;padding:12px 14px;margin-bottom:7px}.kdn code,.kdn pre{font:600 15px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}.kd-ref code{display:block;color:#d8ff6a;text-align:left}.kd-ref span{font-size:16px;line-height:1.35;display:block;margin-top:3px}.kd-sp{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:6px}.kd-sp button{color:#fff;background:#1f5a42;border-radius:15px;padding:8px 2px;font:600 14px ui-monospace,Menlo,monospace;min-height:72px}.kd-sp i{display:block;font:30px/1.2 "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}
.kd-l{background:#fff;color:#0d2419;border-radius:12px;padding:7px 13px;margin-bottom:4px}.kd-l code{display:block;text-align:start;unicode-bidi:plaintext}.kd-m{background:none;color:#a8cdbc}.kd-l p{margin:7px 0 0;font-size:16px;font-weight:700;display:flex;gap:7px;align-items:flex-start;line-height:1.4}.kd-y{background:#ffe57a;border-radius:20px 20px 20px 7px;padding:13px 14px;margin:9px 0}.kd-y pre{background:#fff7d0;border-radius:13px;padding:10px 12px;margin:9px 0 10px;text-align:left}.kd-y div{display:flex;gap:7px;flex-wrap:wrap}.kd-y button{min-height:44px;border-radius:22px;background:#2b1f05;color:#fff;font-weight:800;padding:0 16px}.kd-y [data-a]{background:#fff7d0;color:#2b1f05}.kd-x{background:#ffd0d4}
.kd-o,.kd-end{position:fixed;inset:0;z-index:4;background:#06140ecc;display:grid;place-items:center;padding:20px}.kd-end{position:absolute}.kd-end[hidden]{display:none!important}.kd-o>div,.kd-end>div{width:min(350px,100%);background:#fff;color:#0d2419;border-radius:36px 36px 36px 12px;padding:24px 22px 18px;text-align:center;display:grid;justify-items:center;gap:6px}.kd-o h2,.kd-end h2{font-size:42px;line-height:1.05;margin:0}.kd-o p,.kd-end p{margin:0;font-size:17px;line-height:1.45}.kd-o ul{margin:4px 0;padding:0;list-style:none;font-weight:800}.kd-o button,.kd-end button{width:100%;min-height:54px;border-radius:27px;font-weight:800;font-size:18px;background:#e2efe8;color:#0d2419;margin-top:7px}.kd-o [data-g],.kd-end [data-g]{background:#c8f04a;font-size:20px}.kd-big{font:400 62px/1.1 Anton,Assistant}.kd-spin{width:78px;height:78px;border-radius:50%;background:#c8f04a;display:grid;place-items:center;animation:kdS 1.1s ease-in-out infinite alternate}.kd-spin svg{width:42px}@keyframes kdS{from{transform:rotate(-14deg)}to{transform:rotate(14deg) scale(1.08)}}
.kd-p{background:#0b2119}.kd-h{position:absolute;top:calc(env(safe-area-inset-top,0px) + 12px);left:12px;right:12px;display:flex;align-items:center;gap:14px;pointer-events:none;color:#fff;text-shadow:0 2px 0 #17112b,0 0 7px #17112b;font:400 27px Anton,Assistant;flex-direction:row}.kd-h button{pointer-events:auto;width:46px;height:46px;min-height:0;padding:0;border-radius:50%;background:#17112bb0;color:#fff;display:grid;place-items:center;text-shadow:none}.kd-lv{color:#ff5a6e}.kd-tm{margin-inline-start:auto;color:#ffe04a;margin-left:64px}`;document.head.append(css);
return{app,TPL,REF}})();
