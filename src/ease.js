// From one pose into another that does not follow from it: every joint is eased
// over, turned as a turn and moved as a move. A joint is twelve numbers, its
// x, y and z axes and then its place, as the renderer reads them.
import {lerp} from './cat.js'
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],long=(a,i)=>Math.hypot(a[i],a[i+1],a[i+2]),unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// at(j): where joint j sits on the resting body. That place moves in a straight line.
export const easer=(out,list,at)=>(was,w)=>{
  for(const j of list){
    const k=12*j,b=at(j),m=Array.from({length:9},(_,i)=>lerp(out[k+i],was[k+i],w)),X=unit(m.slice(0,3)),d=dot(X,m.slice(3,6)),Y=unit(m.slice(3,6).map((v,h)=>v-d*X[h])),wide=[0,3,6].map(i=>lerp(long(out,k+i),long(was,k+i),w)),R=[...X,...Y,...cross(X,Y)].map((v,i)=>v*wide[Math.floor(i/3)])   // some joints are narrowed
    const start=(q,h)=>q[k+h]*b[0]+q[k+3+h]*b[1]+q[k+6+h]*b[2]+q[k+9+h],p=[0,1,2].map(h=>lerp(start(out,h),start(was,h),w))
    for(let i=0;i<9;i++)out[k+i]=R[i];for(let h=0;h<3;h++)out[k+9+h]=p[h]-R[h]*b[0]-R[3+h]*b[1]-R[6+h]*b[2]
  }
}
