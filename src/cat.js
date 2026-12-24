// The cat behind the page. It holds the finished cat as packed for the game,
// the measured moves of every shape slider, and turns one plain settings
// object into skin, hair and eyes. The live view and the game export both
// read what this file makes, so they cannot drift apart.
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export const ss=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),len=a=>Math.hypot(...a),unit=a=>{const l=len(a)||1;return a.map(v=>v/l)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const kinds={f4:Float32Array,u4:Uint32Array,u2:Uint16Array,i2:Int16Array,u1:Uint8Array,i1:Int8Array}
export const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)
export const hex=c=>'#'+c.map(v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0')).join('')

// tell(bytes, all) is called while the large file comes in.
export async function read(folder,name,tell){
  const get=async f=>{const r=await fetch(folder+f,{cache:'no-cache'});if(!r.ok)throw Error('Missing '+f);return r}
  const man=await (await get(name+'.json')).json(),all=Math.max(...Object.values(man.arrays).map(a=>a.offset+a.length*kinds[a.type].BYTES_PER_ELEMENT))
  const body=(await get(name+'.bin')).body.getReader(),parts=[];let got=0
  for(let r;!(r=await body.read()).done;){parts.push(r.value);got+=r.value.length;tell?.(got,all)}
  if(got<all)throw Error(name+'.bin came in short')
  const whole=new Uint8Array(got);let o=0;for(const p of parts){whole.set(p,o);o+=p.length}
  const raw=whole.buffer
  const a=Object.fromEntries(Object.entries(man.arrays).map(([k,{offset,length,type}])=>[k,new kinds[type](raw,offset,length)]))
  return {man,a,raw}
}

import {mouthPlace} from './mouth.js'
// ---- colour. One number runs from pale (0) to dark (1) through a few browns
// read from photographs. The page may give both ends other colours.
const lin=v=>v>.04045?((v+.055)/1.055)**2.4:v/12.92
const soft=h=>rgb(h).map(v=>lin(v)**.45)
export const bright=(r,g,b)=>.2126*r**2.2+.7152*g**2.2+.0722*b**2.2
export function dyes(stops,browns){
  const shades=browns.map(soft),end=browns.length-1
  function ramp(light,dark){
    const L=soft(light),D=soft(dark),out=new Float32Array(257*3)
    for(let i=0;i<=256;i++){
      const m=i/256;let k=0;while(k<end-1&&m>stops[k+1])k++
      const q=(m-stops[k])/(stops[k+1]-stops[k])
      for(let c=0;c<3;c++){
        const f=(shades[0][c]-lerp(shades[k][c],shades[k+1][c],q))/(shades[0][c]-shades[end][c])
        out[3*i+c]=Math.max(.02,lerp(L[c],D[c],f))**(1/.45/2.2)
      }
    }
    return out
  }
  const plain=ramp(browns[0],browns[end])
  // From brightness back to that number, on a curve that spends its steps in the dark.
  const y=Array.from({length:257},(_,i)=>bright(plain[3*i],plain[3*i+1],plain[3*i+2])),back=new Float32Array(1025);let k=256
  for(let i=0;i<=1024;i++){const v=(i/1024)**2.2;while(k>0&&y[k]<v)k--;back[i]=k>=256?1:v>=y[0]?0:(k+(y[k]-v)/(y[k]-y[k+1]))/256}
  return {ramp,plain,toneOf:Y=>back[Math.round(clamp(Y)**(1/2.2)*1024)]}
}
const browns=['#e9dccb','#a79d95','#534b47','#292321','#171213'],{ramp,plain,toneOf}=dyes([0,.30,.62,.86,1],browns)

// ---- eyes, as in the game
const rings=[0,.22,.38,.455,.485,.54,.60,.66,.72,.77,.82,.90,.97],spokes=32
export function eyeball({c,n,r},iris,k,{pupil,slit,gaze},{black=[.028,.022,.024],glints=[[-.13,.03,.070,.95]],brow=.90,lid=[.17,.14,.13],folds=[0,.5,1]}={}){
  const g=unit([n[0]*.98,n[1]+gaze,n[2]]),s=unit(cross([0,1,0],g)),w=cross(g,s),at=(u,v,h)=>c.map((q,i)=>q+r*(h*g[i]+u*s[i]+v*w[i]))
  const pos=[],nrm=[],col=[],shade=[],quad=[],glow=[0,0,0,0,.95,.80,.92,1,.82,.46,.12,.06,.05],grow=pupil/.47
  rings.forEach((ring,i)=>{
    const q=ring<.5?ring*grow:ring
    for(let j=0;j<spokes;j++){
      const a=2*Math.PI*j/spokes,narrow=ring<.47?slit:ring<.5?(1+slit)/2:1,u=q*Math.cos(a)*narrow,v=q*Math.sin(a),h=Math.sqrt(Math.max(0,1-u*u-v*v))*.97
      const p=at(u,v,h),fibre=1+(.10*Math.sin(j*2.4+i*.7)+.07*Math.sin(j*5.1+k*2))*(i<9?1:0)
      const shadow=1-brow*clamp((v+.06)/.42),base=i<4?black:iris.map((x,h)=>x*glow[i]*fibre*(i===4?[1.05,1.02,.86][h]:1)+.02)
      pos.push(...p);nrm.push(...unit(sub(p,c)));col.push(...base.map(x=>x*(i<4?1:shadow)));shade.push(1.16)
      if(i<rings.length-1){const b=(j+1)%spokes;quad.push(i*spokes+j,i*spokes+b,(i+1)*spokes+b,(i+1)*spokes+j)}
    }
  })
  for(const [u,v,size,power] of glints){
    const b=pos.length/3,h=Math.sqrt(1-u*u-v*v)*.97+.012
    for(let j=0;j<8;j++){const a=Math.PI*(j+.5)/4;pos.push(...at(u+Math.cos(a)*size*.86,v+Math.sin(a)*size,h));nrm.push(...g);col.push(power,power,power);shade.push(1.9)}
    for(const f of [[0,1,2,3],[0,3,4,7],[4,5,6,7]])quad.push(...f.map(q=>b+q))
  }
  const lids=[],half=spokes/2
  for(const upper of [1,0]){
    const b=pos.length/3
    for(let i=0;i<folds.length;i++)for(let j=0;j<=half;j++){
      lids.push({i:pos.length/3,u:.985*Math.sin(Math.PI*(j/half-.5)),row:folds[i],upper});pos.push(0,0,0);nrm.push(...g);col.push(...(i?lid:[.05,.04,.04]));shade.push(.95)
      if(i<folds.length-1&&j<half){const q=b+i*(half+1)+j;quad.push(q,q+1,q+half+2,q+half+1)}
    }
  }
  const inner=Math.sign(-c[0]*s[0])||1
  const close=(blink,open)=>{
    for(const {i,u,row,upper} of lids){
      const end=Math.sqrt(1-u*u)*.985,slant=open.slant*u*inner
      const wide=upper?open.top-slant-open.arch*u*u:open.low+open.cup*u*u,edge=wide+((upper?-.53:-.47)+.14*u*u-wide)*blink
      const from=upper?Math.min(end,edge):Math.max(-end,edge),v=from+((upper?end:-end)-from)*row
      const lift=row?1.055:1.03,q=at(u*lift,v*lift,Math.sqrt(Math.max(0,1-u*u-v*v))*lift),m=unit(sub(q,c))
      for(let k=0;k<3;k++){pos[3*i+k]=q[k];nrm[3*i+k]=m[k]}
    }
  }
  // The lids alone, for the full render, where the eye itself is real glass.
  const n0=lids[0].i,at0=pos.length
  return {pos,nrm,col,shade,quad,close,lids:()=>({at:Float32Array.from(pos.slice(3*n0,at0)),col:Float32Array.from(col.slice(3*n0)),quad:Uint32Array.from(quad.filter((_,i)=>quad[i-i%4]>=n0).map(v=>v-n0))})}
}

export async function openCat(folder,tell){
  const seen={},heard=n=>(got,all)=>{seen[n]=[got,all];const v=Object.values(seen);if(v.length>1)tell?.(v.reduce((t,q)=>t+q[0],0)/v.reduce((t,q)=>t+q[1],0))}
  const [{man,a:base,raw},{man:kit,a:more}]=await Promise.all([read(folder,'cat',heard('cat')),read(folder,'studio',heard('studio'))])
  const {pos,nrm,col,shade,quad,mat,hair,hairs}=base,points=pos.length/3,count=hair.length/9
  const {near,nearWeight,zone,face,ear,skin,pointZone,pointFace,pointEar,leather,pointLip,tone}=more   // zone 5: hairs that are whiskers, points inside the mouth
  const E=kit.face.centre,I=kit.face.size,start=kit.seal
  const deep=['cheek','crown','sides','deepen','lighten','sideTop']

  // How dark the face is at one place: his own measured tones in front, and a
  // drawn line from chin to ear behind them.
  const T=kit.tone
  function sampler(s){
    const k=[.003,.02,.06,.16,1].map(Math.log),dp=s.deepen,to=[.003*(1-.6*dp),.02*(1-.62*dp),.06*(1-.25*dp),.16,1].map(Math.log)
    const [d0,w0]=s.sideFrom,[d1,w1]=s.sideTo,l=Math.hypot(d1-d0,w1-w0),n0=(w0-w1)/l,n1=(d1-d0)/l,pale=Math.log(s.crown),dark=Math.log(s.cheek),side=Math.log(s.sides),lo=Math.log(.05),hi=Math.log(.15),wide=s.width||1
    return (u,w,d)=>{
      const a=clamp(Math.abs(u)/wide,0,1.46),h=clamp(w,-2,.98),fx=clamp((a-T.x[0])/T.x[1],0,T.n-1.001),fy=clamp((h-T.y[0])/T.y[1],0,T.n-1.001),ix=fx|0,iy=fy|0,qx=fx-ix,qy=fy-iy,o=iy*T.n+ix
      let t=(tone[o]*(1-qx)+tone[o+1]*qx)*(1-qy)+(tone[o+T.n]*(1-qx)+tone[o+T.n+1]*qx)*qy
      let j=0;while(j<3&&t>k[j+1])j++
      t=t<=k[0]?to[0]:t>=k[4]?to[4]:to[j]+(to[j+1]-to[j])*(t-k[j])/(k[j+1]-k[j])
      t/=1+(s.lighten-1)*ss(lo,hi,t);t+=(pale-t)*ss(.80,1.12,w)
      const q=Math.max((d-d0)*n0+(w-w0)*n1,d1+.05-d,w-s.sideTop),at=dark+(side-dark)*ss(-.14,.34,q)
      t+=(at-t)*ss(-.38,-.78,d)
      return toneOf(Math.exp(t)*.79)
    }
  }
  const place=(a,k)=>[(a[k]-E[0])/I,(a[k+1]-E[1])/I,(a[k+2]-E[2])/I]

  // What the finished cat looks like, as numbers from pale to dark.
  const first=new Uint8Array(count),last=new Uint8Array(count),mid0=new Float32Array(count),tip0=new Float32Array(count),pt0=new Float32Array(points),ptone=new Uint8Array(points),mane=new Float32Array(points)
  const was=sampler(start)
  for(let i=0;i<count;i++){
    const h=24*i;first[i]=255*toneOf(bright(hairs[h+8]/255,hairs[h+9]/255,hairs[h+10]/255));last[i]=255*toneOf(bright(hairs[h+12]/255,hairs[h+13]/255,hairs[h+14]/255))
    if(face[i]>2){mid0[i]=was(...place(hair,9*i+3));tip0[i]=was(...place(hair,9*i+6))}
  }
  const {centre,pitch}=man.scarf,cp=Math.cos(pitch),sp=Math.sin(pitch)
  for(let i=0;i<points;i++){
    ptone[i]=255*toneOf(bright(col[3*i],col[3*i+1],col[3*i+2]));if(pointFace[i]>2)pt0[i]=was(...place(skin,3*i))
    const y=pos[3*i+1]-centre[1],z=pos[3*i+2]+14-centre[2],up=cp*y-sp*z,out=Math.hypot(pos[3*i]-centre[0],sp*y+cp*z)
    if(pointZone[i]<3)mane[i]=ss(72,18,Math.abs(up))*ss(130,95,out)
  }
  // Which joints carry each point and hair. An ear belongs to its own side.
  const names=man.joints,earJoint=names.indexOf('ears'),earSide=names.length,pj=new Float32Array(4*points),pw=new Float32Array(4*points)
  for(let i=0;i<points;i++)for(let k=0;k<4;k++){const j=base.joint[4*base.ref[i]+k];pj[4*i+k]=j===earJoint?earSide+(pos[3*i]>0?1:0):j;pw[4*i+k]=base.weight[4*base.ref[i]+k]}
  // Neighbours on the skin, to keep changes of length gradual.
  const links=[];for(let q=0;q<quad.length;q+=4)for(let j=0;j<4;j++){const a=quad[q+j],b=quad[q+(j+1)%4];if(a!==b&&pointZone[a]!==4&&pointZone[b]!==4)links.push(a,b)}
  const pairs=Uint32Array.from(links),degree=new Float32Array(points);for(const p of pairs)degree[p]++

  const out={
    man,kit,count,points,quad,mat,nrm,shade,leather,wet:leather.map((v,i)=>pointZone[i]===5?255:v),traits:Uint8Array.from(hairs),pj,pw,clothMove:new Float32Array(more.cloth.length/11*3),
    stations:Float32Array.from(hair),pos:Float32Array.from(pos),col:Float32Array.from(col),cloth:Float32Array.from(more.cloth),eyes:null,ready:0,tinted:0
  }
  for(let i=0;i<count;i++)for(let k=0;k<4;k++)if(out.traits[24*i+k]===earJoint)out.traits[24*i+k]=earSide+(hair[9*i]>0?1:0)
  const move=new Float32Array(3*points),scale=new Float32Array(points)
  Object.assign(out,{move,scale})
  // Three places down the back of the neck, from the skull to the scarf.
  const nape=[[0,284,87],[0,262,80],[0,243,70]].map(q=>{let best=0,least=1e9;for(let i=0;i<points;i++){const d=Math.hypot(pos[3*i]-q[0],pos[3*i+1]-q[1],pos[3*i+2]-q[2]);if(d<least){least=d;best=i}}return best})
  const earFoot=[[],[]];for(let i=0;i<points;i++)if(pointEar[i]>25&&pointEar[i]<140)earFoot[pos[3*i]>0?1:0].push(i)
  let bones=man.bones,openings=man.eyes,mouth=man.mouth,lidOf=[]

  const span=b=>Math.hypot(...b[1].map((v,h)=>v-b[0][h]))
  function blends(s){
    const list=[]
    for(const [k,{least,most,start:v0}] of Object.entries(kit.shapes)){
      const v=s.shape[k]??v0;if(Math.abs(v-v0)<1e-6)continue
      list.push(v<v0?[k+'-',(v0-v)/(v0-least)]:[k+'+',(v-v0)/(most-v0)])
    }
    if(s.age>0)list.push(['age+',s.age])
    return list
  }
  // Where the skin goes, how long the fur is there, and the eyes.
  function shape(s){
    const list=blends(s);move.fill(0)
    for(const [k,w] of list){const m=more['move:'+k],f=w*kit.moves[k].scale;for(let i=0;i<m.length;i++)move[i]+=m[i]*f}
    const add=(v,k)=>v.map((q,i)=>q.map((x,h)=>x+list.reduce((t,[n,w])=>t+w*kit.moves[n][k][i][h],0)))
    openings={c:add(man.eyes.c,'eyeC'),n:add(man.eyes.n,'eyeN').map(unit),r:man.eyes.r+list.reduce((t,[n,w])=>t+w*kit.moves[n].eyeR,0)}
    bones=Object.fromEntries(Object.entries(man.bones).map(([n,pq])=>{const i=kit.names.indexOf(n);return [n,pq.map((p,e)=>p.map((x,h)=>x+list.reduce((t,[m,w])=>t+w*kit.moves[m][e?'tails':'heads'][i][h],0)))]}))
    mouth=mouthPlace(man,kit.moves,list,span(bones.head)/span(man.bones.head))
    const f=s.fur,young=s.age,byZone=[f.face*lerp(1,.82,young),f.head*lerp(1,.72,young),f.body*lerp(1,.62,young),f.legs*lerp(1,.8,young),f.tail*lerp(1,.62,young),1],most=f.mane*lerp(1,.72,young)
    for(let i=0;i<points;i++)scale[i]=byZone[pointZone[i]]
    const next=new Float32Array(points)
    for(let n=0;n<9;n++){next.fill(0);for(let i=0;i<pairs.length;i+=2){next[pairs[i]]+=scale[pairs[i+1]];next[pairs[i+1]]+=scale[pairs[i]]}for(let i=0;i<points;i++)if(degree[i])scale[i]=.3*scale[i]+.7*next[i]/degree[i]}
    for(let i=0;i<points;i++)scale[i]*=1+(most-1)*mane[i]
    const {pos:P}=out
    for(let i=0;i<3*points;i++){const l=scale[i/3|0];P[i]=skin[i]+move[i]+(pos[i]-skin[i])*(pointZone[i/3|0]===4?Math.sqrt(l):l)}
    hug(s.age)
  }
  // Hair stands on the moved skin. Records lie in random order, so the first
  // part of them is a thinner coat of the same shape, quick enough to drag.
  function comb(s,to){
    const S=out.stations,lift=s.fur.fluff,Z=[s.fur.face,s.fur.head,s.fur.body,s.fur.legs,s.fur.tail*lerp(1,.62,s.age),1]
    for(let i=0;i<to;i++){
      const o=9*i,n=3*i,z=zone[i],w0=nearWeight[n]/255,w1=nearWeight[n+1]/255,w2=nearWeight[n+2]/255,p0=near[n],p1=near[n+1],p2=near[n+2]
      const mx=w0*move[3*p0]+w1*move[3*p1]+w2*move[3*p2],my=w0*move[3*p0+1]+w1*move[3*p1+1]+w2*move[3*p2+1],mz=w0*move[3*p0+2]+w1*move[3*p1+2]+w2*move[3*p2+2]
      const l=z>3?Z[z]:w0*scale[p0]+w1*scale[p1]+w2*scale[p2],ax=hair[o]+mx,ay=hair[o+1]+my,az=hair[o+2]+mz
      let bx=(hair[o+3]-hair[o])*l,by=(hair[o+4]-hair[o+1])*l,bz=(hair[o+5]-hair[o+2])*l,cx=(hair[o+6]-hair[o])*l,cy=(hair[o+7]-hair[o+1])*l,cz=(hair[o+8]-hair[o+2])*l
      if(lift&&z<5){
        const h=24*i,nx=hairs[h+16]/127.5-1,ny=hairs[h+17]/127.5-1,nz=hairs[h+18]/127.5-1,q=(hairs[h+15]/255*.7+.65)*lift
        const turn=(x,y,z,f)=>{const L=Math.sqrt(x*x+y*y+z*z)||1,X=x+nx*L*f,Y=y+ny*L*f,Z=z+nz*L*f,k=L/(Math.sqrt(X*X+Y*Y+Z*Z)||1);return [X*k,Y*k,Z*k]}
        ;[bx,by,bz]=turn(bx,by,bz,q*.6);[cx,cy,cz]=turn(cx,cy,cz,q)
      }
      S[o]=ax;S[o+1]=ay;S[o+2]=az;S[o+3]=ax+bx;S[o+4]=Math.max(.3,ay+by);S[o+5]=az+bz;S[o+6]=ax+cx;S[o+7]=Math.max(.3,ay+cy);S[o+8]=az+cz
    }
    out.ready=to
  }

  // ---- markings
  const wave=(x,y,z)=>.5*Math.sin(x*.061+y*.043+1.3)+.3*Math.sin(y*.083-z*.052+x*.03)+.2*Math.sin(z*.117+x*.09+2.1)
  // Every pattern answers one question: how dark is the fur here, 0 to 1?
  const patterns={
    solid:(q,x,y,z,r)=>.90+.10*(r-.5),
    tuxedo(q,x,y,z,r,zn,[u,w,d]){
      const j=(r-.5)*7+6*wave(x*1.6,y*1.6,z*1.6),a=Math.abs(x)
      const bib=ss(26+j,14+j,a-.10*(190-y))*ss(128,150,z+j)*ss(228,216,y)*(zn===2||zn===1?1:0),belly=ss(92+j,80+j,y)*ss(48,34,a)*(zn===2?1:0),sock=zn===3?ss(z>60?66:48,z>60?54:38,y+j*.6):0
      const nose=(zn<2?1:0)*Math.max(ss(.60,.44,Math.abs(u)+.05*j/7)*ss(-.20,-.42,w-.02*j)*ss(-.95,-.6,d),ss(.15,.07,Math.abs(u)+.02*j/7+.16*Math.max(0,w))*ss(.95,.55,w)*ss(-.3,-.05,d)),chin=(zn<2?1:0)*ss(-.85,-1.05,w-.02*j)
      return lerp(.95+.05*(r-.5),0,clamp(Math.max(bib,belly,sock,nose,chin)))
    },
    tabby(q,x,y,z,r,zn,[u,w,d]){
      const a=Math.abs(x),n=wave(x,y,z);let line
      if(zn===4)line=ss(.1,.75,Math.sin(z*.135+.6*n))
      else if(zn===3)line=.85*ss(.25,.85,Math.sin(y*.21+1.1*n))
      else if(zn<2&&d>-1.6)line=Math.max(ss(.25,.8,Math.cos(u*11+.5*n))*ss(.35,.6,w)*ss(1.05,.8,Math.abs(u)),.8*ss(.45,.9,Math.sin(w*9+Math.abs(u)*2.4))*ss(.85,1.05,Math.abs(u))*ss(.25,.05,w))
      else line=Math.max(ss(.15,.75,Math.sin(z*.105+y*.030+1.5*n))*ss(66,100,y),ss(16,7,a)*ss(170,185,y))
      const under=Math.max(ss(96,74,y)*(zn===2?1:0),zn<2?ss(-.62,-.85,w):0,.6*ss(26,12,a-.1*(190-y))*ss(130,155,z)*(zn===2?1:0))
      return clamp(lerp(.40+.62*line*(1-.3*r),.06,.85*under))
    }
  }
  function paint(s,to){
    const c=s.coat,fresh=ramp(c.light,c.dark),kind=patterns[c.kind],now=sampler({...start,...s.mask,sideFrom:start.sideFrom,sideTo:[start.sideTo[0]-s.mask.reach,start.sideTo[1]]}),D=out.traits
    const same=!kind&&deep.every(k=>s.mask[k]===start[k])&&!s.mask.reach&&s.mask.width===1,sock=c.sock,plainEnds=c.points===1&&!sock,untouched=same&&plainEnds&&c.light===browns[0]&&c.dark===browns[4]&&!c.fade
    const legTone=(t,y,z)=>{
      t*=c.points
      if(!sock)return t
      const [hi,lo]=z>20?[134,102]:[115,89],a=ss(hi,lo,y),b=ss(hi+sock,lo+sock,y)
      return b>a?lerp(t,.92*c.points,(b-a)/(1-a+1e-6)):lerp(t,.22,a>0?1-b/a:0)
    }
    const spot=[0,0,0]
    const dye=(o,D,k,t0,t1,byte)=>{
      const a=3*Math.round(clamp(t0)*256),b=3*Math.round(clamp(t1)*256)
      // A new pattern keeps the light and shade of the old hair, not its brown.
      const even=kind?(o[k]+o[k+1]+o[k+2])/(plain[a]+plain[a+1]+plain[a+2]):0
      for(let h=0;h<3;h++){const v=even?fresh[b+h]*even:o[k+h]*fresh[b+h]/plain[a+h];D[k+h]=byte?Math.min(255,v):Math.min(1,v)}
    }
    if(untouched){for(let i=0;i<to;i++){const h=24*i;for(const k of [8,9,10,12,13,14])D[h+k]=hairs[h+k]}out.col.set(col)}
    else{
      for(let i=0;i<to;i++){
        const o=9*i,h=24*i,z=zone[i];if(z===5)continue
        let t0=first[i]/255,t1=last[i]/255;const a0=t0,a1=t1,f=face[i]/255
        if(kind){
          const r=hairs[h+15]/255;spot[0]=(hair[o+3]-E[0])/I;spot[1]=(hair[o+4]-E[1])/I;spot[2]=(hair[o+5]-E[2])/I
          const e=ear[i]>110,q=kind(0,hair[o+3],hair[o+4],hair[o+5],r,z,spot);t0=e&&c.kind!=='solid'?lerp(q,.8,.6):q;t1=t0*.97
        }else{
          if(!same&&f>.01){t0+=(now(...place(hair,o+3))-mid0[i])*f;t1+=(now(...place(hair,o+6))-tip0[i])*f}
          if(!plainEnds){if(z===3){t0=legTone(t0,hair[o+1],hair[o+2]);t1=legTone(t1,hair[o+1],hair[o+2])}else if(z===4){t0*=c.points;t1*=c.points}else if(ear[i]>4){const k=lerp(1,c.points,ear[i]/255);t0*=k;t1*=k}}
        }
        t0*=1-c.fade;t1*=1-c.fade
        dye(hairs,D,h+8,a0,t0,true);dye(hairs,D,h+12,a1,t1,true)
      }
      for(let i=0;i<points;i++){
        const k=3*i;if(leather[i]>128||pointZone[i]===5)continue
        const a=ptone[i]/255;let t=a
        if(kind){for(let h=0;h<3;h++)spot[h]=(skin[k+h]-E[h])/I;t=kind(0,skin[k],skin[k+1],skin[k+2],.5,pointZone[i],spot);if(pointEar[i]>110&&c.kind!=='solid')t=lerp(t,.8,.6)}
        else{
          if(!same&&pointFace[i]>2)t+=(now(...place(skin,k))-pt0[i])*pointFace[i]/255
          if(!plainEnds){if(pointZone[i]===3)t=legTone(t,skin[k+1],skin[k+2]);else if(pointZone[i]===4)t*=c.points;else t*=lerp(1,c.points,pointEar[i]/255)}
        }
        dye(col,out.col,k,a,t*(1-c.fade),false)
      }
    }
    if(kind||c.fade||c.light!==browns[0])for(let i=0;i<points;i++)if(pointLip[i]>8){const lip=rgb(s.nose).map(v=>.72*v+.03);for(let h=0;h<3;h++)out.col[3*i+h]=lerp(out.col[3*i+h],lip[h],pointLip[i]/255)}
    // A closed lid wears the fur that grows round it. Wick's own was set by hand.
    lidOf=openings.c.map((_,e)=>{
      if(!kind&&!c.fade&&c.light===browns[0]&&c.dark===browns[4])return null
      const q=man.eyes.c[e],sum=[0,0,0];let n=0;for(let i=0;i<points;i++)if(pointFace[i]>120&&pointZone[i]<2&&leather[i]<9&&Math.hypot(pos[3*i]-q[0],pos[3*i+1]-q[1],pos[3*i+2]-q[2])<man.eyes.r*1.7){n++;for(let h=0;h<3;h++)sum[h]+=out.col[3*i+h]}
      return sum.map(v=>.95*v/Math.max(n,1))
    })
    const nose=rgb(s.nose),old=[.012,.007,.005].map(v=>v**(1/2.2))
    for(let i=0;i<points;i++)if(leather[i]>128)for(let h=0;h<3;h++)out.col[3*i+h]=Math.min(1,col[3*i+h]*nose[h]/old[h])
    const lum=t=>.35*t[0]+.5*t[1]+.15*t[2],[red,g0,b0]=rgb(s.scarf),L=lum([.62,.09,.09])
    for(let i=0;i<out.cloth.length;i+=11){
      const [r,g,b]=[more.cloth[i+6],more.cloth[i+7],more.cloth[i+8]];if(r<2.2*g)continue
      const k=lum([r,g,b])/L;out.cloth[i+6]=clamp(red*k);out.cloth[i+7]=clamp(g0*k);out.cloth[i+8]=clamp(b0*k)
    }
    out.tinted=to
  }
  function look(s){out.eyes=openings.c.map((c,k)=>eyeball({c,n:openings.n[k],r:openings.r},rgb(s.eyes.iris),k,s.eyes,{folds:[0,.06,.16,.4,.7,1],...lidOf[k]&&{lid:lidOf[k]}}));for(const e of out.eyes)e.close(0,s.eyes)}
  // The scarf keeps its shape and moves as one ring. On a full mane it lies where
  // it was made to. With less fur it slides up to the narrow of the neck and
  // closes there, on the skin and the fur that is left. Its ribbons go along.
  // A kitten wears it lower and looser: its big head would hide it in a walk.
  const C=more.cloth,rings=C.length/11,local=(x,y,z)=>{y-=centre[1];z+=14-centre[2];return [x-centre[0],cp*y-sp*z,sp*y+cp*z]}
  const lie=Array.from({length:rings},(_,i)=>local(C[11*i],C[11*i+1],C[11*i+2])),throat=[];let ring={centre,scale:man.scarf.scale}
  for(let i=0;i<points;i++)if(pointZone[i]<3){const [x,up,o]=local(skin[3*i],skin[3*i+1],skin[3*i+2]);if(Math.abs(up)<60&&Math.hypot(x,o)<105)throat.push(i)}
  const edge=(l,q)=>{l.sort((a,b)=>a-b);return l[Math.round(q*(l.length-1))]},extent=(l,q)=>{const x=l.map(v=>v[0]),o=l.map(v=>v[2]);return [edge(x,q),edge(x,1-q),edge(o,q),edge(o,1-q)]}
  const neckAt=(l,level)=>extent(l.filter(v=>Math.abs(v[1]-level)<9),.03),stands=k=>throat.map(i=>local(skin[3*i]+k*move[3*i],skin[3*i+1]+k*move[3*i+1],skin[3*i+2]+k*move[3*i+2]))
  // The inside of the ring, on its four sides.
  const inside=(()=>{const near=(a,b,h,far)=>edge(lie.filter(v=>Math.abs(v[1])<22&&Math.hypot(v[0],v[2])<90&&Math.abs(v[h?0:2])<14&&Math.sign(v[h?2:0])===far).map(v=>Math.abs(v[h?2:0])),.06)*far;return [near(0,0,0,-1),near(0,0,0,1),near(0,0,1,-1),near(0,0,1,1)]})()
  const plainNeck=neckAt(stands(0),0)
  function hug(young){
    let fur=0,lift=0;const l=stands(1),body=[0,0,0];for(const i of throat){fur+=scale[i]/throat.length;for(let h=0;h<3;h++)body[h]+=move[3*i+h]/throat.length}const l0=stands(0);l.forEach((v,n)=>{lift+=(v[1]-l0[n][1])/l.length})
    const slide=lift+20*(1-Math.min(1,fur))*(1-1.2*young),g=neckAt(l,slide),t=inside.map((v,k)=>g[k]+(v-plainNeck[k])*Math.min(fur,1.35)+(fur<1?(k%2?1:-1)*lerp(1.5,14,young)*(1-fur):0))
    const fx=clamp((t[1]-t[0])/(inside[1]-inside[0]),.45,1.7),fz=clamp((t[3]-t[2])/(inside[3]-inside[2]),.45,1.7),dx=(t[0]+t[1]-fx*(inside[0]+inside[1]))/2,dz=(t[2]+t[3]-fz*(inside[2]+inside[3]))/2,to=[dx,cp*slide+sp*dz,cp*dz-sp*slide],w=80
    ring={centre:centre.map((v,h)=>v+to[h]),scale:man.scarf.scale.map((v,h)=>v*[fx,1,fz][h])}
    // The loose ends hang on the body, so they follow the ring only near the knot.
    for(let i=0;i<rings;i++){const [x,up,o]=lie[i],a=(fx-1)*clamp(x,-w,w),b=(fz-1)*clamp(o,-w,w),q=[to[0]+a,to[1]+sp*b,to[2]+cp*b],free=ss(28,110,Math.hypot(Math.max(0,Math.abs(up)-16),Math.max(0,Math.hypot(x,o)-72)));for(let h=0;h<3;h++)out.clothMove[3*i+h]=lerp(q[h],body[h],free)}
    out.neck={fur,slide,fx,fz,inside,plainNeck,t}
  }
  // Copied with their getters: these three change with every shape.
  return Object.defineProperties(out,Object.getOwnPropertyDescriptors({
    shape,comb,paint,look,
    get earRoots(){return earFoot.map(l=>[0,1,2].map(h=>l.reduce((t,i)=>t+out.pos[3*i+h],0)/l.length))},
    get openings(){return openings},get bones(){return bones},get mouth(){return mouth},nape,get napeAt(){return nape.map(i=>[0,1,2].map(h=>out.pos[3*i+h]))},get napeShift(){return [0,1,2].map(h=>move[3*nape[1]+h])},
    size:s=>lerp(1,kit.young.size,s.age),
    // The same arrays, in the file the game already reads.
    pack(s){
      shape(s);comb(s,count);paint(s,count);look(s)
      const bin=new Uint8Array(raw.slice(0)),put=(k,x)=>bin.set(new Uint8Array(x.buffer,x.byteOffset,x.byteLength),man.arrays[k].offset)
      put('hair',out.stations);put('hairs',out.traits);put('pos',out.pos);put('col',out.col)
      const {top,low,arch,slant,cup,pupil,slit,gaze,iris}=s.eyes,f=s.fur,{turn,flat,prick}=s.mood
      // The game takes fewer faces, over the same points: the coat hides the rest.
      const arrays={...man.arrays,quad:{...man.arrays.quad,length:more.thin.length},mat:{...man.arrays.mat,length:more.thinMat.length}};bin.set(new Uint8Array(more.thin.buffer,more.thin.byteOffset,more.thin.byteLength),arrays.quad.offset);bin.set(new Uint8Array(Uint32Array.from(more.thinMat).buffer),arrays.mat.offset)
      return {bin,json:{...man,arrays,mouth,studio:s,bones,ears:{turn,flat,prick,roots:this.earRoots},scarf:{...man.scarf,...ring},eyes:{...man.eyes,...openings},lids:{top,low,arch,slant,cup},look:{...man.look,pupil,slit,gaze,iris:rgb(iris),root:f.root,tip:f.tip,shine:f.shine,spread:f.thick}}}
    }
  }))
}
