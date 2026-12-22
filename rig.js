// Pose vector -> bones. A pose is a flat Float32Array; fields are named in F.
import * as T from 'three';import {BONES,PARENT} from './fighter.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),QN=()=>new T.Quaternion();
export const F={};let nf=0;
for(const k of['hx','hy','hz','hyaw','hpit','hrol','cyaw','cpit','crol','nyaw','npit','nrol','hs',
 'lx','ly','lz','lpx','lpy','lpz','ldx','ldy','ldz','la', 'rx','ry','rz','rpx','rpy','rpz','rdx','rdy','rdz','ra',
 'ax','ay','az','aw','ayaw','apit','aff','akx','aky','akz','aa', 'bx','by','bz','bw','byaw','bpit','bff','bkx','bky','bkz','ba'])F[k]=nf++;
export const NF=nf;
const G={h:['hx','hy','hz'],H:['hyaw','hpit','hrol'],C:['cyaw','cpit','crol'],N:['nyaw','npit','nrol'],l:['lx','ly','lz'],lp:['lpx','lpy','lpz'],ld:['ldx','ldy','ldz'],r:['rx','ry','rz'],rp:['rpx','rpy','rpz'],rd:['rdx','rdy','rdz'],a:['ax','ay','az'],ak:['akx','aky','akz'],b:['bx','by','bz'],bk:['bkx','bky','bkz']};
export function pose(base,o){const p=new Float32Array(NF);if(base)p.set(base);for(const k in o){if(G[k])G[k].forEach((n,i)=>p[F[n]]=o[k][i]);else p[F[k]]=o[k]}return p}
export function mix(out,a,b,t){for(let i=0;i<NF;i++)out[i]=a[i]+(b[i]-a[i])*t;return out}
const D2=Math.PI/180;
const _e=new T.Euler(0,0,0,'YXZ');
const eul=(q,y,p,r)=>q.setFromEuler(_e.set(p*D2,y*D2,r*D2,'YXZ'));
const m1=new T.Matrix4(),m2=new T.Matrix4();
function basis(q,u,h,u0,h0){ // rotation taking (u0,h0) to (u,h)
  const a=t1.crossVectors(u,h).normalize(),hh=t2.crossVectors(a,u).normalize();m1.makeBasis(u,hh,a);
  const a0=t3.crossVectors(u0,h0).normalize(),h1=t4.crossVectors(a0,u0).normalize();m2.makeBasis(u0,h1,a0).transpose();return q.setFromRotationMatrix(m1.multiply(m2))}
const t1=V(),t2=V(),t3=V(),t4=V(),t5=V(),t6=V(),t7=V(),t8=V(),t9=V(),qa=QN(),qb=QN(),qc=QN(),I=QN();
const Y=V(0,1,0);
export class Rig{
  constructor(f){this.f=f;const j=f.rest,v=k=>V(...j[k]);this.r={};for(const b of BONES)this.r[b]=v(b);
    for(const s of'LR'){const R=this['S'+s]={};R.sh=v('ua'+s);R.el=v('la'+s);R.wr=v('hand'+s);R.kn=v('kn'+s);R.u0=R.el.clone().sub(R.sh);R.l1=R.u0.length();R.u0.normalize();R.v0=R.wr.clone().sub(R.el);R.l2=R.v0.length();R.v0.normalize();R.h0=V().crossVectors(R.u0,R.v0).normalize();R.clav=v('clav'+s);R.c0=R.sh.clone().sub(R.clav).normalize();R.hd=R.kn.clone().sub(R.wr);R.hl=R.hd.length();R.hd.normalize();R.do=V(...j['do'+s]).normalize();
      R.str=QN().setFromUnitVectors(R.hd,R.v0);
      const L=this['L'+s]={};L.hp=v('ul'+s);L.kn=v('ll'+s);L.an=v('foot'+s);L.to=v('toe'+s);L.te=v('te'+s);L.u0=L.kn.clone().sub(L.hp);L.l1=L.u0.length();L.u0.normalize();L.v0=L.an.clone().sub(L.kn);L.l2=L.v0.length();L.v0.normalize();const d=L.an.clone().sub(L.hp).normalize();L.h0=V().crossVectors(V(0,0,1),d).normalize();
      const fd=L.te.clone().sub(L.an);L.splay=Math.atan2(fd.x,fd.z);L.ball=L.to.clone().sub(L.an);L.ball.y=-L.an.y}
    this.leg=this.LL.l1+this.LL.l2;this.arm=this.SL.l1+this.SL.l2;this.hipY=this.r.hips.y;this.neck0=this.r.neck;
    this.g={};for(const b of BONES)this.g[b]=QN();this.p={};for(const b of BONES)this.p[b]=V();for(const k of['knL','knR','teL','teR','top'])this.p[k]=V();
    this.top=v('top').sub(this.r.head);this.eye=v('eye').sub(this.r.head)}
  r0(n){return n==='top'?this._t??=this.r.head.clone().add(this.top):this.r[n]}
  fade(d){this.fd=d;this.ft=0;this.fq??={};for(const n of BONES)(this.fq[n]??=QN()).copy(this.f.bones[n].quaternion);(this.fp??=V()).copy(this.f.bones.hips.position)}
  tick(dt){if(this.fd){this.ft+=dt;if(this.ft>=this.fd)this.fd=0}}
  // o: pos(Vector3 world x,z), yaw(rad), mirror(bool), plant:{L,R world ball targets + yaw}, aim:Vector3, add: additive spring offsets
  solve(P,o){const f=this.f,g=this.g,p=this.p,r=this.r,k=o.mirror?-1:1,L=this.leg,yaw=o.yaw,qF=qa.setFromAxisAngle(Y,yaw),A=o.add||null;
    const w=(out,x,y,z)=>out.set(x*k,y,z).applyQuaternion(this.qF).add(this.o);
    this.qF??=QN();this.qF.copy(qF);this.o??=V();this.o.set(o.pos.x,o.pos.y||0,o.pos.z);
    // pelvis
    const hp=p.hips;w(hp,P[F.hx]*L,this.hipY+P[F.hy]*L,P[F.hz]*L);if(A){hp.x+=A.hx;hp.y+=A.hy;hp.z+=A.hz}
    const e=(q,a,b,c)=>eul(q,P[a]*k,P[b],P[c]*k);
    g.hips.copy(this.qF).multiply(e(qb,F.hyaw,F.hpit,F.hrol));
    e(qc,F.cyaw,F.cpit,F.crol);if(A){qc.multiply(eul(qb,A.cy*.6,A.cp*.6,A.cr*.6))}
    g.chest.copy(g.hips).multiply(qc);g.spine.copy(g.hips).slerp(g.chest,.5);
    p.spine.copy(r.spine).sub(r.hips).applyQuaternion(g.hips).add(hp);p.chest.copy(r.chest).sub(r.spine).applyQuaternion(g.spine).add(p.spine);p.neck.copy(r.neck).sub(r.chest).applyQuaternion(g.chest).add(p.chest);
    // head: hs mixes between facing frame and chest frame
    const hs=P[F.hs];qb.copy(this.qF).slerp(g.chest,hs);g.head.copy(qb).multiply(e(qc,F.nyaw,F.npit,F.nrol));if(A)g.head.multiply(eul(qc,A.ny,A.np,A.nr));
    g.neck.copy(g.chest).slerp(g.head,.45);p.head.copy(r.head).sub(r.neck).applyQuaternion(g.neck).add(p.neck);p.top.copy(this.top).applyQuaternion(g.head).add(p.head);
    // arms
    for(const s of'LR'){const lead=(s==='L')!==!!o.mirror,c=lead?'l':'r',R=this['S'+s],a=this.arm;
      const H=t5.set(P[F[c+'x']]*k*a,P[F[c+'y']]*a,P[F[c+'z']]*a);if(hs>0){t6.copy(H).applyQuaternion(g.chest);H.applyQuaternion(this.qF).lerp(t6,hs)}else H.applyQuaternion(this.qF);H.add(p.neck);
      const pole=t7.set(P[F[c+'px']]*k,P[F[c+'py']],P[F[c+'pz']]);if(hs>0){t6.copy(pole).applyQuaternion(g.chest);pole.applyQuaternion(this.qF).lerp(t6,hs)}else pole.applyQuaternion(this.qF);
      const aw=P[F[c+'a']];
      const cp=p['clav'+s].copy(R.clav).sub(r.chest).applyQuaternion(g.chest).add(p.chest);
      if(aw>0&&o.aim){t6.copy(o.aim).sub(cp).normalize().multiplyScalar(R.hl*.9);t8.copy(o.aim).sub(t6);H.lerp(t8,aw)}
      const T2=o.hand&&o.hand[s];if(T2&&T2.w>0)H.lerp(T2.p,T2.w);
      const dor=t9.set(P[F[c+'dx']]*k,P[F[c+'dy']],P[F[c+'dz']]);if(hs>0){t6.copy(dor).applyQuaternion(g.chest);dor.applyQuaternion(this.qF).lerp(t6,hs)}else dor.applyQuaternion(this.qF);
      this.armIK(s,H,pole,dor)}
    // legs
    for(const s of'LR'){const lead=(s==='L')!==!!o.mirror,c=lead?'a':'b',R=this['L'+s],pl=o.plant&&o.plant[s],W=pl?P[F[c+'w']]:1,ff=P[F[c+'ff']];
      const B=t5;w(B,P[F[c+'x']]*L,P[F[c+'y']]*L,P[F[c+'z']]*L);let ya=yaw+P[F[c+'yaw']]*k*D2,pit=P[F[c+'pit']];
      const aw=P[F[c+'a']];
      if(pl&&W<1){B.lerp(pl.p,1-W);let d=pl.yaw-ya;d=Math.atan2(Math.sin(d),Math.cos(d));ya+=d*(1-W)}
      const kp=t7.set(P[F[c+'kx']]*k,P[F[c+'ky']],P[F[c+'kz']]).applyQuaternion(this.qF);
      if(pl&&W<1){t6.set(Math.sin(ya),0,Math.cos(ya));kp.lerp(t6,(1-W)*.6)}
      // planted foot orientation
      const qf=qc.setFromAxisAngle(Y,ya-R.splay).multiply(qb.setFromAxisAngle(V(1,0,0),pit*D2));
      const an=t8.copy(R.ball).multiplyScalar(-1).applyQuaternion(qf);an.add(B);
      if(ff>0){an.lerp(B,ff)}
      if(aw>0&&o.aim)an.lerp(o.aim,aw);
      this.legIK(s,an,kp,qf,ff,pit)}
    this.apply()}
  armIK(s,H,pole,dor){const g=this.g,p=this.p,R=this['S'+s];
    const cp=p['clav'+s],gc=g['clav'+s];t1.copy(R.c0).applyQuaternion(g.chest);t2.copy(H).sub(cp);const reach=Math.min(1,t2.length()/(this.arm*1.05));t2.normalize();
    qb.setFromUnitVectors(t1,t2);qc.copy(I).slerp(qb,.10+.16*reach*reach);gc.copy(qc).multiply(g.chest);
    const S=p['ua'+s].copy(R.sh).sub(R.clav).applyQuaternion(gc).add(cp);
    const d=t6.copy(H).sub(S);let D=d.length();const mx=R.l1+R.l2-.004,mn=Math.abs(R.l1-R.l2)+.05;if(D<1e-4){d.set(0,0,1);D=1e-4}d.divideScalar(D);D=Math.min(mx,Math.max(mn,D));
    t1.copy(pole).addScaledVector(d,-pole.dot(d));if(t1.lengthSq()<1e-6)t1.set(0,-1,0).addScaledVector(d,d.y);t1.normalize();
    const x=(D*D+R.l1*R.l1-R.l2*R.l2)/(2*D),y=Math.sqrt(Math.max(0,R.l1*R.l1-x*x));
    const E=p['la'+s].copy(S).addScaledVector(d,x).addScaledVector(t1,y),W=p['hand'+s].copy(S).addScaledVector(d,D);
    this.armFK(s,S,E,W,V().crossVectors(t1,d).normalize(),dor)}
  armFK(s,S,E,W,h,dor){const g=this.g,p=this.p,R=this['S'+s],gc=g['clav'+s];
    const u=V().copy(E).sub(S).normalize(),l=V().copy(W).sub(E).normalize();
    const qU=g['uaT'+s];basis(qU,u,h,R.u0,R.h0);
    t5.copy(R.u0).applyQuaternion(gc);qb.setFromUnitVectors(t5,u).multiply(gc);g['ua'+s].copy(qb).slerp(qU,.5);
    const qL=g['la'+s];basis(qL,l,h,R.v0,R.h0);
    // forearm twist to bring dorsal to dor
    qb.copy(qL).multiply(R.str);t5.copy(R.do).applyQuaternion(qb);t5.addScaledVector(l,-t5.dot(l)).normalize();t6.copy(dor).addScaledVector(l,-dor.dot(l));let an=0;if(t6.lengthSq()>1e-5){t6.normalize();an=Math.atan2(V().crossVectors(t5,t6).dot(l),t5.dot(t6));an=Math.max(-1.9,Math.min(1.9,an))}
    qc.setFromAxisAngle(l,an*.55);g['laT'+s].copy(qc).multiply(qL);qc.setFromAxisAngle(l,an);g['hand'+s].copy(qc).multiply(qb);
    p['uaT'+s].copy(S).lerp(E,.5);p['laT'+s].copy(E).lerp(W,.5);p['kn'+s].copy(R.hd).multiplyScalar(R.hl).applyQuaternion(g['hand'+s]).add(W)}
  legIK(s,A,pole,qf,ff,pit){const g=this.g,p=this.p,R=this['L'+s];
    const S=p['ul'+s].copy(R.hp).sub(this.r.hips).applyQuaternion(g.hips).add(p.hips);
    const d=t6.copy(A).sub(S);let D=d.length();const mx=R.l1+R.l2-.003,mn=.18;d.divideScalar(D||1);D=Math.min(mx,Math.max(mn,D));
    t1.copy(pole).addScaledVector(d,-pole.dot(d));if(t1.lengthSq()<1e-6)t1.set(0,0,1);t1.normalize();
    const x=(D*D+R.l1*R.l1-R.l2*R.l2)/(2*D),y=Math.sqrt(Math.max(0,R.l1*R.l1-x*x));
    const E=p['ll'+s].copy(S).addScaledVector(d,x).addScaledVector(t1,y),W=p['foot'+s].copy(S).addScaledVector(d,D);
    this.legFK(s,S,E,W,V().crossVectors(t1,d).normalize(),qf,ff,pit)}
  legFK(s,S,E,W,h,qf,ff,pit){const g=this.g,p=this.p,R=this['L'+s];
    const u=V().copy(E).sub(S).normalize(),l=V().copy(W).sub(E).normalize(),qU=g['ulT'+s];basis(qU,u,h,R.u0,R.h0);
    t5.copy(R.u0).applyQuaternion(g.hips);qb.setFromUnitVectors(t5,u).multiply(g.hips);g['ul'+s].copy(qb).slerp(qU,.55);
    const qL=g['ll'+s];basis(qL,l,h,R.v0,R.h0);
    qb.copy(qL).multiply(t0q.setFromAxisAngle(V(1,0,0),pit*D2));const gF=g['foot'+s];if(qf)gF.copy(qf).slerp(qb,ff);else gF.copy(qb);
    g['toe'+s].copy(gF).multiply(t0q.setFromAxisAngle(V(1,0,0),-Math.max(0,pit)*.8*D2*(1-ff)));
    p['ulT'+s].copy(S).lerp(E,.5);p['toe'+s].copy(R.to).sub(R.an).applyQuaternion(gF).add(W);p['te'+s].copy(R.te).sub(R.to).applyQuaternion(g['toe'+s]).add(p['toe'+s])}
  apply(){const b=this.f.bones,g=this.g;b.hips.position.copy(this.p.hips);b.hips.quaternion.copy(g.hips);for(const n of BONES){const pa=PARENT[n];if(pa)b[n].quaternion.copy(g[pa]).invert().multiply(g[n])}
    if(this.fd){let u=this.ft/this.fd;u=u*u*(3-2*u);b.hips.position.lerpVectors(this.fp,b.hips.position,u);for(const n of BONES){qa.copy(b[n].quaternion);b[n].quaternion.copy(this.fq[n]).slerp(qa,u)}}}
}
const t0q=QN();
