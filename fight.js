// The fight simulation: movement, strikes, defence, grappling, damage, AI.
import * as T from 'three';
import {Rig,mix,pose,NF,F as FI} from './rig.js';import * as MV from './moves.js';import {Ragdoll} from './ragdoll.js';import {clampCage,AP} from './arena.js';import {sfx} from './sound.js';
const {M,GP,GM,ST,EASE}=MV,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),R=Math.random,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),damp=(r,dt)=>1-Math.exp(-r*dt);
// distance (hips to hips, m) a technique wants at impact
const NEAR={jab:1.0,cross:1.0,hook:.74,rhook:.78,upper:.70,bjab:.98,bcross:.98,bhook:.74,lowkick:1.02,bodykick:1.06,headkick:1.04,teep:1.18,knee:.62,superman:1.05,spinfist:.92,spinkick:1.18,flyknee:.62,shoot:.78};
export const ZONE={head:'Kepala',body:'Badan',legs:'Kaki'};
const UNIT=['hs','la','ra','aw','aff','aa','bw','bff','ba'].map(k=>FI[k]);
const WA=new Float32Array(NF),WI=new Float32Array(NF);for(const k in FI){const i=FI[k],c=k[0];WA[i]=c==='h'?48:c==='c'?42:c==='n'?26:'lr'.includes(c)?66:62;WI[i]=c==='h'?17:c==='c'?15:c==='n'?13:'lr'.includes(c)?14:20}
const blankStats=()=>({thrown:0,landed:0,head:0,body:0,legs:0,dmg:0,kd:0,td:0,tda:0,sub:0,ctrl:0});
export const NAMES={jab:'Jab',cross:'Cross',hook:'Hook',rhook:'Overhand',upper:'Uppercut',bjab:'Jab badan',bcross:'Cross badan',bhook:'Hook badan',lowkick:'Tendangan kaki',bodykick:'Tendangan badan',headkick:'Tendangan kepala',teep:'Teep',knee:'Lutut',superman:'Superman punch',taunt:'Pamer',spinfist:'Spinning backfist',spinkick:'Spinning back kick',flyknee:'Flying knee',gjab:'Ground and pound',gcross:'Ground and pound',ghook:'Ground and pound',gelbow:'Siku',bpunch:'Pukulan dari bawah',cknee:'Lutut klinch',cpunch:'Dirty boxing',rnc:'Rear naked choke',armbar:'Armbar',triangle:'Triangle choke'};

export class Fighter{
  constructor(fight,m,def,side,stats){this.fight=fight;this.m=m;this.def=def;this.side=side;this.s=stats||def.s;this.rig=new Rig(m);this.sz=this.rig.leg/.93;this.mirror=!!def.south;this.ctl={fwd:0,side:0,block:false,low:false,press:[],tug:0};
    this.P=new Float32Array(NF);this.B=new Float32Array(ST);this.tmp=new Float32Array(NF);this.Q=new Float32Array(ST);this.Vq=new Float32Array(NF);this.mod={dmg:1,cost:1,reg:1,def:1,td:0};this.total=blankStats();this.reset(true)}
  reset(full){this.pos={x:0,y:0,z:0};this.vx=this.vz=0;this.yaw=0;this.mode='stand';this.act=null;this.buf=null;this.rag=null;this.hitT=0;this.rock=0;this.stun=0;this.slip=null;this.blockT=0;this.dash=0;this.guard=100;this.hold=null;this.pose=null;this.breath=R()*6;this.dead=false;this.lead=0;this.flash=0;this.lastHit=9;this.idle=0;
    if(full){this.hp={head:100,body:100,legs:100};this.sta=100;this.staMax=100;this.mom=0;this.kd=0;this.cut=0}
    this.rs=blankStats();this.add={hx:0,hy:0,hz:0,cy:0,cp:0,cr:0,ny:0,np:0,nr:0};this.av={hx:0,hy:0,hz:0,cy:0,cp:0,cr:0,ny:0,np:0,nr:0};
    this.pl={L:{p:V(),yaw:0,s:null},R:{p:V(),yaw:0,s:null}};this.prev={};this.B.set(ST);this.P.set(ST);this.Q.set(ST);this.Vq.fill(0);this.pain=0;this.open=0;this.ax=this.az=0;this.lvx=this.lvz=0;this.feint=2;this.taunt=null;this.sw={L:V(),R:V()};this.sv={L:V(),R:V()};this.kp={};this.closeT=0;this.eye=0;this.blinkT=1+R()*3;this.rig.fd=0}
  place(x,z,yaw){this.pos.x=x;this.pos.z=z;this.yaw=yaw;for(const s of'LR'){const h=this.home(s);this.pl[s].p.copy(h.p);this.pl[s].yaw=h.yaw;this.pl[s].s=null}}
  home(s,lead=0){const l=(s==='L')!==this.mirror,c=l?'a':'b',L=this.rig.leg,k=this.mirror?-1:1,B=this.B,sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);const x=B[FI[c+'x']]*L*k,z=B[FI[c+'z']]*L;return{p:V(this.pos.x+x*cs+z*sn+this.vx*lead,0,this.pos.z-x*sn+z*cs+this.vz*lead),yaw:this.yaw+B[FI[c+'yaw']]*k*Math.PI/180}}
  get dist(){return Math.hypot(this.opp.pos.x-this.pos.x,this.opp.pos.z-this.pos.z)}
  get tired(){return 1-this.sta/100}
  imp(o){for(const k in o)this.av[k]+=o[k]}
  springs(dt){for(const k in this.add){const h=k[0]==='h',K=h?170:k[0]==='c'?150:190,C=h?18:k[0]==='c'?15:14;this.av[k]+=(-K*this.add[k]-C*this.av[k])*dt;this.add[k]+=this.av[k]*dt;const m=h?.4:k[0]==='c'?52:58;this.add[k]=cl(this.add[k],-m,m)}}
  canAct(){return this.mode==='stand'&&this.hitT<=0&&(!this.act||(this.act.t>this.act.can))&&!this.slipLock}
  cost(c){const e=c*this.mod.cost*(1.32-this.s.car/220)*(this.fight.opt.train&&this.side===0?0:1);this.sta=Math.max(0,this.sta-e);this.staMax=Math.max(38,this.staMax-e*.045)}
  pick(n){const low=this.ctl.low;
    if(n==='jab')return low?'bjab':'jab';if(n==='cross')return low?'bcross':'cross';if(n==='hook'){if(low)return'bhook';const l=this.act||this.lastAct;const lead=l&&(l.m.limb==='l');return lead&&this.fight.t-(this.lastT||0)<.8?'rhook':'hook'}
    if(n==='front')return this.dist<.95?'knee':'teep';if(n==='sig')return this.def.sig;return n}
  start(n){const id=this.pick(n),m=M[id];if(!m)return false;if(n==='sig'){if(this.mom<100&&!this.fight.opt.train){this.fight.msg('Momentum belum penuh',this.side,'s');return true}this.mom=0;this.fight.msg(m.sig,this.side)}
    const sp=(.84+.34*(['b','a','k'].includes(m.limb)?this.s.kick:this.s.spd)/100)*lerp(.76,1,cl(this.sta/45))*(this.rock>0?.8:1);
    const D=this.dist,near=(NEAR[id]||1)*(.55+.45*this.sz);const step=cl(D-near,-.12,m.step*1.35);
    this.rig.aimHold=null;const from=new Float32Array(this.P);this.act={id,m,t:0,sp,from,hit:false,can:lerp(m.hit,m.dur,m.sig?.8:.42),step,done:0,counter:false};this.lastAct=this.act;this.lastT=this.fight.t;this.slip=null;
    this.cost(m.sta);this.idle=0;if(id!=='shoot'){this.rs.thrown++;this.total.thrown++}else{this.rs.tda++;this.total.tda++}
    sfx.whoosh(m.w);return true}
  sample(a,out,lead=0){ // monotone cubic through the keyframes, so speed never jumps
    let K=a.K;if(!K){const kf=a.m.kf,T_=[0,...kf.map(k=>k.t)],P=[a.from,...kf.map(k=>k.p)],n=T_.length,Tn=[];for(let i=0;i<n;i++){const m=new Float32Array(NF);if(i===0)for(let j=0;j<NF;j++){const d=(P[1][j]-P[0][j])/(T_[1]||.01);m[j]=cl(this.Vq[j]/a.sp,-Math.abs(d)*2-.4,Math.abs(d)*2+.4)}
      else if(i<n-1){const h0=T_[i]-T_[i-1]||1e-3,h1=T_[i+1]-T_[i]||1e-3,snap=kf[i-1].e==='in';for(let j=0;j<NF;j++){const d0=(P[i][j]-P[i-1][j])/h0,d1=(P[i+1][j]-P[i][j])/h1;if(snap)m[j]=d0*.55;else if(d0*d1<=0)m[j]=0;else{const v=(d0*h1+d1*h0)/(h0+h1),mx=3*Math.min(Math.abs(d0),Math.abs(d1));m[j]=cl(v,-mx,mx)}}}Tn.push(m)}K=a.K={T:T_,P,m:Tn,n}}
    const t=Math.min(a.t+lead,K.T[K.n-1]);let i=0;while(i<K.n-2&&t>K.T[i+1])i++;const h=K.T[i+1]-K.T[i]||1e-3,u=cl((t-K.T[i])/h),u2=u*u,u3=u2*u,a0=2*u3-3*u2+1,a1=u3-2*u2+u,b0=-2*u3+3*u2,b1=u3-u2,p=K.P[i],q=K.P[i+1],m=K.m[i],o=K.m[i+1];
    for(let j=0;j<NF;j++)out[j]=a0*p[j]+a1*h*m[j]+b0*q[j]+b1*h*o[j];for(const j of UNIT)out[j]=cl(out[j]);return out}
  snap(p){this.P.set(p);this.B.set(p);this.Q.set(p);this.Vq.fill(0)}
  // second-order follow-through: hips lead, then chest, head and hands settle in turn
  smooth(dt){const Q=this.Q,V_=this.Vq,P=this.P,act=!!this.act,sl=!!this.slip,pr=this.mode!=='stand';for(let j=0;j<NF;j++){const w=act?WA[j]:sl?32:this.block?34:pr?22:WI[j],x=Q[j]-P[j],e=Math.exp(-w*dt),t=(V_[j]+w*x)*dt;V_[j]=(V_[j]-w*t)*e;Q[j]=P[j]+(x+t)*e}for(const j of UNIT)Q[j]=cl(Q[j])}
  base(){ // the pose to settle into when not attacking
    const c=this.ctl;if(this.pose)return this.pose;if(this.slip)return this.slip.p;if(this.rock>0)return MV.ROCKED;if(this.block)return c.low?(this.checking?MV.CHECK:MV.BLOCK_LO):MV.BLOCK_HI;return this.def._st||ST}
  move(dt){const c=this.ctl,f=this.fight;let fw=c.fwd,sd=c.side;const l=Math.hypot(fw,sd);if(l>1){fw/=l;sd/=l}
    const leg=lerp(.45,1,cl(this.hp.legs/60)),sp=(fw>0?1.75:fw<0?1.35:1.4)*(.82+.24*this.s.spd/100)*leg*lerp(.72,1,cl(this.sta/40))*(this.block?.55:1)*(this.act?.25:1)*(this.hitT>0?.1:1)*(this.rock>0?.6:1);
    if(this.dash>0){this.dash-=dt}
    const k=this.dash>0?2.5:1,sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);const tx=(fw*sn+sd*cs)*sp*k,tz=(fw*cs-sd*sn)*sp*k,r=damp(this.dash>0?22:9,dt);this.vx+=(tx-this.vx)*r;this.vz+=(tz-this.vz)*r;
    this.pos.x+=this.vx*dt;this.pos.z+=this.vz*dt;
    const o=this.opp;const ty=Math.atan2(o.pos.x-this.pos.x,o.pos.z-this.pos.z);if(!(this.act&&this.act.m.spin&&this.act.t<this.act.m.hit))this.yaw+=wrap(ty-this.yaw)*damp(this.act?5:10,dt)}
  feet(dt){const v=Math.hypot(this.vx,this.vz),A=this.act;const L=this.pl.L,Rr=this.pl.R;
    for(const s of'LR'){const q=this.pl[s],o=this.pl[s==='L'?'R':'L'],h=this.home(s,.10);const lead=(s==='L')!==this.mirror,w=this.Q[FI[lead?'aw':'bw']];
      const ay=this.yaw+this.Q[FI[lead?'ayaw':'byaw']]*(this.mirror?-1:1)*Math.PI/180;
      if(w>.5){q.s=null;const R_=this.rig['L'+s],b=R_.ball.clone().applyQuaternion(this.rig.g['foot'+s]);q.p.set(this.rig.p['foot'+s].x+b.x,0,this.rig.p['foot'+s].z+b.z);q.yaw=ay;continue}
      if(q.s){q.s.t+=dt/q.s.d;const t=cl(q.s.t);const e=t*t*(3-2*t);q.s.to.lerp(h.p,.5*(1-t));q.p.lerpVectors(q.s.fr,q.s.to,e);q.p.y=Math.sin(t*Math.PI)*q.s.h;q.yaw+=wrap(ay-q.yaw)*damp(14,dt);if(t>=1){q.p.y=0;q.s=null;if(v>1.2)sfx.step()}}
      else{q.yaw+=wrap(ay-q.yaw)*damp(12,dt);const d=Math.hypot(h.p.x-q.p.x,h.p.z-q.p.z),lim=v>.4?.17:.10;const kick=A&&A.t<A.m.dur*.8&&'ab'.includes(A.m.limb);if(!kick&&d>lim&&(!o.s||d>.5||o.s.t>.62)){q.s={t:0,d:cl(.24-v*.045,.13,.24),fr:q.p.clone(),to:h.p.clone(),h:.05+v*.018}}}}}
  aimPoint(){const o=this.opp,z=this.act.m.zone,r=o.rig,t=this.aimV??=V();const toward=V(this.pos.x-o.pos.x,0,this.pos.z-o.pos.z).normalize(),sd=V(toward.z,0,-toward.x);const side=(this.act.m.side||0)*(this.mirror?-1:1);
    if(z==='head'){t.copy(r.p.head).lerp(r.p.top,.42).addScaledVector(toward,side?.05:.10).addScaledVector(sd,-side*.07);if(this.act.m.up&&this.act.m.limb!=='k')t.y-=.09}
    else if(z==='body'){t.copy(r.p.spine).lerp(r.p.chest,.55).addScaledVector(toward,.13).addScaledVector(sd,-side*.10)}
    else{const s=(o.mirror?'R':'L');t.copy(r.p['ul'+s]).lerp(r.p['ll'+s],.72).addScaledVector(sd,-side*.05).addScaledVector(toward,.03)}
    if(['b'].includes(this.act.m.limb)&&this.act.m.side){t.addScaledVector(toward,-.10)}
    return t}
  stand(dt){const f=this.fight,c=this.ctl;this.block=false;
    if(this.hitT>0)this.hitT-=dt;
    for(const p of c.press){this.buf={n:p,t:.28}}
    if(this.buf){this.buf.t-=dt;const n=this.buf.n;let used=false;
      if(n==='slipL'||n==='slipR'){if(!this.act&&this.hitT<=0&&this.sta>3){this.slip={p:n==='slipL'?MV.SLIP_L:c.fwd<-.4?MV.LEAN:MV.SLIP_R,t:0};this.cost(2.5);used=true}}
      else if(n==='lean'){if(!this.act&&this.hitT<=0){this.slip={p:MV.LEAN,t:0};this.cost(2.5);used=true}}
      else if(n==='dash'){if(!this.act&&this.hitT<=0&&this.sta>8){this.dash=.22;this.cost(4);used=true}}
      else if(n==='clinch'){if(!this.act&&this.hitT<=0){used=true;f.tryClinch(this)}}
      else if(n==='taunt'){if(!this.act&&this.hitT<=0&&this.rock<=0){used=true;const T_=MV.TAUNTS[Math.floor(R()*MV.TAUNTS.length)];this.act={id:'taunt',m:{kf:[...T_.map(([t,p])=>({t,p,e:'io'})),{t:1.15,p:ST,e:'io'}],dur:1.15,hit:9,limb:'-',zone:'head',step:0,w:0},t:0,sp:1,from:new Float32Array(this.P),hit:false,can:.45,step:0};this.roar=.7}}
      else if(n==='td'){if(this.canAct()){used=true;this.start('shoot')}}
      else if(this.canAct()&&M[this.pick(n)]){used=true;this.start(n)}
      if(used||this.buf&&this.buf.t<=0)this.buf=null}
    if(this.slip){this.slip.t+=dt;if(this.slip.t>.42)this.slip=null}
    this.block=c.block&&!this.act&&this.hitT<=.12&&!this.slip;if(this.block)this.blockT+=dt;else this.blockT=0;
    this.checking=this.block&&c.low&&this.opp.act&&this.opp.act.m.zone==='legs';
    this.move(dt);
    if(this.act){const a=this.act;const t0=a.t;a.t+=dt*a.sp;const h=a.m.hit;if(t0<h){const u0=cl(t0/h),u1=cl(a.t/h),e=u=>u*u*(3-2*u);const d=(e(u1)-e(u0))*a.step;this.pos.x+=Math.sin(this.yaw)*d;this.pos.z+=Math.cos(this.yaw)*d}
      if(!a.hit&&a.t>=h){a.hit=true;f.resolve(this,a)}
      if(this.act===a){this.sample(a,this.P,.026*a.sp);if(a.id==='taunt'&&!a.paid&&a.t>.78){a.paid=true;this.mom=Math.min(100,this.mom+20);f.hype_(this.side,.34);f.call('taunt',this)}if(a.t>=a.m.dur){this.act=null;for(const k of['hyaw','nyaw','ayaw','byaw']){const i=FI[k];while(this.P[i]<-200){this.P[i]+=360;this.Q[i]+=360}}this.B.set(this.P)}}}
    if(!this.act){const b=this.base(),r=damp(this.slip?60:this.block?50:24,dt);for(let i=0;i<NF;i++)this.B[i]+=(b[i]-this.B[i])*r;this.P.set(this.B)}
    this.feet(dt)}
  recover(dt){const f=this.fight;this.lastHit+=dt;this.idle+=dt;if(this.stun>0&&this.lastHit>.5)this.stun=Math.max(0,this.stun-dt*8);if(this.rock>0){this.rock-=dt}
    const rg=(6.4+this.s.car*.055)*(this.block?.8:1)*lerp(.45,1,this.hp.body/100)*(this.act?.25:1)*(this.mode==='pair'?.8:1)*this.mod.reg;this.sta=Math.min(this.staMax,this.sta+rg*dt);this.guard=Math.min(100,this.guard+dt*(this.block?4:16));
    if(f.opt.train){const o=this;if(this.lastHit>2.2)for(const k in o.hp)o.hp[k]=Math.min(100,o.hp[k]+dt*30);if(this.side===0)this.mom=100}}
  solve(dt){this.springs(dt);this.breath+=dt*lerp(1.6,3.4,this.tired);this.smooth(dt);const P=this.tmp;P.set(this.Q);const br=Math.sin(this.breath),tt=f_t(this)+this.side*3.7;
    const st=this.mode==='stand'||this.mode==='rise';
    if(st){const v=Math.min(1,Math.hypot(this.vx,this.vz)),calm=(this.act||this.block?.25:1)*(this.pose?.15:1),bo=Math.sin(this.breath*2.1+this.side);
      // weight: lean into acceleration, sit over the planted foot, ride the bounce
      const sn=Math.sin(this.yaw),cs=Math.cos(this.yaw),k=damp(9,dt);this.ax+=((this.vx-this.lvx)/dt-this.ax)*k;this.az+=((this.vz-this.lvz)/dt-this.az)*k;this.lvx=this.vx;this.lvz=this.vz;const af=cl((this.ax*sn+this.az*cs),-9,9),as=cl((this.ax*cs-this.az*sn),-9,9);
      P[FI.hpit]+=af*.85;P[FI.cpit]-=af*.35;P[FI.hrol]-=as*.8*(this.mirror?-1:1);P[FI.hz]+=af*.0025;
      const L=this.pl.L.s,R_=this.pl.R.s,sh=(L?-1:0)+(R_?1:0);this.shft=(this.shft||0)+(sh-(this.shft||0))*damp(12,dt);P[FI.hx]+=this.shft*.028*(this.mirror?-1:1);P[FI.hrol]+=this.shft*2.2*(this.mirror?-1:1);P[FI.hy]-=Math.abs(this.shft)*.008;
      P[FI.hy]+=(bo*.011-.004)*calm;P[FI.apit]+=(bo*2.6+1)*calm;P[FI.bpit]+=(bo*2.6)*calm;P[FI.cpit]+=br*lerp(1,3.6,this.tired)-bo*.9*calm;P[FI.cyaw]+=(Math.sin(tt*1.13)*2.4+Math.sin(tt*2.7)*1.1)*calm;P[FI.hyaw]+=Math.sin(tt*.83+1)*2*calm;P[FI.crol]+=Math.sin(tt*1.47)*1.5*calm;
      P[FI.lx]+=(Math.sin(tt*1.9)*.014+Math.sin(tt*3.3)*.006)*calm;P[FI.ly]+=(Math.cos(tt*2.3)*.016+bo*.010)*calm;P[FI.lz]+=Math.sin(tt*1.4)*.022*calm;P[FI.ry]+=(Math.sin(tt*2.05+1)*.011+bo*.008)*calm;P[FI.rz]+=Math.sin(tt*1.7+2)*.012*calm;P[FI.nyaw]+=Math.sin(tt*.9)*2.2*calm;
      // shoulder feints keep the guard alive
      this.feint-=dt;if(this.feint<0&&calm===1&&this.dist<2.1){this.feint=1.2+R()*2.6;const s=R()<.7;this.Vq[FI[s?'lz':'rz']]+=s?2.4:1.6;this.Vq[FI.cyaw]+=s?-120:110;this.Vq[FI.hy]-=.45}
      if(this.rock>0){const k=Math.min(1,this.rock);P[FI.hrol]+=Math.sin(tt*5)*8*k;P[FI.crol]-=Math.sin(tt*4.1)*9*k;P[FI.hx]+=Math.sin(tt*4.4)*.05*k}
      if(this.tired>.6&&!this.act&&!this.block){const k=(this.tired-.6)*1.4;P[FI.ly]-=.12*k;P[FI.ry]-=.10*k;P[FI.cpit]+=8*k}
      if(this.opp&&this.opp.rig&&!this.pose){const o=this.opp.rig.p.head,m=this.rig.p.head;P[FI.npit]+=cl(Math.atan2(m.y-o.y,Math.max(.5,this.dist))*57*.75,-22,34)}}
    else{P[FI.cpit]+=br*lerp(1.5,4,this.tired);P[FI.nyaw]+=Math.sin(tt*1.3)*3}
    this.rig.tick(dt);
    if(this.rag){for(const n in this.rag.p)(this.prev[n]??=V()).copy(this.rig.p[n]);this.rag.pose()}
    else{for(const n of['hips','ulL','ulR','neck','top','uaL','uaR','laL','laR','handL','handR','llL','llR','footL','footR'])(this.prev[n]??=V()).copy(this.rig.p[n]);
      const aim=this.act&&!this.act.ground&&this.opp?(this.act.hit&&this.act.aim?this.act.aim:this.aimPoint()):this.act&&this.act.aimFn?this.act.aimFn():null;if(this.act&&this.act.hit&&!this.act.aim&&aim)this.act.aim=aim.clone();
      this.rig.solve(P,{pos:this.pos,yaw:this.yaw,mirror:this.mode==='pair'?false:this.mirror,plant:this.mode==='stand'||this.mode==='rise'?this.pl:null,aim,hand:this.hold,add:this.add})}
    this.prevDt=dt;
    // face
    this.blinkT-=dt;if(this.blinkT<0){this.blinkT=1.5+R()*3.5;this.eye=1}this.eye=Math.max(0,this.eye-dt*7);this.pain=Math.max(0,this.pain-dt*2.1);
    const A=this.act,g=this.fight.gr,sb=g&&g.sub;let mo=.05+cl((this.tired-.35)*1.5)*(.24+.16*br),pn=this.pain;if(A){const x=Math.abs(A.t-A.m.hit);if(x<.13)mo=Math.max(mo,.5*(1-x/.13));pn=Math.max(pn,.35)}if(this.roar>0){mo=.95;pn=Math.max(pn,.3);this.roar-=dt}if(sb){pn=Math.max(pn,sb.by===this?.45:.5+sb.p*.5);if(sb.by!==this)mo=.3+sb.p*.3}if(this.rock>0)mo=Math.max(mo,.4);if(this.dead||this.mode==='rag'){mo=.55;pn=this.dead?0:.4}
    const kf=damp(16,dt);this.fo=(this.fo||0)+(mo-(this.fo||0))*kf;this.fp=(this.fp||0)+(Math.min(1,pn)-(this.fp||0))*kf;
    this.m.face(this.dead?1:Math.max(this.eye>0?Math.sin(Math.min(1,this.eye)*Math.PI):0,this.rock>0?.45:0,this.hp.head<30?.28:0,this.mode==='rag'&&this.rag&&this.rag.t<.8?.8:0)*(1-this.fp*.5),this.fo,this.fp);
    // loose shorts trail the thighs
    const C=this.m.clothU;if(C&&this.rig.p.llL){C.uCt.value=tt;for(const s of'LR'){const p=this.rig.p['ll'+s],o=this.kp[s]||(this.kp[s]=p.clone()),L=this.sw[s],v=this.sv[s];for(const c of'xyz'){const vel=cl((p[c]-o[c])/Math.max(dt,.004),-7,7);v[c]+=((-vel*.030-L[c])*210-v[c]*17)*dt;L[c]=cl(L[c]+v[c]*dt,-.085,.085)}o.copy(p);C['uLag'+s].value.copy(L)}}
    const u=this.m.skinMat.userData.u;u.sweat.value=lerp(.12,1,cl((1-this.staMax/100)*1.6+this.fight.round*.12));this.flash=Math.max(0,this.flash-dt*5);u.hit.value=this.flash}
  // paint a bruise or cut on the skin
  mark(zone,k,side=0,blood=true){const j=this.m.rest,d=this.m.dmg,x=d.x,S=d.c.width,e=j.eye;let p;const sg=side||(R()<.5?-1:1);
    if(zone==='head'){const c=[[.036,-.012,.06],[.05,-.035,.045],[.034,.022,.066],[.0,-.045,.085],[.055,.03,.03],[.018,-.075,.065]][Math.floor(R()*6)];p=[e[0]+c[0]*sg,e[1]+c[1],e[2]+c[2]-.02]}
    else if(zone==='body'){const c=j.chest;p=[c[0]+(.05+R()*.09)*sg,c[1]-.02-R()*.16,c[2]+.13]}
    else{const s=this.mirror?'R':'L',a=j['ul'+s],b=j['ll'+s],t=.55+R()*.3;p=[lerp(a[0],b[0],t)+(s==='L'?.07:-.07),lerp(a[1],b[1],t),lerp(a[2],b[2],t)+.02]}
    const[u,v]=this.m.uvNear(...p),r=(zone==='head'?.013:zone==='body'?.026:.032)*S*(1+k*.5)*(1+R()*.5);
    x.globalCompositeOperation='lighter';const g=x.createRadialGradient(u*S,v*S,0,u*S,v*S,r);const a=cl(k*.30,.05,.42);g.addColorStop(0,`rgba(255,0,${this.hp[zone]<55?200:60},${a})`);g.addColorStop(.6,`rgba(200,0,40,${a*.45})`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(u*S,v*S,r,0,7);x.fill();
    if(blood&&zone==='head'&&this.fight.opt.blood&&this.hp.head<78&&R()<k*.42){this.cut++;const w=S*.0018;x.fillStyle='rgba(0,255,0,1)';let q=[...p];const n=6+Math.floor(R()*14);for(let i=0;i<n;i++){const[a1,b1]=this.m.uvNear(q[0],q[1],q[2]);x.beginPath();x.arc(a1*S,b1*S,w*(i?1.0+R()*1.1:2.6),0,7);x.fill();q[1]-=.0045;q[0]+=(R()-.5)*.003}}
    d.t.needsUpdate=true}
}
const f_t=f=>f.fight.t;

export class Fight{
  constructor(o){this.opt={rounds:3,sec:90,diff:1,blood:true,...o};this.t=0;this.round=1;this.clock=this.opt.sec;this.phase='pre';this.gr=null;this.ts=1;this.stop=0;this.ev=[];this.scores=[];this.shake=0;this.over=null;this.fx=null;this.inact=0;this.hype=.25;this.sup=0;this.fov=0}
  setup(a,b){this.f=[a,b];a.opp=b;b.opp=a;a.place(0,-1.35,0);b.place(0,1.35,Math.PI)}
  emit(e){this.ev.push(e)}
  call(k,f,o){this.ev.push({t:'c',k,f,...o})}
  hype_(side,a){this.hype=cl(this.hype+a*(.5+.5*(1-this.hype)));this.sup=cl(this.sup+(side?1:-1)*a*.55,-1,1)}
  msg(t,side,k){this.emit({t:'msg',text:t,side,k})}
  resetPos(){const[a,b]=this.f;for(const f of this.f){const h=f.hp,s=f.sta,sm=f.staMax,m=f.mom,k=f.kd,c=f.cut;f.reset(false);Object.assign(f,{hp:h,sta:s,staMax:sm,mom:m,kd:k,cut:c})}this.gr=null;a.place(0,-1.35,0);b.place(0,1.35,Math.PI);this.inact=0}
  // ---------------------------------------------------------------- main step
  step(dt){if(this.stop>0){this.stop-=dt;dt*=.06}dt*=this.ts;this.t+=dt;const[a,b]=this.f;
    if(this.phase==='fight'){this.clock-=dt;for(const f of this.f){f.think&&f.think(dt)}this.inact+=dt;this.hype=Math.max(0,this.hype-dt*(.035+.05*this.hype));this.sup*=Math.exp(-dt*.03);if(this.inact>7){this.inact=2;this.call('slow',a)}for(const f of this.f)if(f.tired>.72&&!f.tc){f.tc=1;this.call('tired',f)}}
    else for(const f of this.f){const c=f.ctl;if(f.auto){c.fwd=f.auto.f;c.side=0;c.press.length=0;c.block=c.low=false;c.tug=0;continue}c.fwd=c.side=0;c.block=c.low=false;c.press.length=0;c.tug=0}
    if(this.gr)this.ground(dt);
    for(const f of this.f){f.recover(dt);
      if(f.mode==='stand')f.stand(dt);
      else if(f.mode==='rag'){f.rag.step(Math.min(dt,1/50),clampCage);f.pos.x=f.rag.p.hips.x;f.pos.z=f.rag.p.hips.z;if(!f.fell&&f.rag.p.neck.y<.36){f.fell=true;sfx.fall();this.shake=Math.max(this.shake,.5)}if(!f.dead&&f.rag.t>1.35)this.toLie(f)}
      else if(f.mode==='lie'){f.lieT-=dt;if(f.ctl.press.includes('td')||f.ctl.press.includes('adv')||f.ctl.press.includes('defend')){f.lieT-=.16;f.stun=Math.max(0,f.stun-1.2);f.mash=1}f.mash=Math.max(0,(f.mash||0)-dt*5);const r=damp(8,dt);for(let i=0;i<NF;i++)f.P[i]+=(GP.down.bot[i]-f.P[i])*r;f.yaw+=wrap(Math.atan2(f.opp.pos.x-f.pos.x,f.opp.pos.z-f.pos.z)-f.yaw)*damp(2.5,dt);if(f.lieT<=0&&this.phase==='fight'){f.mode='rise';f.riseT=.75;f.rig.fade(.3)}}
      else if(f.mode==='rise'){f.riseT-=dt;const tg=f.riseT>.38?GP.post.bot:ST,r=damp(9,dt);for(let i=0;i<NF;i++)f.P[i]+=(tg[i]-f.P[i])*r;if(f.riseT>.38){f.P[FI.aw]=f.P[FI.bw]=1}f.yaw+=wrap(Math.atan2(f.opp.pos.x-f.pos.x,f.opp.pos.z-f.pos.z)-f.yaw)*damp(4,dt);f.feet(dt);if(f.riseT<=0){f.mode='stand';f.B.set(f.P);f.rig.fade(.2);this.call('up',f)}}
      f.ctl.press.length=0}
    if(!this.gr){const d=Math.hypot(b.pos.x-a.pos.x,b.pos.z-a.pos.z)||1e-3;let mn=a.mode==='stand'&&b.mode==='stand'?.56*(a.sz+b.sz)/2:a.mode==='rag'||b.mode==='rag'?.0:.8;if(d<mn){const k=(mn-d)*.5/d,x=(b.pos.x-a.pos.x)*k,z=(b.pos.z-a.pos.z)*k;const wa=a.mode==='stand'?1:0,wb=b.mode==='stand'?1:0,w=2/(wa+wb||1);a.pos.x-=x*wa*w;a.pos.z-=z*wa*w;b.pos.x+=x*wb*w;b.pos.z+=z*wb*w}
      for(const f of this.f)if(f.mode!=='rag')clampCage(f.pos,f.mode==='stand'?.42:.9)}
    if(this.gr&&this.gr.holdFn)this.gr.holdFn();
    // solve the fighter being held first so hands land on them
    const od=this.gr?[this.gr.bot,this.gr.top]:this.f;for(const f of od)f.solve(dt);
    if(this.phase==='fight'&&this.clock<=0&&!(this.gr&&this.gr.sub&&this.gr.sub.p>.93)){this.clock=0;this.endRound()}
    if(this.phase==='fight'&&this.clock<=this.opt.sec/30&&!this.ten){this.ten=true;sfx.clack();this.call('ten',a)}}
  // ---------------------------------------------------------------- striking
  resolve(A,a){const B=A.opp,m=a.m,id=a.id;if(id==='shoot')return this.resolveShoot(A,a);
    const D=A.dist,reach=m.range*(.5+.5*A.sz)*1.05+.05;
    const facing=1;let inR=D<=reach&&facing;if(B.mode==='rag'||B.mode==='rise'&&false)inR=false;
    if(B.mode==='lie'){if(D<1.5&&m.limb!=='b')return;inR=false}
    if(!inR){A.miss=(A.miss||0)+1;if(id==='headkick'&&D<reach+.35)this.call('hkmiss',A);return}
    let zone=m.zone,k=1,block=false;
    const sl=B.slip&&B.slip.t>.03&&B.slip.t<.40;
    if(zone==='head'&&sl){if(m.up)k=1.3;else{this.call('slip',B,{id});this.hype_(B.side,.03);B.mom=Math.min(100,B.mom+7);B.ctr=.7;sfx.whoosh(.5);return}}
    if(zone==='body'&&sl&&B.slip.p===MV.LEAN&&m.limb!=='b')return;
    if(B.block){const lo=B.ctl.low;if(zone==='head'&&!lo||zone!=='head'&&lo)block=true;else if(zone==='body'&&!lo)k*=.75}
    const taunting=B.act&&B.act.id==='taunt',counter=B.act&&!B.act.hit&&B.act.id!=='shoot'||A.ctr>0;
    let pw=['b','a','k'].includes(m.limb)?lerp(this_(A.s.kick),this_(A.s.pow),.35):this_(A.s.pow);
    let d=.5*m.dmg*pw*lerp(.55,1,cl(A.sta/55))*(.88+R()*.26)*k*(counter?1.32:1)*(A.rock>0?.75:1)*(B.mode==='rise'?1.2:1)*(A.aiDmg||1)*A.mod.dmg*B.mod.def*(taunting?1.25:1);A.ctr=0;
    if(A.combo&&this.t-A.combo.t<1.1)A.combo.n++;else A.combo={n:1};A.combo.t=this.t;
    const p=(A.aimV||B.rig.p.head).clone();
    if(block){B.guard-=d*(m.sig?3:1.9);const chip=d*.16;B.sta=Math.max(0,B.sta-d*.45);this.call('block',B,{chk:zone==='legs'});this.dmg(B,A,zone,chip,m,true);sfx.block();this.fx&&this.fx.hit(p,.3,false);B.imp({cp:20+d*4,hz:0});this.push(A,B,.25+d*.02);if(zone==='legs'){A.hp.legs=Math.max(1,A.hp.legs-d*.35);this.msg('CHECK',B.side,'s')}if(B.guard<=0){B.guard=60;B.hitT=.55;B.rock=Math.max(B.rock,.7);this.msg('GUARD PECAH',A.side);this.call('gbreak',A)}A.mom=Math.min(100,A.mom+1.5);this.stop=.02;return}
    A.rs.landed++;A.total.landed++;A.rs[zone]++;A.total[zone]++;
    if(counter&&d>6)this.msg('COUNTER',A.side,'s');
    this.stop=cl(d*.0052,.02,.12);this.shake=Math.max(this.shake,cl(d*.035,.05,.8));
    (['b','a','k'].includes(m.limb)?sfx.kick:sfx.punch)(.45+d*.055);
    this.fx&&this.fx.hit(p,d/12,zone==='head'&&B.hp.head<80,V(Math.sin(A.yaw),0,Math.cos(A.yaw)));
    A.mom=Math.min(100,A.mom+(d*1.15+(counter?6:0))*(1+.4*Math.max(0,this.sup*(A.side?1:-1))));this.hype_(A.side,d*.016+(counter?.03:0)+(m.sig?.2:0));this.fov=Math.max(this.fov||0,cl(d/16));this.call('hit',A,{id,d,zone,counter,combo:A.combo.n,legs:B.hp.legs});
    this.react(B,A,zone,d,m);this.push(A,B,.35+d*.055+(m.push||0)*3);
    this.dmg(B,A,zone,d,m,false);
    if(d>13)sfx.roar(cl(d/28,.3,1))}
  push(A,B,v){if(B.mode!=='stand')return;B.vx+=Math.sin(A.yaw)*v;B.vz+=Math.cos(A.yaw)*v}
  react(B,A,zone,d,m){const s=(m.side||0)*(A.mirror?-1:1)*(B.mirror?1:1),k=cl(d/9,.4,2.6);
    // side is in the attacker's frame; the target faces the other way
    if(zone==='head'){B.imp({ny:(s?-s*430:(R()-.5)*160)*k,np:(m.up?-430:s?-60:-330)*k,nr:(s?s*210:0)*k,cp:(m.up?-110:-120)*k,cy:(s?-s*150:0)*k,hy:-.18*k})}
    else if(zone==='body'){B.imp({cp:330*k,np:170*k,cr:(s?s*190:0)*k,hy:-.5*k,cy:-s*110*k})}
    else B.imp({hy:-.75*k,cr:-s*120*k,cp:120*k,hx:0});
    const st=zone==='legs'?.16:.17+cl(d*.013,0,.24);
    if(d>4.2||!B.act||(B.act&&!B.act.hit&&d>3))if(!(B.act&&B.act.m.sig&&d<12)){if(!B.act||!B.act.hit||d>9){if(B.act){B.B.set(B.P);B.act=null}}B.hitT=Math.max(B.hitT,st)}
    B.slip=null;B.flash=cl(k*.5);B.pain=Math.max(B.pain,cl(.35+k*.4));B.taunt=null}
  dmg(B,A,zone,d,m,blocked){B.lastHit=0;this.inact=0;A.rs.dmg+=d;A.total.dmg+=d;const chin=lerp(1.5,.72,B.s.chin/100);
    const real=d*(zone==='head'?chin*1.0:lerp(1.25,.85,B.s.car/100));B.hp[zone]=Math.max(zone==='head'?0:0,B.hp[zone]-real*(zone==='legs'?1.15:.92));if(!blocked)B.mark(zone,cl(d/9,.2,2),(m.side||0));
    if(blocked)return;
    if(zone==='body'){B.sta=Math.max(0,B.sta-d*1.15);B.staMax=Math.max(35,B.staMax-d*.32);if(B.hp.body<=4&&d>5||B.hp.body<28&&d>13&&R()<.55)return this.knock(B,A,m,d,'body')}
    if(zone==='legs'){if(B.hp.legs<=2&&d>4){B.hp.legs=16;B.legKd=(B.legKd||0)+1;return this.knock(B,A,m,d,'legs')}}
    if(zone==='head'){B.stun+=real*lerp(2.05,1,B.hp.head/100);
      const ko=B.hp.head<=0||(B.stun>=33&&(B.hp.head<34||d>=25));
      if(ko||B.stun>=36||(B.rock>0&&B.stun>25&&d>9))return this.knock(B,A,m,d,'head',ko);
      if(B.stun>=19&&B.rock<=0&&d>4){B.rock=2.3;B.act=null;B.hitT=.34;this.msg('GOYAH!',A.side);this.emit({t:'rock',f:B});this.call('rock',B);this.hype_(A.side,.3);sfx.roar(.7)}}}
  knock(B,A,m,d,why,ko=false){const dir=V(Math.sin(A.yaw),0,Math.cos(A.yaw)),s=(m.side||0)*(A.mirror?-1:1),sd=V(dir.z,0,-dir.x).multiplyScalar(s?-s*-1:0);const f=cl(d/12,.7,1.6),crumple=why==='head'&&!m.up&&R()<.45;
    const h=dir.clone().multiplyScalar((crumple?.12:.72)*f).addScaledVector(sd,(crumple?.4:.8)*f);const imp={top:[h.x*1.5,(m.up?2.2:.2)*f,h.z*1.5],neck:[h.x,(m.up?1.2:0)*f,h.z],uaL:[h.x*.8,0,h.z*.8],uaR:[h.x*.8,0,h.z*.8],hips:[h.x*.35,-.3,h.z*.35]};if(crumple)Object.assign(imp,{llL:[dir.x*-.7,0,dir.z*-.7],llR:[dir.x*-.9,0,dir.z*-.9],hips:[0,-.8,0]});
    if(why==='body')Object.assign(imp,{top:[0,-1,0],neck:[dir.x*.4,-1.2,dir.z*.4],hips:[dir.x*1.3,-.6,dir.z*1.3]});
    if(why==='legs')Object.assign(imp,{footL:[-dir.x*2.2,1,-dir.z*2.2],footR:[-dir.x*1.8,.8,-dir.z*1.8],top:[dir.x*.8,0,dir.z*.8]});
    if(this.gr)this.gr=null,A.mode=A.mode==='pair'?'stand':A.mode;
    B.act=null;B.slip=null;B.hold=null;B.rock=0;B.fell=false;B.kd++;A.rs.kd++;A.total.kd++;B.mode='rag';B.dead=ko;B.rag=new Ragdoll(B.rig,B.prev,1/60,imp);B.rig.fd=0;
    this.shake=1;this.stop=ko?.16:.11;sfx.roar(1);
    if(ko)this.finish(A,why==='head'?'KO':'TKO',NAMES[A.act?A.act.id:'cross']||'Pukulan');
    else{A.mom=Math.min(100,A.mom+25);this.msg('KNOCKDOWN!',A.side,'xl');this.emit({t:'kd',f:B});this.call('kd',B);this.hype_(A.side,.6);B.stun=22;if(why==='legs'&&B.legKd>=2){B.dead=false;this.finish(A,'TKO','Tendangan kaki')}else if(why==='body'&&B.hp.body<=4&&B.bodyKd){this.finish(A,'TKO','Pukulan badan')}if(why==='body'){B.bodyKd=1;B.hp.body=Math.max(B.hp.body,12)}}}
  toLie(f){f.lieMax=0;const p=f.rig.p,d=V().subVectors(p.hips,p.neck);f.yaw=Math.atan2(d.x,d.z);f.pos.x=p.hips.x;f.pos.z=p.hips.z;clampCage(f.pos,.95);f.rag=null;f.mode='lie';f.lieT=f.lieMax=1.9+R()*.8+(100-f.hp.head)/70;f.snap(GP.down.bot);f.rig.fade(.5)}
  // ---------------------------------------------------------------- grappling
  resolveShoot(A){const B=A.opp;if(B.mode==='lie')return this.jumpIn(A);if(B.mode!=='stand'||A.dist>1.32){A.hitT=.35;return}
    const react=B.sprawl>0||B.block&&B.ctl.low;let c=.50+(A.s.td+A.mod.td-B.s.tdd)*.009+(A.sta-B.sta)*.0025+(B.act?.22:0)+(B.rock>0?.3:0)+(100-B.hp.legs)*.0015-(react?.46:0);if(B.slip)c+=.1;c=cl(c,.06,.96);
    if(R()<c){A.rs.td++;A.total.td++;A.mom=Math.min(100,A.mom+14);this.msg('TAKEDOWN',A.side);sfx.roar(.55);this.call('td',A);this.hype_(A.side,.16);this.startPair(A,B,'drive',.22);this.gr.next={pos:R()<.35+A.s.gnd/400?'side':'guard',in:.30,dur:.5,fall:true}}
    else{this.msg('SPRAWL',B.side);this.call('sprawl',B);A.act=null;A.hitT=.75;A.cost(6);A.vx=A.vz=0;A.B.set(A.P);B.act=null;B.slip={p:MV.SPRAWL,t:-.35};B.mom=Math.min(100,B.mom+8);sfx.block()}}
  tryClinch(A){const B=A.opp;if(B.mode==='lie')return this.jumpIn(A);if(B.mode!=='stand'||A.dist>1.12){A.hitT=.12;A.cost(2);return}const c=cl(.62+(A.s.td+A.mod.td-B.s.tdd)*.005+(B.rock>0?.3:0)+(B.act?-.1:0)+(A.rock>0?.15:0));if(R()<c){this.startPair(A,B,'clinch',.28);this.call('clinch',A)}else{A.hitT=.3;A.cost(4);this.msg('LEPAS',B.side,'s')}}
  jumpIn(A){const B=A.opp;if(B.mode!=='lie'||A.dist>2.1)return false;const st=B.stun>12;this.startPair(A,B,st&&R()<.5?'mount':R()<.5?'side':'guard',.5);B.stun=Math.max(B.stun,st?20:0);return true}
  startPair(top,bot,pos,dur){for(const f of[top,bot]){f.act=null;f.slip=null;f.block=false;f.buf=null;f.vx=f.vz=0;f.rock=0;f.hitT=0;f.mode='pair';f.rag=null;f.rig.fade(Math.max(.18,dur*.8))}
    if(!this.gr){const y=Math.atan2(top.pos.x-bot.pos.x,top.pos.z-bot.pos.z);bot.yaw+=wrap(y-bot.yaw)}
    this.gr={top,bot,pos:null,t:0,since:0,act:{},idle:0,post:0,tr:null,sub:null,yaw:bot.yaw};this.setPos(pos,dur)}
  setPos(pos,dur){const g=this.gr;g.pos=pos;g.t=0;g.dur=dur;g.since=0;g.tr=null;const r=g.top,b=g.bot;g.fr={x:r.pos.x-b.pos.x,z:r.pos.z-b.pos.z,yaw:wrap(r.yaw-g.yaw)};g.post=0;for(const f of[g.top,g.bot]){f.act=null;f.gfrom=new Float32Array(f.P)}}
  ground(dt){const g=this.gr,{top:A,bot:B}=g;g.t+=dt;g.since+=dt;g.idle+=dt;g.post=Math.max(0,g.post-dt);
    if(this.phase==='fight'&&!['clinch','drive'].includes(g.pos)){A.rs.ctrl+=dt;A.total.ctrl+=dt}
    if(g.next){g.next.in-=dt;if(g.next.in<=0){const n=g.next;g.next=null;this.setPos(n.pos,n.dur);if(n.fall){g.fallT=.16}}}
    if(g.fallT>0){g.fallT-=dt;if(g.fallT<=0){sfx.fall();this.shake=.6;B.hp.body=Math.max(1,B.hp.body-2)}}
    const G=GP[g.pos==='guard'&&g.post>0?'posture':g.pos],L=GP[g.pos];
    // place both bodies
    const s=(A.sz+B.sz)/2,sn=Math.sin(g.yaw),cs=Math.cos(g.yaw),x=L.rel.x*s,z=L.rel.z*s;let tx=x*cs+z*sn,tz=-x*sn+z*cs;const u=cl(g.t/g.dur),e=u*u*(3-2*u);
    B.yaw=g.yaw;const ty=wrap(L.rel.yaw*Math.PI/180);A.pos.x=B.pos.x+lerp(g.fr.x,tx,e);A.pos.z=B.pos.z+lerp(g.fr.z,tz,e);A.yaw=g.yaw+g.fr.yaw+wrap(ty-g.fr.yaw)*e;
    const m=['clinch','drive'].includes(g.pos)?.75:1.25;const bx=B.pos.x,bz=B.pos.z;clampCage(B.pos,m);
    if(g.pos==='drive'){B.pos.x-=Math.sin(g.yaw)*1.5*dt;B.pos.z-=Math.cos(g.yaw)*1.5*dt}
    if(g.pos==='clinch'&&this.phase==='fight'){const cx=A.ctl.fwd*Math.sin(A.yaw)+A.ctl.side*Math.cos(A.yaw)+B.ctl.fwd*Math.sin(B.yaw)+B.ctl.side*Math.cos(B.yaw),cz=A.ctl.fwd*Math.cos(A.yaw)-A.ctl.side*Math.sin(A.yaw)+B.ctl.fwd*Math.cos(B.yaw)-B.ctl.side*Math.sin(B.yaw);B.pos.x+=cx*.45*dt;B.pos.z+=cz*.45*dt;g.yaw+=Math.sin(this.t*.7)*.12*dt}
    // poses
    for(const[f,k]of[[A,'top'],[B,'bot']]){const tg=G[k];if(f.act){const a=f.act;a.t+=dt*a.sp;if(!a.hit&&a.t>=a.m.hit){a.hit=true;this.gHit(f,a)}if(f.act){f.sample(a,f.P);if(a.t>=a.m.dur){f.act=null;f.gfrom=null}}}
      else if(u<1&&f.gfrom){mix(f.P,f.gfrom,tg,e)}else{const r=damp(9,dt);for(let i=0;i<NF;i++)f.P[i]+=(tg[i]-f.P[i])*r}}
    if(g.sub){const q=Math.sin(this.t*(9+g.sub.p*8))*(.6+g.sub.p*1.6);A.P[FI.cpit]-=q*.9+g.sub.p*1.2;B.P[FI.cpit]+=q;B.P[FI.nrol]+=q*1.6;const at=g.sub.by;at.P[FI.cpit]-=g.sub.p*.8}
    // hands on the partner
    const grip=(me,ot,H,on)=>{me.hold=null;if(!H||!on)return;const h={};for(const[k,v]of Object.entries(H)){const bn=v[0].replace('T:',''),p=V(v[1],v[2],v[3]).applyQuaternion(ot.rig.g[bn]).add(ot.rig.p[bn]);h[k==='l'?'L':'R']={p,w:e*(me.act?0:1)}}me.hold=h};
    grip(A,B,G.tg,true);grip(B,A,G.bg,g.t>.05);
    if(this.phase!=='fight'){return}
    if(g.sub)return this.subStep(dt);
    if(g.tr)return this.trStep(dt);
    if(u<1&&g.pos!=='clinch'||g.pos==='drive')return;
    for(const[f,isTop]of[[A,true],[B,false]]){for(const n of f.ctl.press)f.gb={n,t:this.t};const q=f.gb;if(q&&this.t-q.t<.4&&!(f.act&&f.act.t<f.act.m.hit*1.4)){f.gb=null;if(this.gAct(f,isTop,q.n)===true)return}}
    if(g.pos==='clinch'&&g.since>6.5)return this.breakUp('Wasit memisahkan');
    if(g.idle>11&&g.pos!=='clinch')return this.breakUp('Wasit: berdiri!')}
  gAct(f,top,n){const g=this.gr,o=f.opp;const st=(id)=>{const m=GM[id],b=GP[g.pos==='guard'&&top?'posture':g.pos][top?'top':'bot'];const mm={...m,zone:'head',kf:[...m.o.map(([t,p],i)=>({t,p:pose(b,p),e:t===m.hit?'in':'io'})),{t:m.dur,p:b,e:'io'}]};f.act={id,m:mm,t:0,sp:(.85+.3*f.s.spd/100)*lerp(.75,1,cl(f.sta/40)),from:new Float32Array(f.P),hit:false,ground:true,aimFn:()=>{const r=o.rig;return(f.aimV??=V()).copy(r.p.head).lerp(r.p.top,.45).addScaledVector(V(f.pos.x-o.pos.x,g.pos==='clinch'?0:1.1,f.pos.z-o.pos.z).normalize(),.09)}};f.cost(m.sta);f.rs.thrown++;f.total.thrown++;sfx.whoosh(.7);if(top)g.post=1.5;g.idle=0};
    if(g.pos==='clinch'){if(['jab','cross','hook','upper'].includes(n)){st('cpunch');return}if(['leg','bodyk','headk','lowkick','bodykick','headkick','front'].includes(n)){st('cknee');f.act.zone=n==='headkick'?'head':'body';return}
      if(n==='td'||n==='adv'){const c=cl(.42+(f.s.td-o.s.tdd)*.009+(f.sta-o.sta)*.003);f.cost(9);f.rs.tda++;f.total.tda++;if(R()<c){f.rs.td++;f.total.td++;this.msg('TAKEDOWN',f.side);sfx.roar(.5);if(!top){g.top=f;g.bot=o;g.yaw=f.yaw+Math.PI;const y=wrap(g.yaw);g.yaw=y}g.next={pos:'side',in:.01,dur:.62,fall:true};g.fallT=0;this.setPos('drive',.2);g.next={pos:R()<.5?'side':'guard',in:.24,dur:.5,fall:true}}else this.msg('BERTAHAN',o.side,'s');return true}
      if(n==='clinch'||n==='slipL'||n==='slipR'||n==='up'||n==='dash'){if(R()<.55+(f.s.tdd-o.s.td)*.006){this.breakUp('');return true}f.cost(3)}return}
    if(top){const mp={jab:'gjab',cross:'gcross',hook:'ghook',upper:'gelbow'};if(mp[n]){st(mp[n]);return}
      if(n==='td'||n==='adv'){if(g.pos==='mount')return;return this.tryTr(f,g.pos==='guard'?'side':'mount',top)}
      if(n==='sig'||n==='sub'){if(g.pos==='guard'){this.msg('Lewati guard dulu',f.side,'s');return}return this.startSub(f,g.pos==='mount'?'armbar':'rnc')}
      if(n==='up'||n==='clinch'){this.breakUp('');return true}}
    else{if(['jab','cross','hook','upper'].includes(n)){st('bpunch');return}
      if(n==='td'||n==='adv'||n==='up'||n==='clinch')return this.tryTr(f,'up',top);
      if(n==='sig'||n==='sub'){if(g.pos!=='guard'){this.msg('Kembali ke guard dulu',f.side,'s');return}return this.startSub(f,'triangle')}}}
  gHit(f,a){const g=this.gr,o=f.opp,top=f===g.top,m=a.m;const z=a.zone||'head';const cov=o.ctl.block&&!(a.id==='cknee'&&z==='body');const pm=top?{guard:.82,side:.92,mount:1.18,clinch:1}[g.pos]||1:g.pos==='clinch'?1:.8;let d=.52*m.dmg*this_(f.s.pow)*lerp(.6,1,f.s.gnd/100)*lerp(.55,1,cl(f.sta/50))*pm*(.85+R()*.3)*(cov?.34:1)*(f.aiDmg||1)*f.mod.dmg*o.mod.def;
    f.rs.landed++;f.total.landed++;f.rs[z]++;f.total[z]++;const p=(z==='head'?o.rig.p.head.clone().lerp(o.rig.p.top,.45):o.rig.p.chest.clone());
    if(cov)sfx.block();else(a.id==='cknee'?sfx.kick:sfx.punch)(.45+d*.07);this.fx&&this.fx.hit(p,d/9,!cov&&o.hp.head<82,V(R()-.5,.2,R()-.5));this.stop=cov?.01:.035;this.shake=Math.max(this.shake,cov?.08:cl(d*.05,.1,.5));
    const s=R()<.5?-1:1;if(z==='head')o.imp({ny:s*320*(cov?.3:1),np:-120,nr:s*120});else o.imp({cp:260,np:150});
    f.mom=Math.min(100,f.mom+d*1.3);o.lastHit=0;o.pain=1;this.inact=0;g.idle=0;f.rs.dmg+=d;f.total.dmg+=d;const real=d*lerp(1.5,.72,o.s.chin/100);o.hp[z]=Math.max(0,o.hp[z]-real*.95);if(!cov)o.mark(z,cl(d/7,.2,1.6));if(z==='body')o.sta=Math.max(0,o.sta-d);
    if(!cov){this.hype_(f.side,.04);if(top&&g.pos!=='clinch')this.call('gnp',f,{st:o.stun})}
    if(z==='head'&&!cov)o.stun+=real*lerp(1.9,1,o.hp.head/100);
    if(g.pos==='clinch'){if(o.hp.head<=0||o.stun>38)this.knock(o,f,{side:0,up:1},14,'head',o.hp.head<=0);return}
    if(top&&(o.hp.head<=0||o.stun>54)){this.finish(f,'TKO','Ground and pound');o.limp=true}}
  tryTr(f,to,top){const g=this.gr;if(g.since<.35)return;f.cost(8);g.tr={f,to,t:0,d:1.05,def:false,top};g.idle=0;this.emit({t:'tr',f,to,top});return true}
  trStep(dt){const g=this.gr,t=g.tr,f=t.f,o=f.opp;t.t+=dt;const w=Math.sin(t.t*11)*.03;f.P[FI.hx]+=w;f.P[FI.hy]+=Math.abs(w)*.4;o.P[FI.hx]-=w*.6;
    if(t.t>.12&&!t.def&&(o.ctl.press.includes('td')||o.ctl.press.includes('adv')||o.ctl.press.includes('defend'))){t.def=true;o.cost(3);this.msg('DITAHAN',o.side,'s')}
    if(t.t<t.d)return;g.tr=null;const pen={guard:0,side:-.06,mount:-.22}[g.pos]||0;let c=.62+(f.s.gnd-o.s.gnd)*.008+(f.sta-o.sta)*.004+(f===g.bot?pen:0)+(o.stun>14?.22:0)-(f.stun>14?.3:0)-(t.def?.5:0);
    if(R()<cl(c,.05,.95)){f.mom=Math.min(100,f.mom+6);
      if(t.to==='up'){if(g.pos==='mount'){this.msg('KEMBALI KE GUARD',f.side,'s');this.setPos('guard',.6)}else if(R()<.28+(f.s.gnd-70)*.006){this.msg('SWEEP!',f.side);this.call('sweep',f);this.swap(R()<.5?'guard':'side')}else{this.msg('BERDIRI',f.side);this.call('feet',f);this.breakUp('',true)}}
      else{this.msg(t.to==='mount'?'FULL MOUNT':'SIDE CONTROL',f.side);this.call(t.to==='mount'?'mount':'pass',f);this.hype_(f.side,.1);sfx.roar(.35);this.setPos(t.to,.65)}}
    else{f.cost(4);if(t.def&&f===g.top&&R()<.18){this.msg('SWEEP!',o.side);this.call('sweep',o);this.swap('guard')}else if(!t.def)this.msg('GAGAL',f.side,'s')}}
  swap(pos){const g=this.gr,a=g.top;g.top=g.bot;g.bot=a;const y=Math.atan2(g.top.pos.x-g.bot.pos.x,g.top.pos.z-g.bot.pos.z);g.yaw=y;for(const f of[g.top,g.bot])f.rig.fade(.6);this.setPos(pos,.7)}
  breakUp(why,quick){const g=this.gr;if(!g)return;const{top:A,bot:B}=g;this.gr=null;if(why)this.msg(why,-1,'s');const lying=!['clinch','drive'].includes(g.pos);for(const f of[A,B]){f.hold=null;f.act=null;f.mode='stand';f.rig.fade(.42);f.vx=f.vz=0}
    const y=Math.atan2(B.pos.x-A.pos.x,B.pos.z-A.pos.z);A.yaw=y;B.yaw=y+Math.PI;const sp=lying?.42:.24;A.pos.x-=Math.sin(y)*sp;A.pos.z-=Math.cos(y)*sp;clampCage(A.pos,.45);
    A.snap(ST);A.place(A.pos.x,A.pos.z,A.yaw);if(lying){B.mode='rise';B.riseT=.7;B.snap(GP.post.bot)}else{B.snap(ST);B.place(B.pos.x,B.pos.z,B.yaw);B.vx=Math.sin(y)*.9;B.vz=Math.cos(y)*.9}A.vx=-Math.sin(y)*1.1;A.vz=-Math.cos(y)*1.1}
  startSub(f,kind){const g=this.gr,o=f.opp;f.cost(10);f.rs.sub++;f.total.sub++;this.msg(NAMES[kind].toUpperCase()+'!',f.side);sfx.roar(.7);this.setPos(kind,.75);const e=(f.s.sub-o.s.gnd)*.0035+(o.stun>14?.10:0)+(f.sta-o.sta)*.0016+(100-o.hp.head)*.0010;g.sub={kind,by:f,p:cl(.33+e,.18,.55),t:0,e};this.emit({t:'sub',f,kind});this.call('sub',f,{kind});this.hype_(f.side,.3);return true}
  subStep(dt){const g=this.gr,s=g.sub,A=s.by,B=A.opp;s.t+=dt;g.idle=0;if(s.t<.8){A.ctl.tug=B.ctl.tug=0;return}
    const pw=f=>.023*lerp(.55,1,cl(f.sta/60));s.p+=A.ctl.tug*pw(A)*lerp(.8,1.25,A.s.sub/100);s.p-=1.08*B.ctl.tug*pw(B)*lerp(.8,1.2,B.s.gnd/100);if(A.ctl.tug)A.cost(.7);if(B.ctl.tug)B.cost(.7);A.ctl.tug=B.ctl.tug=0;s.p+=(s.e*.55+(s.w||0))*dt;B.sta=Math.max(0,B.sta-dt*2.2);A.sta=Math.max(0,A.sta-dt*2.2);
    if(R()<dt*1.4)sfx.beat();
    if(s.p>=1){this.finish(A,'Submission',NAMES[s.kind]);return}
    if(s.p<=0||s.t>10){g.sub=null;B.mom=Math.min(100,B.mom+15);this.msg('LOLOS!',B.side);this.call('escape',B);this.hype_(B.side,.3);if(s.kind==='triangle')this.setPos('guard',.6);else if(R()<.45)this.breakUp('',true);else this.setPos(s.kind==='armbar'?'guard':'side',.7)}}
  // ---------------------------------------------------------------- rounds
  judge(){const s=f=>f.rs.dmg*1+f.rs.landed*.55+f.rs.kd*24+f.rs.td*4+f.rs.ctrl*.42+f.rs.sub*4;const[a,b]=this.f.map(s),r=[];for(let j=0;j<3;j++){const x=a*(.93+R()*.14)+1,y=b*(.93+R()*.14)+1;const hi=x>=y?0:1,q=Math.max(x,y)/Math.min(x,y);const lo=q>2.7&&Math.abs(x-y)>35?8:9;r.push(hi===0?[10,lo]:[lo,10])}return r}
  endRound(){sfx.horn();const j=this.judge();this.scores.push(j);const st=this.f.map(f=>({...f.rs}));this.phase='roundEnd';this.ten=false;const g=this.gr;if(g){g.sub=null;g.tr=null}
    if(this.round>=this.opt.rounds){const tot=[0,1,2].map(k=>this.scores.reduce((s,r)=>[s[0]+r[k][0],s[1]+r[k][1]],[0,0]));const w=[0,0];for(const[t,u]of tot){if(t>u)w[0]++;else if(u>t)w[1]++}const win=w[0]>w[1]&&w[0]>=2?0:w[1]>w[0]&&w[1]>=2?1:-1;const kind=win<0?'Seri':w[win]===3?'Unanimous Decision':w[1-win]===1?'Split Decision':'Majority Decision';this.over={win,how:win<0?'Seri':'Keputusan juri',by:kind,tot,round:this.round,clock:0};this.emit({t:'over',decision:true})}
    else this.emit({t:'round',st,j})}
  nextRound(){this.round++;this.clock=this.opt.sec;for(const f of this.f){f.hp.head=Math.min(100,f.hp.head+11);f.hp.body=Math.min(100,f.hp.body+12);f.hp.legs=Math.min(100,f.hp.legs+9);f.staMax=Math.min(100,f.staMax+12);f.sta=f.staMax;f.stun=0;f.rock=0;f.tc=0}this.resetPos()}
  finish(A,how,by){if(this.over)return;this.over={win:A.side,how,by,round:this.round,clock:this.clock};this.phase='over';A.act&&(A.act.can=0);this.emit({t:'over',ko:how!=='Submission'});sfx.roar(1.2)}
}
const this_=v=>lerp(.68,1.22,(v-40)/60);

// ------------------------------------------------------------------ CPU
const DIFF=[{re:.26,dl:.30,act:.72,ag:.75,tug:3.4,dmg:.8},{re:.56,dl:.20,act:1,ag:1,tug:5.0,dmg:1},{re:.70,dl:.15,act:1.3,ag:1.12,tug:6.6,dmg:1.05},{re:.84,dl:.10,act:1.65,ag:1.25,tug:8.0,dmg:1.12}];
const COMBOS={near:[['jab','cross'],['jab','cross','hook'],['hook','cross'],['cross','hook','leg'],['jab','upper','hook'],['b:bhook','hook'],['jab','b:cross','hook'],['upper'],['cross','upper'],['front']],mid:[['jab'],['jab','cross'],['jab','jab','cross'],['jab','leg'],['leg'],['b:jab','cross'],['jab','cross','bodyk']],far:[['leg'],['bodyk'],['front'],['headk'],['jab','headk'],['cross','bodyk']]};
export function makeAI(f,diff){const d=DIFF[diff];const S={q:[],w:.6,mv:0,md:{f:0,s:0},rt:0,seen:null,plan:null,bl:0,gt:0,tg:0};f.aiDmg=d.dmg;const ai=f.def.ai;
  f.think=dt=>{const c=f.ctl,o=f.opp,F=f.fight,g=F.gr;c.fwd=c.side=0;c.block=false;c.low=false;S.w-=dt*d.act;
    if(g){S.gt-=dt;const top=g.top===f;
      if(g.sub){if(S.sb!==g.sub){S.sb=g.sub;S.tk=.72+R()*.62}S.tg+=dt*d.tug*S.tk*(.8+R()*.4)*lerp(.6,1,cl(f.sta/60));while(S.tg>=1){c.tug++;S.tg-=1}return}
      if(g.tr){if(g.tr.f!==f&&!g.tr.def&&!S.trs){S.trs=1;S.trd=R()<d.re*.9?.2+R()*.5:9}if(g.tr.f!==f&&g.tr.t>S.trd){c.press.push('defend');S.trd=9}return}S.trs=0;
      if(o.act&&!o.act.hit&&!top)c.block=R()<.9&&S.gb;if(R()<dt*2)S.gb=R()<d.re+.2;if(o.act&&g.pos==='clinch')c.block=S.gb;
      if(S.gt<=0){S.gt=(.38+R()*.75)/d.act*(f.sta<25?2:1);const r=R(),gr=f.s.gnd/100,sb=f.s.sub/100;
        if(g.pos==='clinch'){c.press.push(f.rock>0||r<.12?'clinch':r<.30+ai.td?'td':r<.72?'bodyk':'cross')}
        else if(top){if(o.stun>18||g.pos==='mount'&&r<.72-sb*.2||r<.46)c.press.push(['jab','cross','hook','upper'][Math.floor(R()*4)]);else if(g.pos!=='guard'&&R()<sb*sb*.2&&g.since>1.5)c.press.push('sub');else if(g.pos!=='mount'&&R()<.45*gr+.1)c.press.push('td');else if(ai.td<.04&&R()<.12)c.press.push('up')}
        else{if(g.pos==='guard'&&R()<sb*sb*.16&&g.since>1.2)c.press.push('sub');else if(r<.42)c.press.push('td');else if(r<.6)c.press.push('jab')}}
      return}
    if(f.mode!=='stand')return;
    const D=f.dist,leg=ai.range*f.sz,tired=f.sta<26,hurt=f.rock>0,ohurt=o.rock>0||o.stun>15;
    if(o.mode==='lie'){if(f.sta>15){c.fwd=D>1.25?1:0;if(D<1.6){S.w-=dt;if(S.w<=0){S.w=.8;c.press.push('td');F.jumpIn(f)}}}return}
    if(o.mode==='rag'||o.mode==='rise'){c.fwd=D<1.5?-.5:0;c.side=.3;return}
    // reactions
    if(o.act&&o.act!==S.seen&&!o.act.hit){S.seen=o.act;S.rt=d.dl*(.7+R()*.7);S.rz=o.act.m.zone;S.rid=o.act.id;S.ro=R()<d.re*(tired?.75:1)}
    if(S.ro&&S.seen===o.act&&o.act&&!o.act.hit){S.rt-=dt;if(S.rt<=0&&D<o.act.m.range*1.35){S.ro=false;const r=R();if(S.rid==='shoot'){f.sprawl=.4}else if(S.rz==='head'&&r<.36&&!o.act.m.up&&!f.act){c.press.push(r<.13?'slipL':r<.26?'slipR':'lean');S.cq=.32}else{S.bl=.34+R()*.2;S.blo=S.rz!=='head'}}}
    f.sprawl=Math.max(0,(f.sprawl||0)-dt);
    if(S.bl>0){S.bl-=dt;c.block=true;c.low=S.blo;return}
    if(S.cq>0){S.cq-=dt;if(S.cq<=0){S.q=[R()<.5?'cross':'hook'];S.w=0}}
    // queue of strikes in a combination
    if(S.q.length){if(f.canAct()&&S.w<=0){let n=S.q.shift(),b=false;if(n.startsWith('b:')){b=true;n=n.slice(2)}if(n==='bhook')n='hook',b=true;S.low=b;c.low=b;f.start(n);S.w=.02+R()*.08/d.act;S.lowT=.1}else c.low=S.low;if(D>1.05)c.fwd=.8;if(!S.q.length)S.w=(.5+R()*1.15)/d.ag*(tired?1.9:1)*(ohurt?.35:1)*(1.45-ai.agg);return}
    if(f.mom<80&&!f.act&&(o.rock>0||D>2)&&R()<dt*(ohurt?.12:.05)*(f.hp.head>45?1:.2)){c.press.push('taunt');S.w=1.2;return}
    S.mv-=dt;if(S.mv<=0){S.mv=.45+R()*.9;S.md={f:(R()-.45)*.7,s:(R()-.5)*1.7}}
    const want=hurt||tired?2.1:ohurt?.85:leg;c.fwd=cl((D-want)*2.2,-1,1)+S.md.f*.35;c.side=S.md.s*(hurt?1:.62);
    const edge=Math.hypot(f.pos.x,f.pos.z);if(edge>AP-1.0&&c.fwd<0){c.side=Math.sign(S.md.s||1);c.fwd=Math.max(c.fwd,-.15)}
    if(hurt&&D<1.1&&R()<dt*3){c.press.push(R()<.6?'clinch':'td');return}
    if(S.w<=0&&!hurt){if(D<1.75*f.sz&&f.sta>9){
        if(f.mom>=100&&R()<.55&&M[f.def.sig].range*1.05>D-.1){c.press.push('sig');S.w=.9;return}
        if(R()<ai.td*(ohurt?.5:1)&&D<1.7){c.press.push('td');S.w=1.2;return}
        if(D<1.0&&R()<.05+ai.td*.2){c.press.push('clinch');S.w=1;return}
        let set=D<1.0?'near':D<1.32?'mid':'far';if(R()<ai.kick*.6)set='far';if(D>1.6)set='mid';S.q=[...COMBOS[set][Math.floor(R()*COMBOS[set].length)]];if(tired)S.q.length=1;S.w=0}
      else S.w=.12}
  }}
