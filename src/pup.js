// A dog's ear tips over at a line across it. This is dog/fold.py of the builder,
// worked out live, so that any dog may have pricked, tipped or hanging ears.
// An ear that hangs is first turned to the side of the head, about its root.
// Axes: x, up, forward, on the resting head, 2 mm to the unit.
import {clamp,ss} from './cat.js'
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
// side: 1 for the ear at x above 0. c: a place on the line. root: what it turns
// about. over: how long the bend is. turn, out, yaw: degrees. flat: 1 for soft
// leather, which loses its cup and grows flush out of the skull, 0 for stiff.
export function earFold({side,c,root,over,turn,out,yaw,flat=0}){
  if(turn<.5&&Math.abs(yaw)<.5)return null
  const rad1=Math.PI/180,th1=Math.max(turn,.5)*rad1,o=out*rad1,Y=yaw*side*rad1,spin=(v,a)=>{const s=Math.sin(a),k=Math.cos(a);return [v[0]*k+v[2]*s,v[1],v[2]*k-v[0]*s]}
  let up=unit([.20*side,1,.18]),fw=[-.25*side*Math.cos(o)+side*Math.sin(o),0,Math.cos(o)];const d=dot(fw,up);fw=unit(fw.map((v,i)=>v-d*up[i]))
  up=spin(up,Y);fw=spin(fw,Y);const C=spin(c.map((v,i)=>v-root[i]),Y).map((v,i)=>v+root[i]),sd=cross(up,fw),lim=.8*over/th1,R=[0,0,0,0,0,0,0,0,0]
  // p: a place on the standing ear. e: how much of it is ear. F takes the turn there, row by row.
  const in0=flat?0:12,in1=flat?0:16
  const fold=(p,e,to,F)=>{
    F.fill(0);F[0]=F[4]=F[8]=1
    if(e<=.02||p[0]*side<=in0){to[0]=p[0];to[1]=p[1];to[2]=p[2];return false}
    const a1=Y*ss(.04,.75,e),s1=Math.sin(a1),k1=Math.cos(a1),qx=p[0]-root[0],qz=p[2]-root[2],P=[root[0]+qx*k1+qz*s1,p[1],root[2]+qz*k1-qx*s1];F[0]=F[8]=k1;F[2]=s1;F[6]=-s1
    const r=[P[0]-C[0],P[1]-C[1],P[2]-C[2]],h=dot(r,up)
    if(h<-8||turn<.5||p[0]*side<=in1){to[0]=P[0];to[1]=P[1];to[2]=P[2];return true}
    const th=th1,rad=over/th,q=dot(r,sd),f0=dot(r,fw)*(1-.62*flat*ss(-6,8,h)),a=clamp(h/over)*th,near=ss(-14,-1,h)*(1-.5*ss(over,over+12,h)),f=f0>0?f0*(1-near)+near*lim*Math.tanh(f0/lim):f0   // a cupped ear goes flat where it folds
    if(h<=0){const g=ss(.06,.45,e)*(f-dot(r,fw));for(let i=0;i<3;i++)to[i]=P[i]+g*fw[i];return true}
    const sa=Math.sin(a),ca=Math.cos(a),far=Math.max(0,h-over),cy=rad*sa+far*Math.cos(th),cf=rad*(1-ca)+far*Math.sin(th)
    for(let i=0;i<3;i++)to[i]=C[i]+cy*up[i]+cf*fw[i]+f*(ca*fw[i]-sa*up[i])+q*sd[i]
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)R[3*i+j]=(ca*up[i]+sa*fw[i])*up[j]+(ca*fw[i]-sa*up[i])*fw[j]+sd[i]*sd[j]
    for(let i=0;i<3;i++){const x=R[3*i],y=R[3*i+1],z=R[3*i+2];F[3*i]=x*k1-z*s1;F[3*i+1]=y;F[3*i+2]=x*s1+z*k1}
    return true
  }
  // cap: from there to the skull as it is under the ear.
  return (p,e,to,F,cap)=>{
    const moved=fold(p,e,to,F);if(!flat)return moved
    const w=1-flat*(1-ss(.10,.62,e));for(let i=0;i<3;i++)to[i]=(p[i]+cap[i])*(1-w)+to[i]*w
    for(let i=0;i<9;i++)F[i]=F[i]*w+(i%4?0:1-w);return true
  }
}
