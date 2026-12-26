/* מצב סרטון: ססדוב מריץ את העיר האמיתית כשבוט משחק. לא נוגע בשמירה של השחקן */
if(/^sda-(video|short)$/.test(window.name)){
 Storage.prototype.setItem=()=>{};sv.mute=1;
 const css=document.createElement('style');css.textContent='#hud,#pad,#cap,#home,#ask,#load,#toast,#chap,#veil{display:none!important}#big{opacity:.9}';document.head.append(css);
 let cur=null,t=0,stuck=0,side=0,sj=1,lastG=null,co=null,wt=0,goalP=null,goalT=0;
 frame=()=>{};audio=()=>{};
 fail=()=>{G.mode='play';if(G.hp!=null)G.hp=Math.max(3,G.hp);P.inv=T+2};
 win=()=>{if(G.mode==='win')return;G.mode='win';wt=0;npcs.forEach(n=>{n.up=9;n.set('laugh')});pl.set('laugh')};
 ask=(q,o)=>{const f=o[R()*o.length|0];G.mode='play';if(f)try{f[1]()}catch(e){}};
 title=()=>{};
 const load=c=>{cur=c;t=0;if(rule)try{leave()}catch(e){}const i=CITIES.findIndex(x=>x.id===c.city);G.mode='title';enter(i<0?0:i);play();P.h=PI;G.cd=0;lastG=null;goalP=null;stuck=0;co=null;if(c.story){co=person({shirt:'#b05ad8',hair:'#5a2a16',long:1,pants:'#2f4f7a',skin:'#f1b98a'});co.position.set(P.x+1.4,.1,P.z+1);scene.add(co)}for(let k=0;k<20;k++)one(1/30)};
 /* הבוט: הולך למטרה של העיר, קופץ כשנתקע, ולוחץ על הפעולה כשהיא מופיעה */
 const bot=dt=>{if(G.mode!=='play')return;let g=null;try{g=rule&&rule.target()}catch(e){}g=g&&(g.position||g);if(!g||!isFinite(g.x)){if(!goalP||(goalT-=dt)<0||Math.hypot(goalP.x-P.x,goalP.z-P.z)<2){const[x,z]=spot(9,26);goalP={x,z};goalT=7}g=goalP}
  const dx=g.x-P.x,dz=g.z-P.z,d=Math.hypot(dx,dz);let a=Math.atan2(-dx,-dz);if(side>0){side-=dt;a+=sj*1.3}let q=(a-yaw)%(2*PI);if(q>PI)q-=2*PI;if(q<-PI)q+=2*PI;yaw+=q*Math.min(1,dt*4.5);inp.x=0;inp.y=d>1.1&&!G.fz?1:0;
  if(inp.y&&P.sp<2.2&&!G.fz){stuck+=dt;if(stuck>.45){jump();side=.9;sj=R()<.5?-1:1;stuck=0}}else stuck=0;if((g.y0||g.y||0)>P.y+1.4&&d<3||R()<dt*.22)jump();
  if(G.near&&R()<dt*3){const f=G.near[1];G.near=null;try{f()}catch(e){}}};
 /* במאי: מחליף זוויות צילום כל כמה שניות */
 const buddy=dt=>{const b=co.position,h=P.h,tx=P.x+Math.cos(h)*1.2-Math.sin(h)*.6,tz=P.z-Math.sin(h)*1.2-Math.cos(h)*.6,dx=tx-b.x,dz=tz-b.z,d=Math.hypot(dx,dz),v=Math.min(d,dt*Math.max(2,d*3.4));if(d>.08){b.x+=dx/d*v;b.z+=dz/d*v}if(d>9){b.x=tx;b.z=tz}b.y+=(P.y-b.y)*Math.min(1,dt*8);const m=({n:'smile',l:'laugh',h:'shock',s:'sad',v:'love',y:'sly'})[(cur.moods||'n')[Math.min((cur.moods||'n').length-1,Math.floor(t/(cur.ml||6)))]]||'smile';co.set(m);pl.set(m);turn(co,d>.4?Math.atan2(dx,dz):h,dt,8);co.anim(dt,d>.4?v/dt:0,!P.on,0)};
 const clear=(a,far)=>{const X=Math.sin(a),Z=Math.cos(a);let r=2;while(r<far&&!solids.some(q=>!q.car&&!q.st&&Math.abs(P.x+X*(r+.5)-q.x)<q.w+.7&&Math.abs(P.z+Z*(r+.5)-q.z)<q.d+.7&&q.h>1))r+=.3;return r};
 const cam0=camera;camera=dt=>{if(cur.story){const L=cur.ml||6,s=Math.floor(t/L),u=t%L/L,y=P.y+1.35;if(s%4===1||s%4===3){const a=P.h+(s%8<4?.5:-.6)+u*.3,r=clear(a,innerWidth<innerHeight?6:4.6);cam.position.set(P.x+Math.sin(a)*r,y+.9+(6-r)*.35,P.z+Math.cos(a)*r);cam.lookAt((P.x+co.position.x)/2,y-.05,(P.z+co.position.z)/2);return}if(s%4===2){pit=.45;cam0(dt);return}}
  const L=cur.short?5:7,s=Math.floor(t/L)%4,u=t%L/L,y=P.y+1.4;if(s===0&&t<L){const a=.7+u*1.1,r=26-u*9;cam.position.set(P.x*.3+Math.sin(a)*r,11-u*4,P.z*.3+Math.cos(a)*r);cam.lookAt(P.x*.4,3,P.z*.4);return}
  if(s===2){const a=P.h+PI*.75+u*.9,X=Math.sin(a),Z=Math.cos(a);let r=1.6;while(r<5.2&&!solids.some(q=>!q.car&&!q.st&&Math.abs(P.x+X*(r+.5)-q.x)<q.w+.7&&Math.abs(P.z+Z*(r+.5)-q.z)<q.d+.7&&q.h>1))r+=.3;cam.position.set(P.x+X*r,y+1.5+(5.2-r)*.6,P.z+Z*r);cam.lookAt(P.x,y,P.z);return}
  if(s===3){const a=yaw+.5,r=15;cam.position.set(P.x+Math.sin(a)*r,15,P.z+Math.cos(a)*r);cam.lookAt(P.x,1,P.z);return}pit=.5;cam0(dt)};
 const one=dt=>{T+=dt;t+=dt;try{bot(dt);if(cur.story)P.slow=.62;tick(dt);if(co)buddy(dt);if(cur.story&&arrow)arrow.visible=false}catch(e){window.__err=String(e&&e.stack||e);if(rule)rule=null}if(G.mode==='win'&&(wt+=dt)>3.5){const c=cur,k=t;load(c);t=k}if(G.mode==='intro'||G.mode==='fail')play()};
 const go=()=>{$('load').hidden=true;size();parent.hvReady&&parent.hvReady({at(c,want){if(cur!==c||want<t-.5)load(c);let n=0;if(want-t>1)t=want-.05;while(t<want&&n++<4)one(Math.min(.045,want-t));ren.render(scene,cam)},ids:()=>CITIES.map(c=>[c.id,c.n,c.card,c.say]),cats:()=>CATS.map(c=>[c.n,c.col,c.ids]),st:()=>[G.id,G.mode,t,P.x,P.z,window.__err]},'ct')};
 addEventListener('load',()=>setTimeout(go,0));
}
