// Writes the animal as a GLB file, the common format of Blender, game engines
// and three.js: skin, eyes, scarf, fur cut from ribbons, a skeleton with plain
// names, and every move as a clip. What only the page's own shaders can do is
// left out: hair that turns to the camera, sways, and shines in the lamps.
// Lengths in the file are metres. He looks along +z and stands at y = 0. The page
// shows its animals mirrored, so the file is mirrored too, at the very end, in write().
import {clamp,lerp,ss} from './cat.js'
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const l=Math.hypot(...v);return l>1e-9?v.map(q=>q/l):[0,1,0]}
export const furs={None:0,Light:40000,Thick:150000}

// ---- the skeleton. own: the page's name for a joint. from: the joint it hangs
// on. at: the bone whose start it turns about.
const limbs=[['scap','shoulder'],['arm','upper_arm'],['fore','forearm'],['hand','wrist'],['ftoe','front_paw'],['thigh','thigh'],['shin','shin'],['foot','hock'],['htoe','hind_paw']]
function rig(kind){
  const list=[],add=(own,name,from,at=own)=>list.push({own,name,from,at})
  if(kind==='cat'){
    // The cat's joints are the game's. Its left is the side of -x, which is the animal's right.
    add('body','spine',null,'ribs');add('chest','chest','body');add('neck','neck','chest','neck1');add('head','head','neck');add('right','ear_L','head',null);add('left','ear_R','head',null)
    add('tailRoot','tail_1','body',null);add('tail','tail_2','tailRoot',null);add('tip','tail_3','tail',null)
    for(const [s,S] of [['L','R'],['R','L']]){
      let up='chest';for(const [i,p] of ['Blade','High','Low','Ankle',''].entries()){add(s+'F'+p,limbs[i][1]+'_'+S,up,limbs[i][0]+S);up=s+'F'+p}
      up='body';for(const [i,p] of ['Blade','High','Low','Ankle',''].entries()){add(s+'H'+p,(i?limbs[4+i][1]:'hip')+'_'+S,up,(i?limbs[4+i][0]:'thigh')+S);up=s+'H'+p}
      add('claw'+s,'claws_'+S,s+'F','ftoe'+S)
    }
  }else{
    let up=null;for(const n of ['pelvis','lumbar','back','ribs','chest','neck1','neck2','head']){add(n,n.replace(/(\d)/,'_$1'),up);up=n}
    if(kind==='dog'){up='pelvis';for(const n of ['tail1','tail2','tail3','tail4','tail5']){add(n,n.replace(/(\d)/,'_$1'),up);up=n}}else add('tail','tail','pelvis')
    for(const S of ['L','R']){
      up='chest';limbs.forEach(([n,name],i)=>{if(i===5)up='pelvis';add(n+S,name+'_'+S,up);up=n+S})
      up='head';for(const n of ['ear1','ear2']){add(n+S,n.replace(/(\d)/,'_$1')+'_'+S,up);up=n+S}
      add('lip'+S,'lip_'+S,'head','head')
    }
  }
  add('jaw','jaw','head',null);add('chin','chin','jaw',null);add('tongue','tongue','jaw',null);add('fang','fangs','head',null);add('pads','whisker_pads','head',null)
  return list
}
// Where a joint without a bone turns: the middle of the skin it shares with the one above.
function seam(cat,j,above){
  const s=[0,0,0];let all=0,own=[0,0,0],alone=0
  for(let i=0;i<cat.points;i++){let a=0,b=0;for(let k=0;k<4;k++){const w=cat.pw[4*i+k];if(cat.pj[4*i+k]===j)a+=w;if(cat.pj[4*i+k]===above)b+=w}if(a>0){alone+=a;all+=a*b;for(let h=0;h<3;h++){own[h]+=a*cat.pos[3*i+h];s[h]+=a*b*cat.pos[3*i+h]}}}
  return all>.05?s.map(v=>v/all):alone?own.map(v=>v/alone):null
}
function skeleton(page){
  const {animal:cat,poses,kind}=page,id=n=>poses.names.indexOf(n),worn=new Set();for(let i=0;i<4*cat.points;i++)if(cat.pw[i]>0)worn.add(cat.pj[i])
  let list=rig(kind).filter(b=>id(b.own)>=0);const known=new Set(list.map(b=>b.own)),needs=n=>worn.has(id(n))||list.some(b=>b.from===n&&needs(b.own))
  list=list.filter(b=>needs(b.own));for(const n of poses.names)if(worn.has(id(n))&&!known.has(n))list.push({own:n,name:n,from:'head',at:null})
  const place=new Map();for(const [i,b] of list.entries()){
    b.name=b.name.replace(/_[LR]$/,s=>s==='_L'?'_R':'_L');b.id=id(b.own);b.up=b.from===null?-1:list.findIndex(q=>q.own===b.from);b.pivot=(b.at&&cat.bones[b.at]?.[0])??seam(cat,b.id,b.up<0?-1:list[b.up].id)??list[b.up].pivot;place.set(b.id,i)
  }
  return {list,place}
}

// ---- turns and moves. A joint of the page is x, y and z axes and a place.
const inverse=m=>{ // of a 3 by 3 kept as three columns
  const a=m.slice(0,3),b=m.slice(3,6),c=m.slice(6,9),bc=cross(b,c),ca=cross(c,a),ab=cross(a,b),d=dot(a,bc)||1e-9;return [bc[0]/d,ca[0]/d,ab[0]/d,bc[1]/d,ca[1]/d,ab[1]/d,bc[2]/d,ca[2]/d,ab[2]/d]
}
const by=(m,v)=>[0,1,2].map(h=>m[h]*v[0]+m[3+h]*v[1]+m[6+h]*v[2])
function quaternion(X,Y,Z){
  const t=X[0]+Y[1]+Z[2];let q
  if(t>0){const s=2*Math.sqrt(t+1);q=[(Y[2]-Z[1])/s,(Z[0]-X[2])/s,(X[1]-Y[0])/s,s/4]}
  else if(X[0]>Y[1]&&X[0]>Z[2]){const s=2*Math.sqrt(1+X[0]-Y[1]-Z[2]);q=[s/4,(Y[0]+X[1])/s,(Z[0]+X[2])/s,(Y[2]-Z[1])/s]}
  else if(Y[1]>Z[2]){const s=2*Math.sqrt(1+Y[1]-X[0]-Z[2]);q=[(Y[0]+X[1])/s,s/4,(Z[1]+Y[2])/s,(Z[0]-X[2])/s]}
  else{const s=2*Math.sqrt(1+Z[2]-X[0]-Y[1]);q=[(Z[0]+X[2])/s,(Z[1]+Y[2])/s,s/4,(X[1]-Y[0])/s]}
  const l=Math.hypot(...q);return q.map(v=>v/l)
}
// A joint of the page may also stretch, more one way than another. A bone that
// did would stretch every bone below it, so the bones here only turn and move,
// and the stretch is kept apart: P, the six numbers of a symmetric matrix.
const flip=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]],times=(a,b)=>[0,3,6].flatMap(c=>by(a,b.slice(c,c+3)))
function turnOf(m){ // the turn nearest to a matrix, or null where nothing is left of it
  const big=Math.hypot(...m);if(big<.02)return null;let R=m.map(v=>v*1.732/big);for(let i=0;i<24;i++){const V=flip(inverse(R)),n=R.map((v,h)=>(v+V[h])/2),d=Math.max(...n.map((v,h)=>Math.abs(v-R[h])));R=n;if(d<1e-7)break}return R
}
function locals({list},out,k){
  const G=[];return list.map(b=>{
    const o=12*b.id,m=Array.from(out.subarray(o,o+9)),u=b.up<0?null:G[b.up],R=turnOf(m)??u?.R??[1,0,0,0,1,0,0,0,1],p=by(m,b.pivot).map((v,h)=>(v+out[o+9+h])*k),T=u&&flip(u.R),q=u?times(T,R):R,S=times(flip(R),m);G.push({R,p})
    return {t:u?by(T,sub(p,u.p)):p,q:quaternion(q.slice(0,3),q.slice(3,6),q.slice(6,9)),P:[S[0],S[4],S[8],(S[1]+S[3])/2,(S[2]+S[6])/2,(S[5]+S[7])/2]}
  })
}
// A stretch as three sizes along three square directions, kept close to the directions before.
function stretch([a,b,c,d,e,f],was){
  const M=[[a,d,e],[d,b,f],[e,f,c]],V=[[1,0,0],[0,1,0],[0,0,1]]
  for(let s=0;s<12;s++)for(const [i,j] of [[0,1],[0,2],[1,2]]){if(Math.abs(M[i][j])<1e-9)continue;const h=(M[j][j]-M[i][i])/(2*M[i][j]),t=(h<0?-1:1)/(Math.abs(h)+Math.sqrt(h*h+1)),c=1/Math.sqrt(t*t+1),s=t*c;for(let k=0;k<3;k++){const x=M[k][i],y=M[k][j];M[k][i]=c*x-s*y;M[k][j]=s*x+c*y}for(let k=0;k<3;k++){const x=M[i][k],y=M[j][k];M[i][k]=c*x-s*y;M[j][k]=s*x+c*y}for(let k=0;k<3;k++){const x=V[k][i],y=V[k][j];V[k][i]=c*x-s*y;V[k][j]=s*x+c*y}}
  const X=[0,1,2].map(i=>V.map(r=>r[i])),near=was?.axes??[[1,0,0],[0,1,0],[0,0,1]];let best=-1,pick
  for(const o of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){const g=o.reduce((t,i,k)=>t+Math.abs(dot(X[i],near[k])),0);if(g>best){best=g;pick=o}}
  const axes=pick.map((i,k)=>dot(X[i],near[k])<0?X[i].map(v=>-v):X[i]);if(dot(cross(axes[0],axes[1]),axes[2])<0)axes[2]=axes[2].map(v=>-v)
  return {axes,q:quaternion(...axes),s:pick.map(i=>Math.max(M[i][i],.001))}
}
const mix=(a,b,w)=>a.map((v,i)=>lerp(v,b[i],w)),turnTo=(a,b,w)=>unit4(mix(a,dot4(a,b)<0?b.map(v=>-v):b,w)),dot4=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],unit4=q=>{const l=Math.hypot(...q);return q.map(v=>v/l)}

// ---- the moves. Each is filmed from the page's own poses, and its end is
// brought back to its start, so that it goes round without a jump.
function film(page,look,skel,k,still){
  const {animal:cat,poses}=page,moment=(clip,t)=>{
    poses.pose(clip,t,cat.bones,{now:t,mood:look.mood,alone:true});poses.feel(look.mood,cat.earRoots,cat.bones)
    const v=page.scene(clip,look,false,still.light);return {joints:locals(skel,poses.out,k),shapes:[...(v.shapes??[0,0,0]),v.tuck??0,poses.shut??0]}
  }
  const beat=(clip,from)=>{ // the first time after which his feet are where they were
    const feet=skel.list.filter(b=>/paw|hock|wrist/.test(b.name)).map(b=>12*b.id),see=t=>{poses.pose(clip,t,cat.bones,{now:0,mood:look.mood,alone:true});return feet.flatMap(o=>Array.from(poses.out.subarray(o,o+12)))},a=see(from),far=[0]
    for(let i=1;i<720;i++)far.push(see(from+i/240).reduce((t,v,n)=>t+(v-a[n])**2,0));const least=.02*Math.max(...far);let at=0
    for(let i=24;i<719;i++)if(far[i]<=far[i-1]&&far[i]<=far[i+1]){if(far[i]<least){at=i;break}if(!at||far[i]<far[at])at=i}return at/240
  }
  const between=(f,g,w)=>({joints:f.joints.map((a,j)=>{const b=g.joints[j];return {t:mix(a.t,b.t,w),q:turnTo(a.q,b.q,w),P:mix(a.P,b.P,w)}}),shapes:mix(f.shapes,g.shapes,w)})
  return Object.entries(page.moves).map(([name,clip])=>{
    const span=poses.span(clip),from=span.from??0,seconds=span.seconds??beat(clip,from),n=2*Math.max(2,Math.round(seconds*30)),soft=span.even?0:Math.min(.4,seconds*.25,from);let times=[],frames=[]
    for(let i=0;i<=n;i++){const t=seconds*i/n,f=moment(clip,from+t),w=soft?ss(seconds-soft,seconds,t):0;times.push(t);frames.push(w>0?between(f,moment(clip,from+t-seconds),w):f)}
    if(span.even)frames[n]=frames[0]
    // Standing or sitting about, he blinks once.
    if(clip===page.still)times.forEach((t,i)=>{const u=(t-seconds*.45)/.24;if(u>0&&u<1)frames[i].shapes[4]=Math.max(frames[i].shapes[4],Math.min(1,1.6*Math.sin(Math.PI*u)))})
    // Sixty pictures a second, or thirty where the ones between can be told from their neighbours.
    const calm=frames.every((f,i)=>i%2===0||between(frames[i-1],frames[i+1],.5).joints.every((g,j)=>Math.hypot(...sub(g.t,f.joints[j].t))<.0004&&Math.abs(dot4(g.q,f.joints[j].q))>.99998));if(calm){times=times.filter((_,i)=>i%2===0);frames=frames.filter((_,i)=>i%2===0)}
    for(let i=1;i<frames.length;i++)frames[i].joints.forEach((f,j)=>{if(dot4(f.q,frames[i-1].joints[j].q)<0)f.q=f.q.map(v=>-v)})
    return {name,times,frames,speed:poses.clips[clip]?.speed??0}
  })
}
// The stretches, for the joints that ever have one. Where it runs along the
// joint's own axes one more joint holds it. Where it runs askew it takes two:
// the first turns and stretches, the second turns back.
function stretches(skel,clips){
  return skel.list.flatMap((b,j)=>{
    const all=clips.flatMap(c=>c.frames.map(f=>f.joints[j].P)),plain=all.every(P=>P.every((v,i)=>Math.abs(v-(i<3?1:0))<.004));if(plain)return []
    const square=all.every(P=>Math.max(...P.slice(3).map(Math.abs))<.004),rows=clips.map(c=>{let was;return c.frames.map(({joints})=>was=square?{q:[0,0,0,1],s:joints[j].P.slice(0,3).map(v=>Math.max(v,.001))}:stretch(joints[j].P,was))})
    return [{bone:j,square,name:b.name,rows}]
  })
}

// ---- the parts. Each is points in the resting body, in the page's units, with
// the joints that carry them and how the drawn shapes move them.
const shapeNames=['Sit right','Sit left','Stand up','Seated fur','Blink']
const wickLeg=e=>q=>[q[0],q[1]+Math.min(q[1],e[1])*(107.36/e[1]-1),q[2]-(e[2]-73.68)]   // a place on Wick's own legs, as in draw.js
function sleeve(q){ // seated, the fur over the elbow closes round the foreleg
  const x=q[0]-33*Math.sign(q[0]),z=q[2]-71-Math.max(0,q[1]-108),f=.46*ss(74,104,q[1])*ss(168,120,q[1])*ss(64,30,Math.hypot(x,z))*ss(3,15,Math.abs(q[0]));return [-x*f,0,-z*f]
}
const brownLeg=(q,on)=>{const s=on*ss(4,24,Math.abs(q[0])-26*ss(118,196,q[1]))*ss(166,120,q[1])*ss(8,50,q[2])*ss(40,72,q[1]);return [lerp(1,.40,s),lerp(1,.33,s),lerp(1,.29,s)]}
const triangles=q=>{const o=[];for(let i=0;i<q.length;i+=4){o.push(q[i],q[i+1],q[i+2]);if(q[i+3]!==q[i]&&q[i+3]!==q[i+2])o.push(q[i],q[i+2],q[i+3])}return o}
const outward=(p,m,f)=>{for(let i=0;i<f.length;i+=3){const [a,b,c]=[f[i],f[i+1],f[i+2]].map(v=>[p[3*v],p[3*v+1],p[3*v+2]]),n=cross(sub(b,a),sub(c,a));let s=0;for(let k=0;k<3;k++)for(let h=0;h<3;h++)s+=n[h]*m[3*f[i+k]+h];if(s<0)[f[i+1],f[i+2]]=[f[i+2],f[i+1]]}return f}
// What colour the fur is over each point of the skin, so that the skin between the hairs does not show.
function under(cat){
  const S=cat.stations,T=cat.traits,cell=9,key=(x,y,z)=>(x+500)*1e6+(y+500)*1e3+z+500,grid=new Map(),sum=new Float32Array(4*cat.points),at=(a,i)=>[0,1,2].map(h=>Math.floor(a[i+h]/cell))
  for(let i=0;i<cat.points;i++){const k=key(...at(cat.pos,3*i));if(grid.has(k))grid.get(k).push(i);else grid.set(k,[i])}
  for(let i=40;i<Math.min(cat.count,60000);i++){
    const c=at(S,9*i);let best=60,to=-1;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const j of grid.get(key(c[0]+x,c[1]+y,c[2]+z))??[]){const d=(cat.pos[3*j]-S[9*i])**2+(cat.pos[3*j+1]-S[9*i+1])**2+(cat.pos[3*j+2]-S[9*i+2])**2;if(d<best){best=d;to=j}}
    if(to>=0){const h=24*i;for(let c=0;c<3;c++)sum[4*to+c]+=(T[h+8+c]/255)**2*.4+(T[h+12+c]/255)**2*.6;sum[4*to+3]++}
  }
  // Points between hairs ask their neighbours.
  for(let r=0;r<4;r++){const was=sum.slice(),q=cat.quad;for(let f=0;f<q.length;f+=4)for(let k=0;k<4;k++){const a=q[f+k],b=q[f+(k+1)%4];for(const [x,y] of [[a,b],[b,a]])if(!was[4*x+3]&&was[4*y+3])for(let c=0;c<4;c++)sum[4*x+c]+=was[4*y+c]}}
  for(let i=0;i<sum.length;i+=4)if(sum[i+3]){for(let c=0;c<3;c++)sum[i+c]/=sum[i+3];sum[i+3]=1}
  // and a few hairs are no fair sample, so each takes something from those beside it.
  for(let r=0;r<3;r++){const was=sum.slice(),q=cat.quad,near=new Float32Array(sum);for(let f=0;f<q.length;f+=4)for(let k=0;k<4;k++){const a=q[f+k],b=q[f+(k+1)%4];if(was[4*a+3]&&was[4*b+3])for(let c=0;c<4;c++){near[4*a+c]+=.5*was[4*b+c];near[4*b+c]+=.5*was[4*a+c]}}for(let i=0;i<sum.length;i+=4)if(was[i+3]){for(let c=0;c<3;c++)sum[i+c]=near[i+c]/near[i+3]}}
  return sum
}
function body(page,look,view,moves){
  const {animal:cat,kind}=page,n=cat.points,own=cat.shapes,wet=cat.wet??cat.leather,onWick=kind==='cat'?wickLeg(cat.bones.foreL[0]):null,brown=view.brown??0,col=new Float32Array(3*n),lit=cat.under??1.35,morphs=[],fur=under(cat),legs=new Map()
  for(let i=0;i<n;i++){
    const q=[cat.pos[3*i],cat.pos[3*i+1],cat.pos[3*i+2]],bare=wet[i]>128,pale=bare?0:clamp((cat.col[3*i+1]**2-.02)/.30),x=cat.shade[i]*(1+(lit-1)*pale),ao=Math.min(1,x*(.79+.21*x)),leg=onWick&&!bare&&brown?brownLeg(onWick(q),brown):null,own=cat.skinTint??cat.col,pink=own[3*i]>1.24*own[3*i+1]&&own[3*i+2]>.84*own[3*i+1],m=bare||pink?0:fur[4*i+3]
    if(leg&&leg[0]<.94)legs.set(i,leg);for(let h=0;h<3;h++)col[3*i+h]=clamp((m?fur[4*i+h]*.85:own[3*i+h]**2)*ao*(leg&&!moves&&view.tuck?leg[h]**2:1))
  }
  if(own){
    const part=f=>{const p=new Float32Array(3*n),m=new Float32Array(3*n);for(let i=0;i<n;i++)for(let h=0;h<3;h++){const [a,b]=f(i,3*i+h);p[3*i+h]=a;m[3*i+h]=b}return {p,m}},half=i=>ss(-14,14,cat.pos[3*i])
    morphs[0]=part((i,j)=>{const w=half(i);return [own.fold[j]*w,(own.foldNrm[j]-cat.nrm[j])*w]});morphs[1]=part((i,j)=>{const w=1-half(i);return [own.fold[j]*w,(own.foldNrm[j]-cat.nrm[j])*w]});morphs[2]=part((i,j)=>[own.rise[j],own.riseNrm[j]-cat.nrm[j]])
  }else if(onWick){const p=new Float32Array(3*n);for(let i=0;i<n;i++)p.set(sleeve(onWick([cat.pos[3*i],cat.pos[3*i+1],cat.pos[3*i+2]])),3*i);morphs[3]={p}}
  const all=triangles(cat.quad),dry=[],damp=[];for(let i=0;i<all.length;i+=3)(wet[all[i]]>128&&wet[all[i+1]]>128&&wet[all[i+2]]>128?damp:dry).push(all[i],all[i+1],all[i+2])
  let {pos,nrm,pj:joint,pw:weight}=cat
  if(moves&&legs.size){ // a dark skin for the forelegs lies just inside the pale one, and comes out when he sits
    const near=[];for(let i=0;i<dry.length;i+=3)if([0,1,2].some(k=>legs.has(dry[i+k])))near.push(dry[i],dry[i+1],dry[i+2])
    const use=[...new Set(near)],to=new Map(use.map((v,i)=>[v,n+i])),more=(a,s,f)=>{const o=new a.constructor(a.length+s*use.length);o.set(a);use.forEach((v,i)=>{for(let h=0;h<s;h++)o[a.length+s*i+h]=f?f(v,h):a[s*v+h]});return o}
    const tone=more(col,3,(v,h)=>col[3*v+h]*(legs.get(v)?.[h]??1)**2);morphs[3]={p:more(morphs[3].p,3,(v,h)=>morphs[3].p[3*v+h]+(1.8+.6*clamp((.97-(legs.get(v)?.[0]??1))*6))*nrm[3*v+h])};pos=more(pos,3,(v,h)=>cat.pos[3*v+h]-1.8*cat.nrm[3*v+h]);nrm=more(nrm,3);joint=more(joint,4);weight=more(weight,4);dry.push(...near.map(v=>to.get(v)));return {name:'Body',pos,nrm,col:tone,joint,weight,morphs,faces:[['Skin',dry],['Nose and mouth',damp]]}
  }
  return {name:'Body',pos,nrm,col,joint,weight,morphs,faces:[['Skin',dry],['Nose and mouth',damp]].filter(f=>f[1].length)}
}
function eyes(page,look,shut){
  const {animal:cat,poses}=page,P=[],N=[],C=[],F=[],shift=[],bend=[];let b=0
  for(const e of cat.eyes){
    e.close(0,look.eyes);const p=[...e.pos],m=[...e.nrm];e.close(1,look.eyes);shift.push(...e.pos.map((v,i)=>v-p[i]));bend.push(...e.nrm.map((v,i)=>v-m[i]));e.close(shut,look.eyes)
    P.push(...p);N.push(...m);e.col.forEach((v,i)=>C.push(clamp(v*v*Math.min(1.25,e.shade[i/3|0]))));F.push(...triangles(e.quad).map(v=>v+b));b+=p.length/3
  }
  const joint=new Uint8Array(4*b),weight=new Float32Array(4*b);for(let i=0;i<b;i++){joint[4*i]=poses.head;weight[4*i]=1}
  return {name:'Eyes',pos:Float32Array.from(P),nrm:Float32Array.from(N),col:Float32Array.from(C),joint,weight,morphs:[,,,,{p:Float32Array.from(shift),m:Float32Array.from(bend)}],faces:[['Eyes',F]]}
}
// One hair is a flat ribbon of three triangles, lying on the coat. Fewer hairs
// are drawn wider, by the page's own rule, so that a thin coat still covers him.
// The page darkens a seated cat's forelegs. A file cannot repaint a hair, so
// each of those hairs is there twice: a pale one that shrinks away as he sits
// down, and a dark one that grows in its place.
function fur(page,look,view,count,moves){
  const {animal:cat,kind}=page,n=Math.min(count,cat.count),own=cat.shapes,S=cat.stations,T=cat.traits,spread=look.fur.thick*(n/cat.count)**-.8,onWick=kind==='cat'?wickLeg(cat.bones.foreL[0]):null,brown=view.brown??0,fade=page.look?.fade??.45
  const legOf=i=>onWick&&brown&&(moves||view.tuck)?brownLeg(onWick([S[9*i],S[9*i+1],S[9*i+2]]),brown):null,list=[];for(let i=0;i<n;i++){const leg=legOf(i),dark=leg&&leg[0]<.94;if(moves&&dark)list.push([i,null,-1],[i,leg,1]);else list.push([i,moves?null:leg,0])}
  const N=list.length,pos=new Float32Array(15*N),nrm=new Float32Array(15*N),col=new Float32Array(15*N),joint=new Uint8Array(20*N),weight=new Float32Array(20*N),face=new Uint32Array(9*N),used=own?[0,1,2]:onWick?[3]:[],morphs=[];for(const k of used)morphs[k]={p:new Float32Array(15*N)}
  const {root,tip}=view.fur??look.fur,{seal=.02,fur:light=.32,dark=.95,bounce=.45,vary=.12}=view.look??{},rows=[0,0,1,1,2],edge=[-1,1,-1,1,0],wide=[1,1,.80,.80,0],tint=[0,.5,1]
  list.forEach(([i,leg,twin],x)=>{
    const o=9*i,h=24*i,A=[S[o],S[o+1],S[o+2]],M=[S[o+3],S[o+4],S[o+5]],Z=[S[o+6],S[o+7],S[o+8]],e=Math.min(1,1.04-ends(T[h+15]/255*.72+.06)*(1.04-fade)),bow=u=>A.map((a,k)=>{const r=1-u,c=2*M[k]-(a+Z[k])/2;return a*r*r+2*c*r*u+Z[k]*u*u}),at=[A,bow(.5*e),bow(e)],along=unit(sub(at[2],A)),out=unit([T[h+16]/127.5-1,T[h+17]/127.5-1,T[h+18]/127.5-1])
    let side=unit(cross(along,out));const chance=T[h+15]/255,roll=(chance*7.31%1-.5)*1.1,up=cross(side,along);side=side.map((v,k)=>v*Math.cos(roll)+up[k]*Math.sin(roll));const long=Math.hypot(...sub(at[2],A)),w=i<40?T[h+11]/255*look.fur.thick*.75:Math.min(T[h+11]/255*spread*.75,.085*long)   // the first hairs are the whiskers
    const open=[T[h+19],T[h+20],T[h+21]].map(v=>v/255)
    let step=null;if(own){const cut=T[h+22]/255*3.984375,f=own.hairFold,r=own.hairRise,q=(a,k,l)=>[0,1,2].map(c=>a[12*i+4*k+c]/32767*l),bent=(a,l)=>{const a0=q(a,0,l);return [a0,...[1,2].map(k=>q(a,k,l).map((v,c)=>a0[c]+(v-a0[c])*cut))]},fold=bent(f,own.limit),rise=bent(r,own.riseLimit||0),g=ss(-14,14,A[0]);step=[fold.map(v=>v.map(x=>x*g)),fold.map(v=>v.map(x=>x*(1-g))),rise]}
    else if(onWick){const Q=onWick(A),e=Math.abs(Q[0])-26*ss(118,196,Q[1]),less=-ss(6,24,e)*ss(222,148,Q[1])*ss(6,46,Q[2])*(.20+.40*(chance*7.3%1)),move=sleeve(Q);step=[at.map(p=>move.map((v,c)=>v+(p[c]-A[c])*less))]}
    // the page's own shade of a hair, from root to tip, without its lamps
    const paint=[0,1,2].map(k=>{
      const u=tint[k]*e,g=ss(.1,.9,u),pigment=[0,1,2].map(c=>(lerp(T[h+8+c],T[h+12+c],g)/255*(leg?leg[c]:1))**2),pale=dot(pigment,[.3,.5,.2]),lift=lerp(dark,tip,ss(seal,light,pale)),shade=lerp(Math.min(root,lift),lift,ss(0,.85,u))*(1+(chance-.5)*2*vary)
      const clear=clamp((u<.5?lerp(open[0],open[1],ss(0,.5,u)):lerp(open[1],open[2],ss(.5,1,u)))*1.6,.03,1)**lerp(1,1-bounce,ss(.02,.45,pale));return pigment.map(v=>clamp(v*shade*(.79+.21*shade)*lerp(.22,1,clear)))
    })
    for(let v=0;v<5;v++){
      const k=rows[v],q=15*x+3*v
      for(let c=0;c<3;c++){
        const p=at[k][c]+side[c]*edge[v]*w*wide[v],to=step?.[0][k][c]??0,tiny=A[c]+(p-A[c])*.04;pos[q+c]=twin>0?tiny:p;nrm[q+c]=out[c];col[q+c]=paint[k][c]
        used.forEach((m,s)=>{morphs[m].p[q+c]=twin<0?tiny-p+step[0][0][c]:twin>0?p-tiny+to:step[s][k][c]})
      }
      let sum=0;for(let c=0;c<4;c++)sum+=T[h+4+c];for(let c=0;c<4;c++){joint[20*x+4*v+c]=T[h+c];weight[20*x+4*v+c]=T[h+4+c]/(sum||1)}
    }
    face.set([0,1,3,0,3,2,2,3,4].map(v=>5*x+v),9*x)
  })
  return {name:'Fur',pos,nrm,col,joint,weight,morphs,faces:[['Fur',face]]}
}
// Where along itself the page's shader ends a hair: each at its own place, by chance.
const ends=c=>{let a=0,b=1;for(let i=0;i<14;i++){const m=(a+b)/2;if(m*m*(3-2*m)<c)a=m;else b=m}return a}
// The page hangs the scarf anew for every move. Here it rides the skin near it.
function scarf(page,look){
  const {animal:cat,poses}=page,C=cat.cloth,n=C.length/11;if(!page.wears(look)||!n)return null
  poses.pose(page.still,0,cat.bones,{now:0,mood:look.mood,alone:true});poses.feel(look.mood,cat.earRoots,cat.bones)
  const sink=poses.sink??0,skin=[],o=poses.out,barred=new Set(['head','left','right','jaw','chin','tongue','fang','pads'].map(k=>poses.names.indexOf(k)))
  for(let i=0;i<cat.points;i+=2){const s=[0,0,0];let bad=0;for(let k=0;k<4;k++){const w=cat.pw[4*i+k];if(!w)continue;const j=cat.pj[4*i+k];if(barred.has(j)||/F|H/.test(poses.names[j]))bad+=w;poses.turn(j,[cat.pos[3*i],cat.pos[3*i+1],cat.pos[3*i+2]]).forEach((v,h)=>{s[h]+=w*v})}if(bad<.5)skin.push([...s,i])}
  const pos=new Float32Array(3*n),nrm=new Float32Array(3*n),col=new Float32Array(3*n),joint=new Uint8Array(4*n),weight=new Float32Array(4*n),seen=new Map()
  for(let i=0;i<n;i++){
    const p=[0,1,2].map(h=>poses.cloth[3*i+h]+cat.clothMove[3*i+h]+(h===1?sink:0)),key=p.map(v=>Math.round(v/3)).join();let list=seen.get(key)
    if(!list){const sum=new Map();for(const q of skin){const d=(q[0]-p[0])**2+(q[1]-p[1])**2+(q[2]-p[2])**2,w=Math.exp(-d/900)+1e-9/(1+d);if(w<1e-12)continue;for(let k=0;k<4;k++){const u=cat.pw[4*q[3]+k];if(u>0&&!barred.has(cat.pj[4*q[3]+k]))sum.set(cat.pj[4*q[3]+k],(sum.get(cat.pj[4*q[3]+k])??0)+u*w)}}
      list=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,4);const all=list.reduce((t,q)=>t+q[1],0);list=list.map(([j,w])=>[j,w/all]);seen.set(key,list)}
    const m=new Array(9).fill(0),t=[0,0,0];for(const [j,w] of list){for(let k=0;k<9;k++)m[k]+=w*o[12*j+k];for(let h=0;h<3;h++)t[h]+=w*o[12*j+9+h]}
    const v=inverse(m);pos.set(by(v,sub(p,t)),3*i);nrm.set(unit([C[11*i+3],C[11*i+4],C[11*i+5]]),3*i);list.forEach(([j,w],k)=>{joint[4*i+k]=j;weight[4*i+k]=w});const s=Math.min(1,C[11*i+9]);for(let h=0;h<3;h++)col[3*i+h]=clamp(C[11*i+6+h]**2*s*(.79+.21*s))
  }
  return {name:'Scarf',pos,nrm,col,joint,weight,morphs:[],faces:[['Scarf',triangles(Array.from({length:n},(_,i)=>i))]]}
}
// One moment of him, with nothing left to move.
function freeze(part,out,shapes){
  const n=part.pos.length/3,P=new Float32Array(3*n),N=new Float32Array(3*n)
  for(let i=0;i<n;i++){
    const p=[0,1,2].map(h=>part.pos[3*i+h]),m=[0,1,2].map(h=>part.nrm[3*i+h]);part.morphs.forEach((s,k)=>{if(shapes[k])for(let h=0;h<3;h++){p[h]+=s.p[3*i+h]*shapes[k];if(s.m)m[h]+=s.m[3*i+h]*shapes[k]}})
    const q=[0,0,0],r=[0,0,0];for(let k=0;k<4;k++){const w=part.weight[4*i+k];if(!w)continue;const o=12*part.joint[4*i+k];for(let h=0;h<3;h++){q[h]+=w*(out[o+h]*p[0]+out[o+3+h]*p[1]+out[o+6+h]*p[2]+out[o+9+h]);r[h]+=w*(out[o+h]*m[0]+out[o+3+h]*m[1]+out[o+6+h]*m[2])}}
    P.set(q,3*i);N.set(unit(r),3*i)
  }
  return {...part,pos:P,nrm:N,morphs:[]}
}

// ---- the file
const looks={Skin:[1,false,.2],'Nose and mouth':[.5,false],Eyes:[.12,false],Fur:[1,true,.2],Scarf:[.9,true,.4]}   // how rough, seen from both sides, how much it shines
function write({name,parts,skel,clips,k,first,size=1}){
  const bins=[],views=[],accessors=[],kinds={f4:[5126,Float32Array],u4:[5125,Uint32Array],u2:[5123,Uint16Array],u1:[5121,Uint8Array]};let off=0
  const put=(data,type,size,{norm=false,range=false,target}={})=>{
    const pad=-off&3;if(pad){bins.push(new Uint8Array(pad));off+=pad}bins.push(new Uint8Array(data.buffer,data.byteOffset,data.byteLength));views.push({buffer:0,byteOffset:off,byteLength:data.byteLength,...target&&{target}});off+=data.byteLength
    const count=data.length/size,a={bufferView:views.length-1,componentType:kinds[type][0],count,type:{1:'SCALAR',3:'VEC3',4:'VEC4',16:'MAT4'}[size],...norm&&{normalized:true}}
    if(range){a.min=Array(size).fill(1e9);a.max=Array(size).fill(-1e9);for(let i=0;i<count;i++)for(let h=0;h<size;h++){const v=data[size*i+h];if(v<a.min[h])a.min[h]=v;if(v>a.max[h])a.max[h]=v}}
    accessors.push(a);return accessors.length-1
  }
  const give=skel?stretches(skel,clips):[],scaled=a=>Float32Array.from(a,(v,i)=>i%3?v*k:-v*k),across=a=>Float32Array.from(a,(v,i)=>i%3?v:-v),place=t=>[-t[0],t[1],t[2]],turn=q=>[q[0],-q[1],-q[2],q[3]],materials=[],meshes=[],nodes=[],roots=[]
  if(skel){
    const start=first.joints,c=clips.findIndex(c=>c.frames[0]===first);skel.list.forEach((b,i)=>nodes.push({name:b.name,translation:place(start[i].t),rotation:turn(start[i].q)}));skel.list.forEach((b,i)=>{if(b.up<0)roots.push(i);else (nodes[b.up].children??=[]).push(i)})
    for(const s of give){const {q,s:size}=s.rows[c][0],child=(up,n)=>{(nodes[up].children??=[]).push(nodes.length);nodes.push(n);return nodes.length-1};s.node=child(s.bone,{name:s.name+'_stretch',rotation:turn(q),scale:size});s.holds=s.square?s.node:child(s.node,{name:s.name+'_skin',rotation:turn([-q[0],-q[1],-q[2],q[3]])})}
  }
  const skins=skel?[{name:'Skeleton',joints:nodes.map((_,i)=>i),skeleton:roots[0],inverseBindMatrices:put(Float32Array.from(nodes.flatMap((_,i)=>{const b=skel.list[i]??skel.list[give.find(s=>s.node===i||s.holds===i).bone];return [1,0,0,0,0,1,0,0,0,0,1,0,b.pivot[0]*k,-b.pivot[1]*k,-b.pivot[2]*k,1]})),'f4',16)}]:undefined,shaped=[],carrier=new Map(give.map(s=>[s.bone,s.holds])),holder=id=>{const i=skel.place.get(id)??0;return carrier.get(i)??i}
  for(const p of parts){
    const n=p.pos.length/3,colour=new Uint16Array(4*n);for(let i=0;i<n;i++){for(let h=0;h<3;h++)colour[4*i+h]=Math.round(65535*p.col[3*i+h]);colour[4*i+3]=65535}
    const N=new Float32Array(3*n);for(let i=0;i<n;i++)N.set(unit([p.nrm[3*i],p.nrm[3*i+1],p.nrm[3*i+2]]),3*i)
    const attributes={POSITION:put(scaled(p.pos),'f4',3,{range:true,target:34962}),NORMAL:put(across(N),'f4',3,{target:34962}),COLOR_0:put(colour,'u2',4,{norm:true,target:34962})}
    if(skel){
      const J=new Uint8Array(4*n),W=new Uint8Array(4*n);for(let i=0;i<n;i++){let left=255,top=0,sum=0;for(let c=0;c<4;c++)sum+=p.weight[4*i+c];for(let c=0;c<4;c++){const w=Math.round(255*p.weight[4*i+c]/(sum||1));if(w){J[4*i+c]=holder(p.joint[4*i+c]);W[4*i+c]=w;left-=w}if(W[4*i+c]>W[4*i+top])top=c}W[4*i+top]+=left}
      attributes.JOINTS_0=put(J,'u1',4,{target:34962});attributes.WEIGHTS_0=put(W,'u1',4,{norm:true,target:34962})
    }
    const live=skel?p.morphs.map((s,i)=>s&&clips.some(c=>c.frames.some(f=>f.shapes[i]>.002))?i:-1).filter(i=>i>=0):[],targets=live.map(i=>({POSITION:put(scaled(p.morphs[i].p),'f4',3,{range:true,target:34962}),...p.morphs[i].m&&{NORMAL:put(across(p.morphs[i].m),'f4',3,{target:34962})}}))
    const primitives=p.faces.map(([m,f])=>{outward(p.pos,p.nrm,f);let i=materials.findIndex(q=>q.name===m);if(i<0){i=materials.length;materials.push({name:m,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:looks[m][0]},...looks[m][1]&&{doubleSided:true},...looks[m][2]&&{extensions:{KHR_materials_specular:{specularFactor:looks[m][2]}}}})}return {attributes,indices:put(Uint32Array.from(f,(_,i)=>f[i%3?i-i%3+3-i%3:i]),'u4',1,{target:34963}),material:i,...targets.length&&{targets}}})
    meshes.push({name:p.name,primitives,...live.length&&{weights:live.map(i=>first.shapes[i]),extras:{targetNames:live.map(i=>shapeNames[i])}}});roots.push(nodes.length);if(live.length)shaped.push([nodes.length,live]);nodes.push({name:p.name,mesh:meshes.length-1,...skel&&{skin:0}})
  }
  const animations=clips?.map(({name,times,frames,speed},n)=>{
    const input=put(Float32Array.from(times),'f4',1,{range:true}),ends=put(Float32Array.from([times[0],times.at(-1)]),'f4',1,{range:true}),samplers=[],channels=[]
    const track=(node,path,rows,size)=>{const still=rows.every(r=>r.every((v,h)=>Math.abs(v-rows[0][h])<1e-5)),r=still?[rows[0],rows[0]]:rows;samplers.push({input:still?ends:input,output:put(Float32Array.from(r.flat()),'f4',size),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node,path}})}
    skel.list.forEach((_,j)=>{track(j,'rotation',frames.map(f=>turn(f.joints[j].q)),4);track(j,'translation',frames.map(f=>place(f.joints[j].t)),3)})
    for(const s of give){track(s.node,'scale',s.rows[n].map(r=>r.s),3);if(!s.square){track(s.node,'rotation',s.rows[n].map(r=>turn(r.q)),4);track(s.holds,'rotation',s.rows[n].map(({q})=>turn([-q[0],-q[1],-q[2],q[3]])),4)}}
    for(const [node,live] of shaped)track(node,'weights',frames.map(f=>live.map(i=>f.shapes[i])),1)
    return {name,samplers,channels,...speed&&{extras:{metresPerSecond:+(speed*size).toFixed(3)}}}
  })
  const json={extensionsUsed:['KHR_materials_specular'],asset:{version:'2.0',generator:'Animal Studio, github.com/eaziym/animal-studio',copyright:'Base body generated with Tripo (tripo3d.ai). See MODELS.md in the repository before you use this commercially.'},scene:0,scenes:[{name,nodes:[...new Set(roots)]}],nodes,meshes,materials,...skins&&{skins},...animations?.length&&{animations},accessors,bufferViews:views,buffers:[{byteLength:off+(-off&3)}]}
  if(off&3)bins.push(new Uint8Array(-off&3));const text=new TextEncoder().encode(JSON.stringify(json)),gap=-text.length&3,body=off+(-off&3),head=new DataView(new ArrayBuffer(20)),tail=new DataView(new ArrayBuffer(8))
  head.setUint32(0,0x46546C67,true);head.setUint32(4,2,true);head.setUint32(8,28+text.length+gap+body,true);head.setUint32(12,text.length+gap,true);head.setUint32(16,0x4E4F534A,true);tail.setUint32(0,body,true);tail.setUint32(4,0x004E4942,true)
  return new Blob([head.buffer,text,new Uint8Array(gap).fill(32),tail.buffer,...bins],{type:'model/gltf-binary'})
}
// About how large the file will be, before it is made.
export const weigh=(page,hairs,moves)=>{const n=Math.min(hairs,page.animal.count),shapes=moves?(page.animal.shapes?(page.kind==='rabbit'?3:2):1):0;return ({cat:2.7,rabbit:1.2,dog:4.6}[page.kind]*(moves?1:.35)+n*(page.kind==='cat'&&moves?1.08:1)*(5*(32+(moves?8:0)+12*shapes)+36)/1e6)}
// view is what the page just drew: which shapes are on, and the light.
export async function model(page,look,view,{hairs=furs.Light,moves=true,tell=()=>{}}={}){
  const {animal:cat,poses}=page,k=.001*cat.size(look),breathe=()=>new Promise(r=>setTimeout(r)),name=look.name||'Animal'
  const now=poses.out.slice(),shut=poses.shut??0,shapes=[...(view.shapes??[0,0,0]),view.tuck??0,shut]
  const cloth=page.wears(look)&&!moves?view.cloth():null,parts=[body(page,look,view,moves),eyes(page,look,shut)];await breathe()
  if(hairs){tell('Cutting the hair');await breathe();parts.push(fur(page,look,view,hairs,moves));await breathe()}
  if(!moves){
    const still=parts.map(p=>freeze(p,now,shapes));if(cloth){const s=scarf(page,look);still.push({...s,pos:cloth.at,nrm:cloth.nrm,morphs:[]})}
    return write({name,parts:still,k})
  }
  const s=scarf(page,look);if(s)parts.push(s)
  tell('Filming the moves');await breathe();const skel=skeleton(page),clips=film(page,look,skel,k,view),first=clips.find(c=>c.name===page.first).frames[0]
  tell('Writing the file');await breathe();return write({name,parts,skel,clips,k,first,size:cat.size(look)})
}
