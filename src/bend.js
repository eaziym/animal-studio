// A hanging ear. An upright ear swung down from its joint drags the crown with
// it and stands off the head like a headband. So the ear is bent instead: it
// leaves the side of the crown, turns its open side to the cheek, comes over in
// a short arc and then lies on the head, however wide the sliders make that.
//
// The answer is a table along the ear: where its middle line runs, how it is
// turned there and how far it is flattened. Skin, hair, joints and the full
// render (photo-rabbit.py) all go through the same table.
import {clamp,lerp,ss} from './cat.js'
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
const about=(n,a)=>{const s=Math.sin(a/2);return [n[0]*s,n[1]*s,n[2]*s,Math.cos(a/2)]},times=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
export const turned=(q,v)=>{const [x,y,z,w]=q,a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return [v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]}
// wide and flat: how much of the upright ear's width and depth is left, in the fold and below it.
export const LOP={long:1.12,wide:[.60,.80],flat:[.50,.56],over:166,open:86,from:-.52,to:.42,out:12,down:-1,rest:11,ahead:9}
const N=72,REACH=1.3

// How far the head reaches sideways at every height and depth, fur not counted.
export function sideOf(points,belongs){
  const W=26,H=26,g=new Float32Array(W*H),at=(y,z)=>[clamp((y-40)/5,0,H-1.001),clamp((z-20)/5,0,W-1.001)]
  for(let i=0;i<points.length/3;i++)if(belongs(i)){const [a,b]=at(points[3*i+1],points[3*i+2]),x=Math.abs(points[3*i]);for(let p=Math.floor(a);p<=Math.floor(a)+1;p++)for(let q=Math.floor(b);q<=Math.floor(b)+1;q++)g[p*W+q]=Math.max(g[p*W+q],x)}
  return (y,z)=>{const [a,b]=at(y,z),p=Math.floor(a),q=Math.floor(b),s=a-p,t=b-q;return (g[p*W+q]*(1-t)+g[p*W+q+1]*t)*(1-s)+(g[(p+1)*W+q]*(1-t)+g[(p+1)*W+q+1]*t)*s}
}

// side: 1 or -1. amount: 0 upright, 1 hanging. An ear that only tips over does so
// half way up; k says how far the root has given way as well. knee: where the second ear joint sits.
export function hangingEar({root,tip,side,amount,head,look=LOP}){
  const axis=unit(sub(tip,root)),length=Math.hypot(...sub(tip,root)),o=[side,0,0],out=unit(sub(o,axis.map(v=>v*dot(o,axis)))),roll=cross(axis,out),A=clamp(amount,0,1.1),k=ss(.22,.85,A),size=length/78,from=lerp(.20,look.from,k),to=lerp(.85,look.to,k)
  const wide=unit((w=>sub(w,axis.map(v=>v*dot(w,axis))))([.9*side,-.23,-.37])),thin=cross(axis,wide),step=REACH*length/(N-1),long=lerp(1,look.long,k)
  const full=look.over*lerp(A,Math.max(A,1),ss(.48,.80,A)),angle=s=>(full*ss(from,to,s))*Math.PI/180,twist=s=>side*look.open*Math.max(k,.3*A)*Math.PI/180*ss(lerp(.2,-.12,k),lerp(.8,.16,k),s),pressed=(q,s)=>lerp(1,lerp(q[0],q[1],ss(.18,.62,s)),k*ss(-.12,.10,s))
  const line=[],base=[root[0]+side*look.out*size*k,root[1]+look.down*size*k,root[2]];let p=base
  for(let i=0;i<N;i++){
    line.push(p);const s=(i+.5)*step/length,a=angle(s),d=axis.map((v,h)=>v*Math.cos(a)+out[h]*Math.sin(a));p=p.map((v,h)=>v+d[h]*step*long)
  }
  // Past the arc he lies on the cheek, and drifts a little forward to the tip.
  if(head&&k>.55){
    const lean=ss(.55,1,k),want=line.map((c,i)=>{const s=i*step/length;let h=0;for(const dz of [-12,-6,0,6,12])for(const dy of [-3,3])h=Math.max(h,head(c[1]+dy,c[2]+dz*size));return h+look.rest+4*ss(.8,1.1,s)*size})
    let widest=0;want.forEach((v,i)=>{widest=Math.max(widest-.10*step*long,v);want[i]=widest})   // below the cheek he falls straight, he does not curl under the jaw
    for(let r=0;r<6;r++)for(let i=1;i<N-1;i++)want[i]=(want[i-1]+2*want[i]+want[i+1])/4
    line.forEach((c,i)=>{const s=i*step/length,x=c[0]*side,rests=ss(.34,.62,s);c[0]=side*lerp(x,lerp(Math.max(x,want[i]),want[i],rests),ss(0,.12,s)*lean);c[2]+=look.ahead*size*k*ss(.35,1.1,s)})
    for(let r=0;r<14;r++)for(let i=1;i<N-1;i++)for(let h=0;h<2;h++)line[i][h]=(line[i-1][h]+2*line[i][h]+line[i+1][h])/4
  }
  const at=new Float32Array(3*N),turn=new Float32Array(4*N),press=new Float32Array(2*N)
  for(let i=0;i<N;i++){
    const s=i*step/length,a=line[Math.max(0,i-1)],b=line[Math.min(N-1,i+1)],go=unit(sub(b,a)),plan=angle(s),flat=axis.map((v,h)=>v*Math.cos(plan)+out[h]*Math.sin(plan))
    // the planned roll, then the short way from there to where the line really runs
    const n=cross(flat,go),sine=Math.hypot(...n),fix=i&&sine>1e-5?about(unit(n),Math.asin(Math.min(1,sine))*ss(0,.25,s)):[0,0,0,1]
    at.set(line[i],3*i);turn.set(times(fix,times(about(roll,plan),about(axis,twist(s)))),4*i);press[2*i]=pressed(look.wide,s);press[2*i+1]=pressed(look.flat,s)
  }
  return {k,scale:78/length,side,root,axis,wide,thin,step,n:N,at,turn,press}
}

// Bend one place along the table.
export function bent(t,p){
  const r=sub(p,t.root),u=dot(r,t.axis),k=clamp(u/t.step,0,t.n-1.001),i=Math.floor(k),f=k-i,over=u-clamp(u,0,(t.n-1)*t.step)
  const mid=(x,n,h)=>x[n*i+h]*(1-f)+x[n*(i+1)+h]*f,q=unit4([0,1,2,3].map(h=>mid(t.turn,4,h))),a=dot(r,t.wide)*mid(t.press,2,0),b=dot(r,t.thin)*mid(t.press,2,1)
  const off=turned(q,[0,1,2].map(h=>t.wide[h]*a+t.thin[h]*b+t.axis[h]*over));return p.map((v,h)=>mid(t.at,3,h)+off[h])
}
const unit4=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)}

// The whole skin with its ears hanging. The flap follows the table. Round the
// root of the ear the skin is let go and settles like a stretched cloth between
// the skull and the flap, never under the round of the skull, so that the mouth
// of the ear closes. Every point then knows its new place, its new normal and
// how its surroundings were turned and pressed, and the hair follows the skin.
const FLAP=[16,27]
export function draped({P,normal,quad,pairs,ear,tables,skull}){
  const n=P.length/3,Q=Float32Array.from(P),N=Float32Array.from(normal),F=new Float32Array(9*n),shut=new Float32Array(n),moved=new Uint8Array(n),loose=[],get=(a,i)=>[a[3*i],a[3*i+1],a[3*i+2]]
  for(let i=0;i<n;i++)F[9*i]=F[9*i+4]=F[9*i+8]=1
  let roof=null
  tables.forEach((t,e)=>{
    if(!t)return
    roof??=(x,z)=>t.root[1]+(5.6-26*Math.abs(x/skull/44)**2.5-((z-t.root[2])/skull-9)**2/190)*skull
    for(let i=0;i<n;i++){
      if(ear[2*i+e]<=0)continue
      const p=get(P,i),r=sub(p,t.root),up=dot(r,t.axis)*t.scale
      if(up<-6)continue
      const free=t.k*ss(FLAP[1],FLAP[0],up),q=bent(t,p);moved[i]=1;shut[i]=t.k*ss(FLAP[1]+9,FLAP[0]+4,up)
      if(free>.001)loose.push([i,free,q,t.k]);const w=Math.max(ss(0,FLAP[0],up),1-free);for(let h=0;h<3;h++)Q[3*i+h]=lerp(p[h],q[h],w)
    }
  })
  // ---- let the skin round the roots settle
  const slot=new Int32Array(n).fill(-1),ring=loose.map(()=>[]);loose.forEach(([i],j)=>{slot[i]=j})
  for(let q=0;q<pairs.length;q+=2){const a=pairs[q],b=pairs[q+1];if(slot[a]>=0)ring[slot[a]].push(b);if(slot[b]>=0)ring[slot[b]].push(a)}
  const start=loose.map(([i])=>get(Q,i));for(let turn=0;turn<260;turn++)loose.forEach(([i,free,q,k],j)=>{
    const l=ring[j];if(!l.length)return
    let x=0,y=0,z=0;for(const m of l){x+=Q[3*m];y+=Q[3*m+1];z+=Q[3*m+2]}x/=l.length;y/=l.length;z/=l.length
    const far=Math.abs(x)/skull,top=roof(x,z);if(far<44)y=lerp(y,clamp(y,top,top+1+30*ss(8,34,far)),k);Q[3*i]=lerp(start[j][0],x,free);Q[3*i+1]=lerp(start[j][1],y,free);Q[3*i+2]=lerp(start[j][2],z,free)
  })
  // ---- normals of the moved skin and of the skin beside it
  for(let q=0;q<pairs.length;q+=2){const a=pairs[q],b=pairs[q+1];if(moved[a]===1&&!moved[b])moved[b]=2;if(moved[b]===1&&!moved[a])moved[a]=2}
  const faces=A=>{const s=new Float32Array(3*n);for(let q=0;q<quad.length;q+=4){const f=[quad[q],quad[q+1],quad[q+2],quad[q+3]];if(!f.some(i=>moved[i]))continue;const c=cross(sub(get(A,f[2]),get(A,f[0])),sub(get(A,f[3]===f[2]?f[1]:f[3]),get(A,f[1])));const g=f[3]===f[2]?cross(sub(get(A,f[1]),get(A,f[0])),sub(get(A,f[2]),get(A,f[0]))):c;for(const i of new Set(f))for(let h=0;h<3;h++)s[3*i+h]+=g[h]}return s},was=faces(P),is=faces(Q)
  for(let i=0;i<n;i++)if(moved[i]){const a=get(was,i),b=unit(get(is,i)),flip=dot(a,get(normal,i))<0?-1:1;for(let h=0;h<3;h++)N[3*i+h]=b[h]*flip}
  // ---- how the skin round each point was turned and pressed: the best fit over its neighbours
  const M=new Float64Array(9*n),B=new Float64Array(9*n),long=new Float64Array(n),add=(A,i,a,b,w)=>{for(let r=0;r<3;r++)for(let c=0;c<3;c++)A[9*i+3*r+c]+=w*a[r]*b[c]}
  for(let q=0;q<pairs.length;q+=2)for(const [a,b] of [[pairs[q],pairs[q+1]],[pairs[q+1],pairs[q]]])if(moved[a]){const e=sub(get(P,b),get(P,a));add(M,a,e,e,1);add(B,a,sub(get(Q,b),get(Q,a)),e,1);long[a]+=dot(e,e)}
  for(let i=0;i<n;i++)if(moved[i]){
    const w=.5*long[i]||1,m=get(normal,i);add(M,i,m,m,w);add(B,i,get(N,i),m,w);for(let h=0;h<3;h++)M[9*i+4*h]+=.004*w
    const [a,b,c,d,e,f,g,h,k]=M.subarray(9*i,9*i+9),A=e*k-f*h,D=f*g-d*k,G=d*h-e*g,det=a*A+b*D+c*G||1,inv=[A,c*h-b*k,b*f-c*e,D,a*k-c*g,c*d-a*f,G,b*g-a*h,a*e-b*d].map(v=>v/det)
    for(let r=0;r<3;r++)for(let c2=0;c2<3;c2++)F[9*i+3*r+c2]=B[9*i+3*r]*inv[c2]+B[9*i+3*r+1]*inv[3+c2]+B[9*i+3*r+2]*inv[6+c2]
  }
  // ---- the cheek and neck lie in the shade of the flap
  const under=new Float32Array(n).fill(1),flap=[];for(let i=0;i<n;i++)if(moved[i]===1&&shut[i]<.35)flap.push(i)
  for(let i=0;i<n;i++)if(!moved[i]&&P[3*i+2]>10&&P[3*i+1]>50){let d=1e9;for(const j of flap)d=Math.min(d,(Q[3*i]-Q[3*j])**2+(Q[3*i+1]-Q[3*j+1])**2+(Q[3*i+2]-Q[3*j+2])**2);under[i]=lerp(.52,1,ss(5,19,Math.sqrt(d)/skull))}
  return {P,Q,N,F,shut,moved,under}
}
