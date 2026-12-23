// All sounds are synthesised.
let A=null,out,cbus,vbus,on=true,voice=true;
export const ctx=()=>on?A:null;export const bus=n=>n==='voice'?vbus:cbus;bus.duck=d=>{if(!A)return;const t=A.currentTime;cbus.gain.cancelScheduledValues(t);cbus.gain.setTargetAtTime(.62,t,.08);cbus.gain.setTargetAtTime(1,t+d,.35)};
// ---- crowd: recorded layers, driven by how loud the fight has made the room
const CB={};let cg={},cReady=null,chT=0,chant=null;
export function loadCrowd(){return cReady??=fetch('assets/crowd_audio.json').then(r=>r.json()).then(j=>Object.assign(CB,j)).catch(e=>{console.warn(e);cReady=null})}
const cb=async k=>{const l=CB[k];if(!l||!A)return null;if(l.b)return l.b;const x=atob(l.a),u=new Uint8Array(x.length);for(let i=0;i<x.length;i++)u[i]=x.charCodeAt(i);return l.b=await A.decodeAudioData(u.buffer)};
export function addCrowd(k,l){CB[k]=l}
async function loop(k){if(cg[k])return cg[k];const g=cg[k]={g:A.createGain()};g.g.gain.value=0;g.g.connect(cbus);const b=await cb(k);if(!b){delete cg[k];return null}const s=A.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=b.duration-.05;s.connect(g.g);s.start(0,Math.random()*b.duration);g.s=s;return g}
const set=(k,v,t=.6)=>{const g=cg[k];if(g&&A)g.g.gain.setTargetAtTime(v,A.currentTime,t)};
export const room={level:0,chantOn:null,beat:0};
export async function shot(k,v=1,rate=1,pan=0){if(!A||!on)return;const b=await cb(k);if(!b)return;const s=A.createBufferSource(),g=A.createGain();s.buffer=b;s.playbackRate.value=rate*(.96+Math.random()*.08);g.gain.value=v;s.connect(g);if(A.createStereoPanner){const p=A.createStereoPanner();p.pan.value=pan||(Math.random()-.5)*.5;g.connect(p);p.connect(cbus)}else g.connect(cbus);s.start()}
export function mood(h,dt){room.level+=(h-room.level)*Math.min(1,dt*2);if(!A||!CB.bed)return;if(!cg.bed){loop('bed');loop('cheer')}set('bed',.22+.38*room.level,.5);set('cheer',Math.max(0,room.level-.42)*.9,.5)}
export async function startChant(id,secs=7.2){if(!A||!on||room.chantOn)return;const k='ch_'+id,b=await cb(k);if(!b)return;const s=A.createBufferSource(),g=A.createGain();s.buffer=b;s.loop=true;s.loopEnd=3.2;const t=A.currentTime+.02;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.8,t+1.6);g.gain.setValueAtTime(.8,t+secs-1.5);g.gain.linearRampToValueAtTime(0,t+secs);s.connect(g);g.connect(cbus);s.start(t);s.stop(t+secs+.1);room.chantOn=id;room.t0=performance.now();s.onended=()=>{room.chantOn=null}}
export const audio={get on(){return on},set on(v){on=v;if(out)out.gain.value=v?.9:0;},get voice(){return voice},set voice(v){voice=v}};
let nb;
export function init(){if(A){A.resume?.();return}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const cp=A.createDynamicsCompressor();out=A.createGain();out.gain.value=on?.9:0;out.connect(cp);cp.connect(A.destination);
  nb=A.createBuffer(1,A.sampleRate*3,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  cbus=A.createGain();cbus.connect(out);vbus=A.createGain();vbus.gain.value=1.25;vbus.connect(out);loadCrowd()}
const ok=()=>A&&on;
function noise(t,d,f,q,g,type='bandpass',f2){const s=A.createBufferSource();s.buffer=nb;const b=A.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;const m=A.createGain();m.gain.setValueAtTime(g,t);m.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(m);m.connect(out);s.start(t,Math.random()*2,d+.05)}
function tone(t,d,f,f2,g,type='sine'){const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);const m=A.createGain();m.gain.setValueAtTime(g,t);m.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(m);m.connect(out);o.start(t);o.stop(t+d+.05)}
export const sfx={
 crowd(v){room.level=v*4},
 roar(k=1){room.level=Math.min(1,room.level+k*.5);shot(k>.9?'roar3':k>.5?'roar2':Math.random()<.5?'ooh1':'roar1',.35+k*.5)},
 ooh(k=1){shot(Math.random()<.5?'ooh1':'ooh2',.4+.4*k)},boo(){shot('boo',.7)},gasp(){shot('ooh2',.6,1.12)},claps(k=.5){shot('claps',k)},
 whoosh(k=1){if(!ok())return;noise(A.currentTime,.16,500,1.1,.10*k,'bandpass',1900)},
 punch(k=1){if(!ok())return;const t=A.currentTime;k=Math.min(1.6,k);tone(t,.12+.05*k,150,46,.55*k);noise(t,.05,2300,.8,.45*k,'bandpass',900);noise(t,.10,420,.7,.5*k,'lowpass',160)},
 kick(k=1){if(!ok())return;const t=A.currentTime;tone(t,.18,120,38,.7*k);noise(t,.045,1500,.6,.75*k,'bandpass',700);noise(t+.004,.14,320,.6,.55*k,'lowpass',120)},
 block(){if(!ok())return;const t=A.currentTime;tone(t,.08,210,90,.25);noise(t,.05,900,.8,.28,'bandpass',420)},
 fall(){if(!ok())return;const t=A.currentTime;tone(t,.35,82,30,.9);noise(t,.22,240,.5,.7,'lowpass',80);noise(t+.02,.3,900,.6,.10)},
 step(){if(!ok())return;noise(A.currentTime,.05,300,.7,.035,'lowpass',140)},
 horn(){if(!ok())return;const t=A.currentTime;for(const f of[233,349,466])for(const u of[1,1.006]){const o=A.createOscillator();o.type='sawtooth';o.frequency.value=f*u;const m=A.createGain(),l=A.createBiquadFilter();l.type='lowpass';l.frequency.value=1500;m.gain.setValueAtTime(0,t);m.gain.linearRampToValueAtTime(.09,t+.03);m.gain.setValueAtTime(.09,t+.95);m.gain.linearRampToValueAtTime(0,t+1.15);o.connect(l);l.connect(m);m.connect(out);o.start(t);o.stop(t+1.2)}},
 clack(){if(!ok())return;for(const d of[0,.16,.32])noise(A.currentTime+d,.05,1900,3,.5)},
 ui(){if(!ok())return;tone(A.currentTime,.06,520,780,.06,'triangle')},
 sel(){if(!ok())return;const t=A.currentTime;tone(t,.1,180,70,.4);noise(t,.06,1600,.8,.2)},
 beat(){if(!ok())return;const t=A.currentTime;tone(t,.14,62,40,.5);tone(t+.2,.14,56,38,.35)}};
