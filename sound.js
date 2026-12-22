// All sounds are synthesised.
let A=null,out,crowdG,crowdF,on=true,voice=true;
export const audio={get on(){return on},set on(v){on=v;if(out)out.gain.value=v?.9:0;if(!v)speechSynthesis?.cancel?.()},get voice(){return voice},set voice(v){voice=v;if(!v)try{speechSynthesis.cancel()}catch(e){}}};
let nb;
export function init(){if(A){A.resume?.();return}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const cp=A.createDynamicsCompressor();out=A.createGain();out.gain.value=on?.9:0;out.connect(cp);cp.connect(A.destination);
  nb=A.createBuffer(1,A.sampleRate*3,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // crowd bed
  crowdG=A.createGain();crowdG.gain.value=.0;crowdG.connect(out);for(const[f,q,g]of[[420,.7,.5],[900,.8,.28],[1700,1.2,.10]]){const s=A.createBufferSource();s.buffer=nb;s.loop=true;s.playbackRate.value=.6+Math.random()*.5;const b=A.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;const m=A.createGain();m.gain.value=g;const l=A.createOscillator(),lg=A.createGain();l.frequency.value=.13+Math.random()*.4;lg.gain.value=g*.35;l.connect(lg);lg.connect(m.gain);l.start();s.connect(b);b.connect(m);m.connect(crowdG);s.start()}}
const ok=()=>A&&on;
function noise(t,d,f,q,g,type='bandpass',f2){const s=A.createBufferSource();s.buffer=nb;const b=A.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;const m=A.createGain();m.gain.setValueAtTime(g,t);m.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(m);m.connect(out);s.start(t,Math.random()*2,d+.05)}
function tone(t,d,f,f2,g,type='sine'){const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);const m=A.createGain();m.gain.setValueAtTime(g,t);m.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(m);m.connect(out);o.start(t);o.stop(t+d+.05)}
export const sfx={
 crowd(v,t=1.2){if(!A)return;crowdG.gain.cancelScheduledValues(A.currentTime);crowdG.gain.setTargetAtTime(v,A.currentTime,t/3)},
 roar(k=1){if(!ok())return;const t=A.currentTime;crowdG.gain.cancelScheduledValues(t);crowdG.gain.setTargetAtTime(.10+.32*k,t,.07);crowdG.gain.setTargetAtTime(.085,t+.5+k*1.6,.9);noise(t+.05,.9+k,700,.8,.10*k,'bandpass',1100)},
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
export function say(txt,{rate=1,pitch=.75,cut=true}={}){if(!on||!voice||!window.speechSynthesis)return;try{if(cut)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang='en-US';const v=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));u.voice=v.find(v=>/male|daniel|guy|david|george|fred|aaron/i.test(v.name)&&!/female/i.test(v.name))||v[0]||null;u.rate=rate;u.pitch=pitch;u.volume=1;speechSynthesis.speak(u)}catch(e){}}
