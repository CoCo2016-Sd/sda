/* עיבוד צבע (Color Grading): לכל שעה, מזג אוויר, עיר ומקום יש גוון משלו, כמו בסרט.
   זה יושב בתוך מיפוי הצבע שכבר קיים, ולכן אין עוד שלב ציור וזה עובד בכל האיכויות.
   המצב נשלח בתוך מספר החשיפה: החלק השלם הוא הקוד, והשבר הוא חצי מהחשיפה */
import {THREE,G,smooth,clamp} from './core.js';import * as W from './world.js';
{const C=THREE.ShaderChunk,k='tonemapping_pars_fragment',s=C[k],i=s.indexOf('vec3 ACESFilmicToneMapping'),e='return saturate( color );',a=s.indexOf('color *= toneMappingExposure / 0.6;',i),b=s.indexOf(e,a);
 if(i<0||a<0||b<0)console.warn('grade: chunk changed');else C[k]=s.slice(0,i)+`
/* שחור נשאר שחור בדיוק, כדי ששכבות אור שקופות לא יקבלו מסגרת */
vec3 grade(vec3 c,float q){float n=mod(q,16.)/15.;q=floor(q/16.);float d=mod(q,16.)/15.;q=floor(q/16.);float r=mod(q,8.)/7.;q=floor(q/8.);float l=mod(q,4.),y=floor(q/4.);
vec3 a,b;float k,t;
if(l<.5){a=mix(mix(vec3(.96,1.,1.04),vec3(1.02,.98,1.1),d),vec3(.94,1.01,1.15),n);b=mix(mix(vec3(1.025,1.005,.975),vec3(1.1,1.,.86),d),vec3(1.055,1.,.92),n);k=mix(mix(.19,.15,d),.03,n);t=mix(1.08,1.07,n);
a=mix(a,vec3(.94,1.,1.07),r*.7);b=mix(b,vec3(.965,1.,1.025),r*.7);t=mix(t,.86,r);
if(y>1.5)b*=vec3(1.03,1.,.95);else if(y>.5)a*=vec3(.97,1.01,1.025);}
else if(l<1.5){a=vec3(1.02,.98,.97);b=vec3(1.035,1.,.945);k=.22;t=1.07;}
else if(l<2.5){a=vec3(.93,1.,1.06);b=vec3(.975,1.01,1.);k=.2;t=.92;}
else{a=vec3(.95,.92,1.15);b=vec3(1.06,.97,1.05);k=.26;t=1.15;}
c=sqrt(c);float m=dot(c,vec3(.25,.62,.13));c=max(mix(vec3(m),c,t),0.);c*=mix(a,b,smoothstep(.1,.85,m));c=min(c,1.);c=mix(c,c*c*(3.-2.*c),k);return c*c;}
`+s.slice(i,a)+'color *= fract( toneMappingExposure ) * 2. / 0.6;'+s.slice(a+35,b)+'return grade( saturate( color ), floor( toneMappingExposure ) );'+s.slice(b+e.length)}
const WARM={pent:1,gala:1},COLD={police:1,bank:1,hbank:1,tunnel:1,ware:1,hware:1,studio:1},q=(v,n)=>Math.round(clamp(v)*n);
export const look={base:1.02};
export function gradeTick(ren){const z=G.zone,h=((G.hour%24)+24)%24,d=smooth(15.4,17.6,h)*(1-smooth(19,20.3,h))+smooth(5,6,h)*(1-smooth(6.8,8.6,h)),l=!z?0:z.club?3:WARM[z.id]||z.shop?1:COLD[z.id]?2:0,y=W.AR.id=='jer'||W.AR.id=='eil'?2:W.AR.id=='hai'?1:0,out=!z?.dark;
 ren.toneMappingExposure=look.base/2+q(out?G.night||0:0,15)+16*q(out?d:0,15)+256*q(out?W.U.rain.value:0,7)+2048*l+8192*y}
