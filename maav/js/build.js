/* בונה גיאומטריה: אוסף משטחים לרשת אחת לכל בלוק */
import {THREE} from './core.js';
const col=new THREE.Color();const T=12.8;
export class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.l=[];this.i=[]}
 quad(a,b,c,d,n,uv,color,layer=0){const k=this.p.length/3;for(const v of[a,b,c,d])this.p.push(v[0],v[1],v[2]);const N=n.length==4?n:[n,n,n,n];for(const v of N)this.n.push(v[0],v[1],v[2]);for(const v of uv)this.u.push(v[0],v[1]);col.set(color);for(let q=0;q<4;q++){this.c.push(col.r,col.g,col.b);this.l.push(layer)}this.i.push(k,k+1,k+2,k,k+2,k+3)}
 /* מנסרה ממצולע. נקודות נגד כיוון השעון במבט מלמעלה (x ימינה, z למטה נחשב הפוך, לכן בודקים שטח) */
 prism(P,y0,y1,o={}){const{layer=0,color='#fff',top='#cfcabf',tl=10,smooth=false,u0=0,bottom=false,v0=0,us=1,cap=true,vs=1}=o;let A=0;const n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}if(A<0)P=[...P].reverse();
  let u=u0;const nr=P.map((a,i)=>{const b=P[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return[dz/l,0,-dx/l]});
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-4)continue;const w=l/T*us;let na=nr[i],nb=na;if(smooth){const pr=nr[(i+n-1)%n],nx=nr[(i+1)%n],m=(p,q)=>{const d=p[0]*q[0]+p[2]*q[2];if(d<.55)return null;const v=[p[0]+q[0],0,p[2]+q[2]],h=Math.hypot(v[0],v[2]);return[v[0]/h,0,v[2]/h]};na=m(pr,nr[i])||nr[i];nb=m(nr[i],nx)||nr[i]}
   this.quad([b[0],y0,b[1]],[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]],[nb,na,na,nb],[[u+w,v0],[u,v0],[u,v0+(y1-y0)/T*vs],[u+w,v0+(y1-y0)/T*vs]],color,layer);u+=w}
  if(cap)this.cap(P,y1,1,top,tl);if(bottom)this.cap(P,y0,-1,color,0);return this}
 cap(P,y,s,color,layer){const k=this.p.length/3;col.set(color);for(const a of P){this.p.push(a[0],y,a[1]);this.n.push(0,s,0);this.u.push(a[0]/T,a[1]/T);this.c.push(col.r,col.g,col.b);this.l.push(layer)}for(let i=1;i<P.length-1;i++)s>0?this.i.push(k,k+i+1,k+i):this.i.push(k,k+i,k+i+1)}
 box(x0,z0,x1,z1,y0,y1,o){return this.prism([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y0,y1,o)}
 slab(x0,z0,x1,z1,y0,y1,color,o={}){return this.box(x0,z0,x1,z1,y0,y1,{color,top:color,tl:0,bottom:true,...o})}
 mesh(mat,cast=true){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('layer',new THREE.Float32BufferAttribute(this.l,1));g.setIndex(this.p.length/3>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;return m}}
export const circle=(x,z,r,n=32,a0=0,a1=Math.PI*2)=>{const P=[];const full=Math.abs(a1-a0-Math.PI*2)<1e-6;for(let i=0;i<(full?n:n+1);i++){const a=a0+(a1-a0)*i/n;P.push([x+Math.cos(a)*r,z+Math.sin(a)*r])}return P};
/* מלבן עם פינות מעוגלות: הסימן של הסגנון הבינלאומי */
export const rrect=(x0,z0,x1,z1,r,cs=[1,1,1,1],n=6)=>{const P=[];[[x1,z1,0],[x0,z1,1],[x0,z0,2],[x1,z0,3]].forEach(([x,z,q],i)=>{const sx=q==0||q==3?-1:1,sz=q<2?-1:1;if(!cs[i]){P.push([x,z]);return}const cx=x+sx*r,cz=z+sz*r;for(let k=0;k<=n;k++){const a=q*Math.PI/2+k/n*Math.PI/2;P.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r])}});return P};
/* חומר הבניינים: מערך מרקמים, זכוכית מחזירה אור וחלונות שנדלקים בלילה */
export function facadeMat(arr,U){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0});m.onBeforeCompile=s=>{s.uniforms.uA={value:arr};s.uniforms.uNight=U.night;s.uniforms.uWet=U.wet;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float layer;varying float vL;varying vec2 vU;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=layer;vU=uv;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 precision highp sampler2DArray;uniform sampler2DArray uA;uniform float uNight,uWet;varying float vL;varying vec2 vU;float gls;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
 .replace('#include <map_fragment>',`float ly=floor(vL+.5);vec4 tA=texture(uA,vec3(vU,ly));gls=tA.a;diffuseColor.rgb*=mix(tA.rgb,tA.rgb*1.05,gls);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness-uWet*.25,.07,gls*step(.5,ly)*(ly==8.||ly==11.?.55:1.));')
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=gls*(ly==3.||ly==4.?.75:.45);')
 .replace('#include <emissivemap_fragment>',`{vec2 ce=floor(vU*4.);float hh=h21(ce+ly*7.13);float shop=(ly==8.||ly==11.)?1.:0.;float dens=ly==3.||ly==4.||ly==9.?.36:.44;float lit=max(step(1.-dens*uNight,hh),shop*step(.08,uNight));vec2 f=fract(vU*4.);vec3 wc=mix(vec3(1.,.66,.34),vec3(1.,.86,.66),fract(hh*17.));wc=mix(wc,vec3(.62,.8,1.),step(.86,fract(hh*31.)));float gr=mix(.55,1.15,f.y);totalEmissiveRadiance+=wc*gls*lit*gr*uNight*(shop>.5?tA.rgb*4.2:vec3(mix(.35,1.15,fract(hh*53.))));}`)};return m}
