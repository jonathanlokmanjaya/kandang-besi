// Builds a skinned, posable fighter from the asset files.
import * as T from 'three';
export const BONES=['hips','spine','chest','neck','head','clavL','uaL','uaTL','laL','laTL','handL','ulL','ulTL','llL','footL','toeL','clavR','uaR','uaTR','laR','laTR','handR','ulR','ulTR','llR','footR','toeR'];
export const PARENT={hips:null,spine:'hips',chest:'spine',neck:'chest',head:'neck'};
for(const s of 'LR')Object.assign(PARENT,{['clav'+s]:'chest',['ua'+s]:'clav'+s,['uaT'+s]:'ua'+s,['la'+s]:'uaT'+s,['laT'+s]:'la'+s,['hand'+s]:'laT'+s,['ul'+s]:'hips',['ulT'+s]:'ul'+s,['ll'+s]:'ulT'+s,['foot'+s]:'ll'+s,['toe'+s]:'foot'+s});
const Q=2.2/32767;
const dec=(s,C)=>{const b=atob(s),n=b.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const cache={};export const MO=['blink','open','pain'];
export const json=u=>cache[u]??=fetch(u).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.json()});
const TL=new T.TextureLoader();
export const tex=(u,srgb=true)=>cache['t'+u]??=TL.loadAsync(u).then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t});
const floats=(s)=>{const a=dec(s,Int16Array),f=new Float32Array(a.length);for(let i=0;i<a.length;i++)f[i]=a[i]*Q;return f};
function normals(p,idx){const n=new Float32Array(p.length);for(let i=0;i<idx.length;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
  const x1=p[b]-p[a],y1=p[b+1]-p[a+1],z1=p[b+2]-p[a+2],x2=p[c]-p[a],y2=p[c+1]-p[a+1],z2=p[c+2]-p[a+2];const x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2;
  for(const k of[a,b,c]){n[k]+=x;n[k+1]+=y;n[k+2]+=z}}
  for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}return n}
const headBind=n=>{const i=new Uint8Array(n*4),w=new Uint8Array(n*4);for(let k=0;k<n;k++){i[k*4]=4;w[k*4]=255}return[i,w]};
function geo(pos,idx,uv,si,sw,nrm){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nrm||normals(pos,idx),3));
  if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2,true));if(!si)[si,sw]=headBind(pos.length/3);g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4,true));g.setIndex(new T.BufferAttribute(idx,1));return g}

// ---------- cloth artwork
function shade(c,k){return '#'+new T.Color(c).multiplyScalar(k).getHexString()}
function shortsArt(kit,name,style){const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const X=(v,b)=>b?W*(.5+(2.6-v)/5.2*.5):W*((v+2.6)/5.2*.5),Y=v=>H*(1-(v+2.6)/4.2);
  const hem=style==='board'?-1.72:-.72;
  for(const b of[0,1]){const top=b?1.34:1.18;x.save();const x0=b?W/2:0;x.beginPath();x.rect(x0,Y(top),W/2,Y(hem)-Y(top));x.clip();
    x.fillStyle=kit.a;x.fillRect(x0,0,W/2,H);
    // side panels
    x.fillStyle=kit.b;for(const s of[-1,1]){x.beginPath();x.moveTo(X(s*2.6,b),Y(top));x.lineTo(X(s*1.15,b),Y(top));x.quadraticCurveTo(X(s*1.45,b),Y(-.2),X(s*(style==='board'?1.0:1.5),b),Y(hem));x.lineTo(X(s*2.6,b),Y(hem));x.fill()}
    x.strokeStyle=kit.c;x.lineWidth=5;for(const s of[-1,1]){x.beginPath();x.moveTo(X(s*1.15,b),Y(top));x.quadraticCurveTo(X(s*1.45,b),Y(-.2),X(s*(style==='board'?1.0:1.5),b),Y(hem));x.stroke()}
    // fabric weave
    x.globalAlpha=.05;for(let i=0;i<W/2;i+=3){x.fillStyle=i%2?'#000':'#fff';x.fillRect(x0+i,0,1,H)}x.globalAlpha=1;
    // waistband + hem
    x.fillStyle=kit.w||shade(kit.a,.45);x.fillRect(x0,Y(top),W/2,Y(.86)-Y(top));x.fillStyle=kit.c;x.fillRect(x0,Y(.86),W/2,3);x.fillRect(x0,Y(hem)-9,W/2,5);
    x.textAlign='center';x.textBaseline='middle';x.fillStyle=kit.t||'#fff';x.font='800 28px "Barlow Condensed",Impact,sans-serif';x.fillText(b?name:'RIMBA',X(0,b),Y(1.02));
    if(style==='board'){x.font='italic 800 38px "Barlow Condensed",Impact,sans-serif';x.fillText(b?'':kit.s,X(1.12,b),Y(-1.12),120)}
    else if(b){x.font='800 40px "Barlow Condensed",Impact,sans-serif';x.fillText(kit.s,X(0,b),Y(.45))}
    x.restore();
    if(style==='board'){x.globalCompositeOperation='destination-out';for(const s of[-1,1]){x.beginPath();x.moveTo(X(s*2.6,b),Y(-.95));x.lineTo(X(s*1.98,b),Y(hem)+4);x.lineTo(X(s*2.6,b),Y(hem)+4);x.fill()}x.globalCompositeOperation='source-over'}
  }
  return art(c)}
function art(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function topArt(kit){const W=1024,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const X=(v,b)=>b?W*(.5+(1.8-v)/3.6*.5):W*((v+1.8)/3.6*.5),Y=v=>H*(1-(v-2.5)/3.5);
  for(const b of[0,1]){x.fillStyle=kit.a;x.beginPath();x.moveTo(X(-1.8,b),Y(2.95));x.lineTo(X(1.8,b),Y(2.95));x.lineTo(X(1.8,b),Y(4.45));x.quadraticCurveTo(X(1.15,b),Y(4.6),X(1.12,b),Y(5.95));x.lineTo(X(.62,b),Y(5.95));x.quadraticCurveTo(X(.6,b),Y(b?5.0:4.75),X(0,b),Y(b?4.9:4.62));x.quadraticCurveTo(X(-.6,b),Y(b?5.0:4.75),X(-.62,b),Y(5.95));x.lineTo(X(-1.12,b),Y(5.95));x.quadraticCurveTo(X(-1.15,b),Y(4.6),X(-1.8,b),Y(4.45));x.fill();
    x.save();x.globalCompositeOperation='source-atop';const l=b?W/2:0;x.fillStyle=kit.b;for(const s of[-1,1]){x.beginPath();x.moveTo(X(s*1.8,b),Y(2.9));x.lineTo(X(s*.85,b),Y(2.9));x.quadraticCurveTo(X(s*1.2,b),Y(3.8),X(s*1.1,b),Y(4.8));x.lineTo(X(s*1.8,b),Y(4.8));x.fill()}
    x.fillStyle=kit.w||shade(kit.a,.45);x.beginPath();x.rect(l,Y(3.2),W/2,Y(2.95)-Y(3.2));x.fill();x.fillStyle=kit.c;x.fillRect(l,Y(3.2),W/2,4);x.fillStyle=kit.t||'#fff';x.textAlign='center';x.font='800 44px "Barlow Condensed",Impact,sans-serif';if(!b)x.fillText('RIMBA',X(0,b),Y(3.9));x.restore()}
  return art(c)}
function solidArt(col,Y0,Y1,lo,hi,extra){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');const Y=v=>512*(1-(v-Y0)/(Y1-Y0));x.fillStyle=col;x.fillRect(0,Y(hi),512,Y(lo)-Y(hi));extra&&extra(x,Y);return art(c)}

// ---------- materials
const NOISE=(()=>{const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);for(let i=0;i<n*n;i++){const v=118+Math.random()*20;d.data.set([v,v,v,255],i*4)}x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(34,34);return t})();
export function skinMaterial(map,dmg,o={}){const m=new T.MeshPhysicalMaterial({map,roughness:.56,metalness:0,clearcoat:.0,clearcoatRoughness:.32,bumpMap:NOISE,bumpScale:.35,envMapIntensity:.55});
  const u=m.userData.u={dmg:{value:dmg},sweat:{value:0},hit:{value:0},sss:{value:o.sss??1}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uDmg:u.dmg,uSweat:u.sweat,uHit:u.hit,uSss:u.sss});
    s.fragmentShader='uniform sampler2D uDmg;uniform float uSweat,uHit,uSss;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      vec4 dm=texture2D(uDmg,vMapUv);
      float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.50,.50)+vec3(.05,0.,0.),clamp(dm.r*1.1,0.,1.)*.75);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.27,.42),clamp(dm.b*1.2-.15,0.,1.)*.8);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.006,.006),smoothstep(.25,.6,dm.g)*.94);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.34,uSweat);roughnessFactor=mix(roughnessFactor,.2,smoothstep(.25,.6,dm.g)*.9);`)
    .replace('#include <opaque_fragment>',`
      {float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);float rim=pow(1.-ndv,3.);
       outgoingLight+=diffuseColor.rgb*vec3(1.,.32,.2)*rim*.22*uSss*(.4+dot(reflectedLight.directDiffuse,vec3(.4)));
       outgoingLight+=vec3(1.,.25,.15)*uHit*.10;}
      #include <opaque_fragment>`)};
  return m}
function clothMat(map,rough=.8,U){const m=new T.MeshStandardMaterial({map,roughness:rough,alphaTest:.5,side:T.DoubleSide,envMapIntensity:.35,bumpMap:NOISE,bumpScale:.6});
  if(U)m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='uniform vec3 uLagL,uLagR;uniform float uCt;\n'+s.vertexShader.replace('#include <project_vertex>',`{float k=clamp((.62-uv.y)/.42,0.,1.);k*=k;vec3 lg=position.x>0.?uLagL:uLagR;transformed+=lg*k+normalize(objectNormal)*k*sin(uCt*9.+position.y*38.+position.x*23.)*min(.012,length(lg)*.22);}\n#include <project_vertex>`)};return m}

export async function loadFighter(def,A='assets/',lod=1){
  const id=def.id,[d,skin,eyesT]=await Promise.all([json(A+id+'.json'),tex(A+id+'_skin.jpg'),tex(A+'eyes.jpg')]);
  const [S,browT,lashT,hairT]=await Promise.all([json(A+'body_'+d.gender+'.json'),tex(A+'brow_'+id+'.png'),tex(A+'lash.png'),d.parts.hair?tex(A+'hair_'+id+'.png'):null]);
  const root=new T.Group();root.name=id;const clothU={uLagL:{value:new T.Vector3()},uLagR:{value:new T.Vector3()},uCt:{value:0}};const bones={},list=[];
  for(const n of BONES){const b=new T.Bone();b.name=n;bones[n]=b;list.push(b);const p=PARENT[n],r=d.j[n];if(p){const q=d.j[p];b.position.set(r[0]-q[0],r[1]-q[1],r[2]-q[2]);bones[p].add(b)}else{b.position.set(...r);root.add(b)}}
  root.updateMatrixWorld(true);const skel=new T.Skeleton(list);const meshes={};
  const add=(n,g,m,o={})=>{const k=new T.SkinnedMesh(g,m);k.bind(skel,new T.Matrix4());k.frustumCulled=false;k.castShadow=o.cast??true;k.receiveShadow=o.recv??true;k.renderOrder=o.ro||0;root.add(k);meshes[n]=k;return k};
  // body
  const P=floats(d.pos),vm=dec(S.vmap,Uint16Array),idxS=dec(S.idx,Uint16Array),n=vm.length;
  const iu=new Uint16Array(idxS.length);for(let i=0;i<iu.length;i++)iu[i]=vm[idxS[i]];
  const N=normals(P,iu);const pos=new Float32Array(n*3),nor=new Float32Array(n*3),bsi=dec(S.si,Uint8Array),bsw=dec(S.sw,Uint8Array),si=new Uint8Array(n*4),sw=new Uint8Array(n*4);
  for(let i=0;i<n;i++){const v=vm[i];for(let k=0;k<3;k++){pos[i*3+k]=P[v*3+k];nor[i*3+k]=N[v*3+k]}for(let k=0;k<4;k++){si[i*4+k]=bsi[v*4+k];sw[i*4+k]=bsw[v*4+k]}}
  const uv=dec(S.uv,Uint16Array),bg=geo(pos,idxS,uv,si,sw,nor);
  bg.morphAttributes.position=MO.map(mn=>{const[a,b]=d.morph[mn],bi=dec(a,Uint16Array),bd=floats(b),mp=new Float32Array(n*3),mm=new Map();bi.forEach((v,i)=>mm.set(v,i));for(let i=0;i<n;i++){const q=mm.get(vm[i]);if(q!==undefined)for(let k=0;k<3;k++)mp[i*3+k]=bd[q*3+k]}return new T.BufferAttribute(mp,3)});bg.morphTargetsRelative=true;
  const dc=document.createElement('canvas');dc.width=dc.height=lod?1024:512;const dx=dc.getContext('2d');dx.fillStyle='#000';dx.fillRect(0,0,dc.width,dc.width);const dt=new T.CanvasTexture(dc);dt.generateMipmaps=false;dt.minFilter=T.LinearFilter;
  const sm=skinMaterial(skin,dt);const body=add('body',bg,sm);body.updateMorphTargets();const morphs=[body];
  const kit=def.kit||{a:'#222',b:'#111',c:'#888',s:''};
  for(const[k,p]of Object.entries(d.parts)){const pp=floats(p.pos),ix=dec(p.idx,Uint16Array),u=p.uv&&dec(p.uv,Uint16Array),i4=p.si&&dec(p.si,Uint8Array),w4=p.sw&&dec(p.sw,Uint8Array);let nr;if(p.nrm){const a=dec(p.nrm,Int8Array);nr=Float32Array.from(a,v=>v/127)}
    const g=geo(pp,ix,u,i4,w4,nr);let m,o={};
    if(k==='eyes'){m=new T.MeshPhysicalMaterial({map:eyesT,roughness:.12,clearcoat:.6,clearcoatRoughness:.05,envMapIntensity:.9});o={cast:false}}
    else if(k==='brows'){m=new T.MeshStandardMaterial({map:browT,transparent:true,depthWrite:false,roughness:.8,color:def.browc||'#fff',polygonOffset:true,polygonOffsetFactor:-2});o={cast:false,ro:2}}
    else if(k==='lash'){m=new T.MeshStandardMaterial({map:lashT,transparent:true,depthWrite:false,roughness:.9,side:T.DoubleSide,color:'#111'});o={cast:false,ro:3};}
    else if(k==='hair'){m=new T.MeshStandardMaterial({map:hairT,color:def.hair||'#241a14',alphaTest:.42,side:T.DoubleSide,roughness:.58,envMapIntensity:.5});if(def.hairBack)o={}}
    else if(k==='board'||k==='tight'){m=clothMat(shortsArt(kit,def.last,k),k==='board'?.78:.62,k==='board'?clothU:null)}
    else if(k==='top')m=clothMat(topArt(kit),.62);
    else if(k==='pants')m=clothMat(solidArt('#121214',-7.4,1.4,-7.25,1.2),.85);
    else if(k==='tee')m=clothMat(solidArt('#17181b',0,6,.75,5.93,(x,Y)=>{x.fillStyle='#c9ccd2';x.font='800 34px "Barlow Condensed",Impact';x.textAlign='center';x.fillText('REFEREE',384,Y(4.4))}),.85);
    else if(k==='gloves'){const c=dec(p.c,Uint8Array),col=new Float32Array(c.length*3),A3=[new T.Color('#0b0b0d'),new T.Color(kit.g||'#0b0b0d').multiplyScalar(.8),new T.Color(kit.g||'#141416')];for(let i=0;i<c.length;i++)A3[c[i]].toArray(col,i*3);g.setAttribute('color',new T.BufferAttribute(col,3));m=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.42,clearcoat:.25,clearcoatRoughness:.4,side:T.DoubleSide,envMapIntensity:.7})}
    else if(k==='teeth'){m=new T.MeshPhysicalMaterial({color:kit.mg||kit.b||'#eee',roughness:.35,clearcoat:.4,envMapIntensity:.5});o={cast:false}}
    if(p.m){g.morphAttributes.position=MO.map(n=>new T.BufferAttribute(p.m[n]?floats(p.m[n]):new Float32Array(pp.length),3));g.morphTargetsRelative=true}
    const mesh=add(k,g,m,o);if(p.m){mesh.updateMorphTargets();morphs.push(mesh)}}
  const f={def,root,bones,list,skel,meshes,rest:d.j,skinMat:sm,dmg:{c:dc,x:dx,t:dt},pos,uv,data:d,
    face(a,b,c){for(const m of morphs){const i=m.morphTargetInfluences;i[0]=a;i[1]=b;i[2]=c}},clothU,
    uvNear(x,y,z){let b=1e9,k=0;for(let i=0;i<n;i++){const a=pos[i*3]-x,c=pos[i*3+1]-y,e=pos[i*3+2]-z,q=a*a+c*c+e*e;if(q<b){b=q;k=i}}return[uv[k*2]/65535,1-uv[k*2+1]/65535]}};
  return f}
