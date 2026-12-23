// Verlet ragdoll: takes over the rig when a fighter is knocked down.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const N=['hips','ulL','ulR','neck','top','uaL','uaR','laL','laR','handL','handR','llL','llR','footL','footR'];
const RAD={hips:.12,ulL:.11,ulR:.11,neck:.11,top:.05,uaL:.09,uaR:.09,laL:.05,laR:.05,handL:.05,handR:.05,llL:.07,llR:.07,footL:.06,footR:.06};
const C=[['hips','ulL',1],['hips','ulR',1],['ulL','ulR',1],['neck','hips',.9],['neck','ulL',.7],['neck','ulR',.7],['uaL','uaR',.9],['uaL','neck',1],['uaR','neck',1],['uaL','hips',.5],['uaR','hips',.5],['uaL','ulR',.35],['uaR','ulL',.35],['top','neck',1],['top','uaL',.12],['top','uaR',.12],['uaL','laL',1],['laL','handL',1],['uaR','laR',1],['laR','handR',1],['ulL','llL',1],['llL','footL',1],['ulR','llR',1],['llR','footR',1]];
const MIN=[['handL','uaL',.24],['handR','uaR',.24],['footL','ulL',.34],['footR','ulR',.34],['llL','llR',.16],['footL','footR',.14],['handL','neck',.2],['handR','neck',.2],['laL','hips',.26],['laR','hips',.26],['top','hips',.5],['llL','neck',.36],['llR','neck',.36]];
export class Ragdoll{
  constructor(rig,prev,dt,imp){this.rig=rig;this.p={};this.o={};this.t=0;const r=rig;
    for(const n of N){this.p[n]=r.p[n].clone();const v=prev[n]?V().subVectors(r.p[n],prev[n]):V();v.clampLength(0,.07);this.o[n]=r.p[n].clone().sub(v)}
    this.len=C.map(([a,b])=>r.r0(a).distanceTo(r.r0(b)));this.l0=C.map(([a,b])=>this.p[a].distanceTo(this.p[b]));
    this.pole={};for(const s of'LR'){this.pole['a'+s]=V(0,-1,0);this.pole['l'+s]=V(0,0,1)}
    this.X0=V(1,0,0);this.kick(imp)}
  kick(imp){for(const n in imp){if(this.o[n])this.o[n].sub(V(...imp[n]).multiplyScalar(1/60))}}
  step(dt,bound){const p=this.p,o=this.o;this.t+=dt;const g=-9.8*dt*dt,tone=Math.max(0,1-this.t*3.2);
    for(const n of N){const a=p[n],b=o[n],m=4.6*dt,sp=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),q=(sp>m?m/sp:1)*.99,vx=(a.x-b.x)*q,vz=(a.z-b.z)*q;let vy=(a.y-b.y)*q;if(vy>0)vy*=.90;b.copy(a);a.x+=vx;a.y+=vy+g*(1-tone*.35);a.z+=vz}
    const d=V(),lk=Math.min(1,this.t*2.2);
    for(let it=0;it<9;it++){
      C.forEach(([a,b,k],i)=>{d.subVectors(p[b],p[a]);const l=d.length()||1e-5,L=this.l0[i]+(this.len[i]-this.l0[i])*lk,e=(l-L)/l*.5*k;p[a].addScaledVector(d,e);p[b].addScaledVector(d,-e)});
      for(const[a,b,m]of MIN){d.subVectors(p[b],p[a]);const l=d.length()||1e-5;if(l<m){const e=(l-m)/l*.5;p[a].addScaledVector(d,e);p[b].addScaledVector(d,-e)}}
      // knees bend forward, elbows bend back
      const x=V().subVectors(p.ulL,p.ulR).normalize(),up=V().subVectors(p.neck,p.hips).normalize(),fw=V().crossVectors(x,up);
      for(const s of'LR'){const m=V().addVectors(p['ul'+s],p['foot'+s]).multiplyScalar(.5);d.subVectors(p['ll'+s],m);const q=d.dot(fw);if(q<.02){p['ll'+s].addScaledVector(fw,(.02-q)*.12);p['foot'+s].addScaledVector(fw,-(.02-q)*.08)}
        m.addVectors(p['ua'+s],p['hand'+s]).multiplyScalar(.5);d.subVectors(p['la'+s],m);const q2=-d.dot(fw);if(q2<-.02)p['la'+s].addScaledVector(fw,-(-.02-q2)*.1)}
      for(const n of N){const a=p[n],r=RAD[n];if(a.y<r){a.y=r;const b=o[n],f=.55;b.x+=(a.x-b.x)*f*.35;b.z+=(a.z-b.z)*f*.35;if(b.y<r)b.y=r}bound&&bound(a,.12)}
    }
  }
  energy(){let e=0;for(const n of N)e+=this.p[n].distanceToSquared(this.o[n]);return e}
  pose(){const R=this.rig,p=this.p,g=R.g,P=R.p,m=new T.Matrix4();
    const quat=(l,r,a,b,q,l0,r0,a0,b0)=>{const x=V().subVectors(l,r).normalize(),y=V().subVectors(b,a);y.addScaledVector(x,-y.dot(x)).normalize();const z=V().crossVectors(x,y);const M=new T.Matrix4().makeBasis(x,y,z);
      const x0=V().subVectors(l0,r0).normalize(),y0=V().subVectors(b0,a0);y0.addScaledVector(x0,-y0.dot(x0)).normalize();const M0=new T.Matrix4().makeBasis(x0,y0,V().crossVectors(x0,y0)).transpose();q.setFromRotationMatrix(M.multiply(M0))};
    const r=n=>R.r0(n);
    quat(p.ulL,p.ulR,p.hips,p.neck,g.hips,r('ulL'),r('ulR'),r('hips'),r('neck'));quat(p.uaL,p.uaR,p.hips,p.neck,g.chest,r('uaL'),r('uaR'),r('hips'),r('neck'));
    g.spine.copy(g.hips).slerp(g.chest,.5);quat(p.uaL,p.uaR,p.neck,p.top,g.head,r('uaL'),r('uaR'),r('neck'),r('top'));g.neck.copy(g.chest).slerp(g.head,.5);
    P.hips.copy(p.hips);P.neck.copy(p.neck);P.top.copy(p.top);P.head.copy(p.neck).lerp(p.top,.36);P.chest.copy(p.hips).lerp(p.neck,.66);P.spine.copy(p.hips).lerp(p.neck,.3);
    for(const s of'LR'){g['clav'+s].copy(g.chest);P['ua'+s].copy(p['ua'+s]);P['la'+s].copy(p['la'+s]);P['hand'+s].copy(p['hand'+s]);P['ul'+s].copy(p['ul'+s]);P['ll'+s].copy(p['ll'+s]);P['foot'+s].copy(p['foot'+s]);
      const fw=V(0,0,1).applyQuaternion(g.chest),bk=fw.clone().multiplyScalar(-1);
      const pole=(a,b,c,k,def)=>{const d=V().subVectors(c,a),e=V().subVectors(b,a);const dn=d.clone().normalize();e.addScaledVector(dn,-e.dot(dn));const P_=this.pole[k];if(e.length()>.025)P_.lerp(e.normalize(),.5);else P_.lerp(def,.1);const q=P_.clone().addScaledVector(dn,-P_.dot(dn)).normalize();return V().crossVectors(q,dn).normalize()};
      R.armFK(s,p['ua'+s],p['la'+s],p['hand'+s],pole(p['ua'+s],p['la'+s],p['hand'+s],'a'+s,bk),V(s==='L'?1:-1,0,0).applyQuaternion(g.chest));
      R.legFK(s,p['ul'+s],p['ll'+s],p['foot'+s],pole(p['ul'+s],p['ll'+s],p['foot'+s],'l'+s,V(0,0,1).applyQuaternion(g.hips)),null,1,28)}
    R.apply()}
}
