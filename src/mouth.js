// How a cat or a rabbit opens its mouth, puts out its tongue and its claws. The
// arithmetic is the game's own (trial/mouth.js there); here it also follows a
// head and paws that the sliders have changed. A joint is twelve numbers: its
// x, y and z axes and then its place.
import {clamp,ss} from './cat.js'
export const mouthJoints=['jaw','chin','tongue','fang','pads','clawL','clawR']
export const quiet={open:0,snarl:0,tongue:0}
const into=(o,j,to,{x=[1,0,0],y=[0,1,0],z=[0,0,1],p=[0,0,0]})=>{
  const k=12*j,t=12*to,by=(v,h)=>o[k+h]*v[0]+o[k+3+h]*v[1]+o[k+6+h]*v[2]
  for(let h=0;h<3;h++){const q=[by(x,h),by(y,h),by(z,h),by(p,h)+o[k+9+h]];for(let c=0;c<4;c++)o[t+3*c+h]=q[c]}
}
const drop=(a,[,y,z])=>{const c=Math.cos(a),s=Math.sin(a);return {y:[0,c,s],z:[0,-s,c],p:[0,y-(y*c-z*s),z-(y*s+z*c)]}}
// Where the hinge, the root of the tongue and the claws are on a changed animal.
export function mouthPlace(man,moves,list,grown){
  const m=man.mouth;if(!m)return null
  const at=k=>m[k]&&m[k].map((v,h)=>v+list.reduce((t,[n,w])=>t+w*(moves[n][k]?.[h]??0),0))
  return {...m,hinge:at('hinge'),tongue:at('tongue'),claw:at('claw'),tuck:m.tuck*grown,drop:m.drop*grown,pads:m.pads?.map((v,i)=>i?v*grown:v)}
}
export function mouthOf(names){
  const at=n=>names.indexOf(n),J=Object.fromEntries(['head','LF','RF',...mouthJoints].map(n=>[n,at(n)]))
  if(J.jaw<0)return ()=>{}
  // A tongue needs room to come out, so it opens the mouth itself.
  return (o,m,{open=0,snarl=0,tongue=0,claws=[0,0]})=>{
    const out=clamp(tongue),gape=Math.max(clamp(open),.40*out),[side,up,back]=(m.pads??[0,0,0]).map(v=>v*clamp(snarl))
    into(o,J.head,J.jaw,drop(m.open*gape*Math.PI/180,m.hinge))
    into(o,J.jaw,J.chin,{p:[0,-m.drop*ss(0,.55,gape),0]})
    const lick=drop(-.34*out,m.tongue);into(o,J.jaw,J.tongue,{...lick,p:lick.p.map((v,i)=>v+out*[0,2,16][i])})
    if(J.fang>=0)into(o,J.head,J.fang,{p:[0,m.tuck*(1-ss(0,.5,gape)),0]})
    if(J.pads>=0)into(o,J.head,J.pads,{x:[1+.1*side,0,0],p:[0,up,back]})
    // The joint LF carries the paw at x below 0. A claw drawn in has no size.
    if(m.claw)['L','R'].forEach((s,i)=>{const a=claws[i],[x,y,z]=m.claw;into(o,J[s+'F'],J['claw'+s],{x:[a,0,0],y:[0,a,0],z:[0,0,a],p:[x*(i?1:-1),y,z].map(v=>v*(1-a))})})
  }
}
