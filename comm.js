// Two-man booth: Cole Maddox (play-by-play) and Big Dom Rainey (former champion). Both are fictional.
import {ctx,bus} from './sound.js';
const R=Math.random,pick=a=>a[Math.floor(R()*a.length)];
let L={},packs={},cur=null,last={},tEnd=0,cbSub=()=>{},gen=0,pend=null;
export const comm={on:true,subs:true};
export async function loadPack(n){return packs[n]??=fetch(`assets/v_${n}.json`).then(r=>{if(!r.ok)throw Error(n);return r.json()}).then(j=>{for(const k in j)L[n==='g'?k:n+':'+k]=j[k];return j}).catch(e=>{delete packs[n];console.warn('voice',n,e)})}
export const onSub=f=>cbSub=f;
async function buf(l){if(l.b)return l.b;const s=atob(l.a),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return l.b=await ctx().decodeAudioData(u.buffer)}
export function stop(){gen++;pend=null;if(cur){try{const t=ctx().currentTime;cur.g.gain.cancelScheduledValues(t);cur.g.gain.setTargetAtTime(0,t,.03);cur.s.stop(t+.12)}catch(e){}cur=null}tEnd=0;cbSub(null)}
const now=()=>performance.now()/1000;
export const busy=()=>now()<tEnd;
// play clips in order. each id is one line; the next speaker overlaps slightly
export async function play(ids,pr=1){if(!ctx()||!comm.on)return false;const t=now();ids=ids.filter(i=>i&&L[i]);if(!ids.length)return false;if(t<tEnd&&cur&&cur.pr>=pr)return false;
  const g0=++gen;if(cur){const c=cur;try{const k=ctx().currentTime;c.g.gain.setTargetAtTime(0,k,.035);c.s.stop(k+.15)}catch(e){}cur=null}
  tEnd=t+1;for(let i=0;i<ids.length;i++){const l=L[ids[i]];let b;try{b=await buf(l)}catch(e){continue}if(gen!==g0)return true;last[ids[i]]=now();const A=ctx(),s=A.createBufferSource(),g=A.createGain();s.buffer=b;s.connect(g);g.connect(bus('voice'));s.start();cur={s,g,pr};bus.duck(b.duration);tEnd=now()+b.duration+.05;cbSub(comm.subs?l:null);await new Promise(r=>setTimeout(r,(b.duration-(i<ids.length-1?.06:0))*1000));if(gen!==g0)return true}
  cur=null;cbSub(null);tEnd=now()+.25;return true}
const fresh=(a,cd=22)=>{const t=now(),f=a.filter(i=>L[i]&&t-(last[i]||-99)>cd);return f.length?pick(f):null};
const N=f=>f.def.id+':',fem=f=>f.def.div==='f';
let quiet=0;
// react to something that just happened in the fight
export function react(e,F){const f=e.f,o=f&&f.opp,t=now(),two=p=>R()<p;
  switch(e.k){
   case'hit':{const c=[];if(e.id&&['superman','spinfist','spinkick','flyknee'].includes(e.id)&&e.d>7)return play([fresh(['sig1'],5)||'big2',two(.6)&&fresh(['sig2','big5'],15)],4);
     if(e.id==='headkick'&&e.d>7)return play([fresh(['hk1'],6)||'big3',two(.4)&&fresh(['big4','big5'])],4);
     if(e.d>8.4)return play([fresh(['big1','big2','big3',N(f)+'n'],12),two(.35)&&fresh(['big4','big5',N(f)+'n2'],30)],3);
     if(e.combo>=4&&two(.5))return play([fresh(['cmb1',N(f)+'p'],18),two(.4)&&fresh(['cmb2'],40)],2);
     if(e.counter&&e.d>4)return play([fresh(['cnt1','cnt2'],12)],2);
     if(busy()||t<quiet)return;quiet=t+1.4+R()*2.2;
     if(e.zone==='body')c.push('body1','body2','body3');else if(e.zone==='legs'){c.push('leg1','leg2');if(e.legs<55)c.push('leg3');if(e.legs<35)c.push('leg4')}else if(e.d>3)c.push('hit1','hit2','hit3',N(f)+'c','hit4','hit5');if(F.hype>.75)c.push('war1','war2');return play([fresh(c)],1)}
   case'rock':return play([R()<.5?N(f)+'h':(fresh(['rock3',fem(f)?'rock1f':'rock1'],6)),two(.7)&&fresh([fem(f)?'rock2f':'rock2','rock4'],14)],6);
   case'kd':return play([R()<.55?N(f)+'d':fresh(['kd1','kd2'],4),fresh(['kd3','kd4'],6)],8);
   case'up':return play([fresh(['up1'],10),two(.6)&&fresh(['up2'],40)],5);
   case'td':return play([R()<.6?N(f)+'t':'td1',two(.45)&&fresh(['td2'],50)],4);
   case'sprawl':return play([fresh(['spr1'],8),two(.4)&&fresh(['spr2'],40)],3);
   case'clinch':return play([fresh(['cli1','cli2'],16)],1);
   case'pass':return play([fresh(['pas1'],12),two(.4)&&fresh(['pas2'],40)],3);
   case'mount':return play([fresh(['mnt1'],8),two(.6)&&fresh(['mnt2'],30)],5);
   case'sweep':return play([fresh(['swp1'],8)],4);
   case'feet':return play([fresh(['gup1'],14)],2);
   case'gnp':if(e.st>16)return play([fresh(['gnp1'],9),two(.6)&&fresh(['gnp2'],16)],4);return busy()||two(.6)?0:play([fresh(['hit1','hit3','gnp1','gnp2'],14)],1);
   case'sub':return play([{rnc:'rnc1',armbar:'arm1',triangle:'tri1'}[e.kind],fresh(['sub1b','sub2b'],8)],7);
   case'escape':return play([fresh(['esc1'],6),two(.6)&&fresh(['esc2'],30)],7);
   case'block':return busy()||t<quiet?0:e.chk?play([fresh(['chk1'],25)],2):two(.25)&&play([fresh(['blk1'],35)],1);
   case'slip':return busy()||t<quiet?0:two(.5)&&play([fresh(['slip1','slip2'],18)],1);
   case'hkmiss':return play([fresh(['hkm'],14)],2);
   case'gbreak':return play([fresh(['gbr'],12)],3);
   case'taunt':return play([fresh(['tnt1'],12),two(.6)&&fresh(['tnt2'],40)],3);
   case'tired':return play([fresh(['tir1','tir2'],30)],1);
   case'slow':return play([fresh(['slow1','slow2','slow3'],25)],1);
   case'ten':return play(['ten1'],4)}}
export function idle(F){ // fill dead air with a scouting line
  if(busy()||now()<quiet+4)return;quiet=now()+5+R()*5;const f=pick(F.f);play([fresh([N(f)+'s',N(f.opp)+'s'],90)||(R()<.5&&fresh(['hit5','slow2'],60))],0)}
