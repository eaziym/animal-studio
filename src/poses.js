// The game's own stand, walk, trot, gallop and sit, played on whatever cat is on the
// page. They were recorded on the finished cat. When the proportions change,
// each leg is chained again from the shoulder or hip down, and the body sinks
// or rises until the lowest paw is back on the ground.
import {mouthOf,mouthJoints} from './mouth.js'
const get=async f=>{const r=await fetch(f,{cache:'no-cache'});if(!r.ok)throw Error('Missing '+f);return r}
// A turn about one place in the resting cat, put in front of a joint's matrix.
const rad=Math.PI/180
export function spin(x,y,z){ // about x first, then z, then y, in degrees
  const [a,b,c]=[x,y,z].map(v=>v*rad),[ca,sa,cb,sb,cc,sc]=[Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b),Math.cos(c),Math.sin(c)]
  const X=[1,0,0,0,ca,sa,0,-sa,ca],Z=[cc,sc,0,-sc,cc,0,0,0,1],Y=[cb,0,-sb,0,1,0,sb,0,cb],by=(p,q)=>{const o=Array(9).fill(0);for(let i=0;i<3;i++)for(let r=0;r<3;r++)for(let k=0;k<3;k++)o[3*i+r]+=p[3*k+r]*q[3*i+k];return o}
  return by(Y,by(Z,X))
}
export const earTurn=(s,{turn=0,flat=0,prick=0})=>spin(14*prick-24*flat,s*52*turn,-s*44*flat)
export async function openPoses(folder,cat){
  const info=await (await get(folder+'moves.json')).json(),names=[...cat.man.joints,'left','right'],joints=names.length,clips={},kept=names.map((_,j)=>j).filter(j=>!mouthJoints.includes(names[j]))
  await Promise.all(Object.keys(info).filter(k=>info[k].frames).map(async k=>{
    // A clip names every joint but the mouth's. The scarf may be kept for every fourth frame only.
    const {frames,rate,wrap,cloth,every=1,mouth}=info[k],raw=await (await get(folder+'move-'+k+'.bin')).arrayBuffer(),size=12*joints,less=12*kept.length,told=new Float32Array(raw,0,frames*less),bones=new Float32Array(frames*size),hung=Math.ceil(frames/every)
    for(let f=0;f<frames;f++)kept.forEach((j,i)=>bones.set(told.subarray(f*less+12*i,f*less+12*i+12),f*size+12*j))
    clips[k]={frames,rate,wrap,size,bones,cloth:new Int16Array(raw,4*frames*less,hung*cloth),cn:cloth,every,hung,mouth}
  }))
  const at=n=>names.indexOf(n),legs=[];for(const s of ['L','R'])for(const e of ['F','H'])legs.push({side:s==='R'?'L':'R',front:e==='F',ids:['Blade','High','Low','Ankle',''].map(p=>at(s+e+p))})
  // A paw on the ground travels backwards as fast as the cat walks.
  for(const k of ['walk','trot','run']){
    const c=clips[k];let sum=0,n=0
    for(const {ids} of legs){const j=12*ids[4];let low=1e9;for(let f=0;f<c.frames;f++)low=Math.min(low,c.bones[f*c.size+j+10]);for(let f=0;f<c.frames;f++){const a=f*c.size+j,b=(f+1)%c.frames*c.size+j;if(c.bones[a+10]<low+1.5&&c.bones[b+10]<low+1.5){sum+=c.bones[a+11]-c.bones[b+11];n++}}}
    c.speed=n?.001*sum/n*c.rate:.8
  }
  const out=new Float32Array(12*(joints+1)),cloth=new Float32Array(clips.stand.cn);out[12*joints]=out[12*joints+4]=out[12*joints+8]=1
  const turn=(j,p,o=out)=>[0,1,2].map(h=>o[12*j+h]*p[0]+o[12*j+3+h]*p[1]+o[12*j+6+h]*p[2]+o[12*j+9+h])
  const about=(j,at,R)=>{
    const k=12*j,L=out.slice(k,k+9),h=[0,1,2].map(r=>at[r]-(R[r]*at[0]+R[3+r]*at[1]+R[6+r]*at[2]))
    for(let r=0;r<3;r++)out[k+9+r]+=L[r]*h[0]+L[3+r]*h[1]+L[6+r]*h[2]
    for(let i=0;i<3;i++)for(let r=0;r<3;r++)out[k+3*i+r]=L[r]*R[3*i]+L[3+r]*R[3*i+1]+L[6+r]*R[3*i+2]
  }
  const home=(j,from,to)=>{for(let h=0;h<3;h++){const k=12*j;out[k+9+h]+=to[h]-(out[k+h]*from[0]+out[k+3+h]*from[1]+out[k+6+h]*from[2])}}
  // On a bowed neck the skin turns further than its joints, and the hair of the
  // nape goes with the skin: about which axis and how far, as in the game.
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  let sat=false
  function bowed(){
    if(sat)return [1,0,0,0]
    const P=cat.napeAt,held=i=>{const s=cat.nape[i],q=[0,0,0];let all=0;for(let k=0;k<4;k++){const w=cat.pw[4*s+k];if(w>0){all+=w;turn(cat.pj[4*s+k],P[i]).forEach((v,h)=>{q[h]+=w*v})}}return q.map(v=>v/all)}
    const s=cat.nape[1],axis=unit([0,1,2].map(h=>{let t=0;for(let k=0;k<4;k++)t+=cat.pw[4*s+k]*out[12*cat.pj[4*s+k]+h];return t})),flat=q=>{const k=dot(q,axis);return unit(q.map((v,h)=>v-k*axis[h]))},v=P[0].map((x,h)=>x-P[2][h])
    const told=flat([0,1,2].map(h=>{let t=0;for(let k=0;k<4;k++){const j=12*cat.pj[4*s+k];t+=cat.pw[4*s+k]*(out[j+h]*v[0]+out[j+3+h]*v[1]+out[j+6+h]*v[2])}return t})),top=held(0),end=held(2),real=flat(top.map((x,h)=>x-end[h]))
    const c=[told[1]*real[2]-told[2]*real[1],told[2]*real[0]-told[0]*real[2],told[0]*real[1]-told[1]*real[0]];return [...axis,Math.atan2(dot(c,axis),dot(told,real))]
  }
  const speak=mouthOf(names),said={open:0,tongue:0,snarl:0,claws:[0,0],shut:0}
  return {
    names,joints,out,cloth,clips,neck:at('neck'),head:at('head'),turn,said,nape:[1,0,0,0],
    // How he holds his head and ears, on top of whatever the clip does.
    feel(mood,roots,bones){
      const ears=[at('left'),at('right')]
      if(mood.nod||mood.lean){const R=spin(-mood.nod,0,mood.lean),p=bones.head[0];for(const j of [at('head'),...ears])about(j,p,R)}
      if(mood.turn||mood.flat||mood.prick)ears.forEach((j,i)=>about(j,roots[i],earTurn(i?1:-1,mood)))
      const now={open:Math.max(said.open,mood.open??0),snarl:Math.max(said.snarl,mood.snarl??0),tongue:Math.max(said.tongue,mood.tongue??0),claws:said.claws}
      if(cat.mouth)speak(out,cat.mouth,now);this.agape=now.open>.02||now.tongue>.02||now.snarl>.02||Math.max(...now.claws)>.02
      this.nape=bowed()
    },
    // Which stretch of a clip goes round, for a file that has to loop. even: its end is its start.
    span(clip){const {frames,rate,wrap}=clips[clip];return {seconds:(wrap?frames:2*(frames-1))/rate,even:true}},
    // t seconds into a clip. bones holds the page cat's own skeleton.
    pose(clip,t,bones){
      const c=clips[clip],n=c.frames,raw=t*c.rate,last=n-1,q=c.wrap?raw%n:last-Math.abs(last-raw%(2*last)),i=Math.min(Math.floor(q),n-1),j=c.wrap?(i+1)%n:Math.min(i+1,last),w=q-i,A=c.size*i,B=c.size*j
      for(let k=0;k<c.size;k++)out[k]=c.bones[A+k]*(1-w)+c.bones[B+k]*w
      {const h=i/c.every+w/c.every,u=Math.floor(h),v=h-u;for(let k=0,a=c.cn*Math.min(u,c.hung-1),b=c.cn*(c.wrap?(u+1)%c.hung:Math.min(u+1,c.hung-1));k<c.cn;k++)cloth[k]=(c.cloth[a+k]*(1-v)+c.cloth[b+k]*v)/40}
      {const m=c.mouth,g=n=>m?m[i][n]*(1-w)+m[j][n]*w:0;said.open=g(0);said.tongue=g(1);said.snarl=g(2);said.claws=[g(3),g(4)];this.shut=m?.[0].length>5?g(5):0;sat=clip==='sit'||clip==='wash'}
      const was=cat.man.bones,head=n=>bones[n][0].map((v,h)=>v-was[n][0][h]),d={body:head('ribs'),chest:head('chest'),neck:head('neck1'),head:head('head'),tail:head('pelvis')}
      if(Object.values(d).every(v=>Math.hypot(...v)<.05)&&legs.every(({side,front})=>Math.hypot(...head((front?'ftoe':'htoe')+side))<.05&&Math.hypot(...head((front?'arm':'thigh')+side))<.05))return {sink:0}
      home(at('body'),d.body,d.body);home(at('chest'),d.chest,d.chest);home(at('neck'),d.neck,d.neck);for(const k of ['head','left','right'])home(at(k),d.head,d.head);for(const k of ['tailRoot','tail','tip'])home(at(k),d.tail,d.tail)
      let low=1e9,should=1e9;const reach={true:[],false:[]}
      for(const {side,front,ids} of legs){
        const chain=front?['scap','arm','fore','hand','ftoe']:[null,'thigh','shin','foot','htoe'];const carry=head((front?'arm':'thigh')+side)
        chain.forEach((bone,k)=>{
          if(!bone){home(ids[k],carry,carry);return}
          const name=bone+side,old=was[name][0],now=bones[name][0],D=now.map((v,h)=>v-old[h]);let to=D
          if(k>1){const above=ids[k-1],rest=turn(ids[k],old);to=turn(above,now).map((v,h)=>v-rest[h])}   // the joint sits where the bone above ends
          home(ids[k],D,to)
        })
        const toe=(front?'ftoe':'htoe')+side,j=ids[4],p=turn(j,bones[toe][0])[1]-bones[toe][0][1],f=12*j,o=[0,1,2].map(h=>was[toe][0][h]);low=Math.min(low,p)
        const y=c.bones[A+f+1]*o[0]+c.bones[A+f+4]*o[1]+c.bones[A+f+7]*o[2]+c.bones[A+f+10];should=Math.min(should,y-o[1]);if(clip!=='wash'||!front||side!=='L')reach[front].push([p-(y-o[1]),turn(j,bones[toe][0])[2]])
      }
      // Seated on longer or shorter legs, he leans about his hind paws until the front ones are down.
      if(sat){
        const mean=(l,h)=>l.reduce((t,v)=>t+v[h],0)/l.length,run=mean(reach.true,1)-mean(reach.false,1),gap=mean(reach.true,0)-mean(reach.false,0)
        const sn=Math.max(-.5,Math.min(.5,gap/run)),cs=Math.sqrt(1-sn*sn),z0=mean(reach.false,1),tilt=(o,k,move)=>{const y=o[k+1],z=o[k+2]-(move?z0:0);o[k+1]=y*cs-z*sn;o[k+2]=y*sn+z*cs+(move?z0:0)}
        for(let k=0;k<joints;k++)for(let h=0;h<4;h++)tilt(out,12*k+3*h,h===3)
        for(let k=0;k<cloth.length;k+=3)tilt(cloth,k,true)
        low=1e9;for(const {side,front,ids} of legs){const toe=(front?'ftoe':'htoe')+side;low=Math.min(low,turn(ids[4],bones[toe][0])[1]-bones[toe][0][1])}
      }
      const sink=should-low;for(let k=0;k<joints;k++)out[12*k+10]+=sink
      return {sink,neck:d.neck}
    }
  }
}
