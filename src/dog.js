// The dog behind the page, with the same handles as the cat in cat.js. He is
// the game's own dog (data/dog) with the measured moves of every slider
// (data/pup). His two drawn shapes, standing and sitting, keep their places
// relative to each other whatever the sliders do.
import {read,clamp,lerp,rgb,ss,bright,eyeball} from './cat.js'
import {earFold} from './pup.js'
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)}
export const leather='#2b2422'
// A hair keeps how long it was cut in a spare byte, 64 for as he was made.
const longest=255/64
const wave=(x,y,z)=>.5*Math.sin(x*.071+y*.053+1.3)+.3*Math.sin(y*.093-z*.062+x*.04)+.2*Math.sin(z*.127+x*.1+2.1)
const spot=(a,b,c)=>{const v=Math.sin(a*41.3+b*289.1+c*113.7)*43758.5;return v-Math.floor(v)}

// ---- markings. Every pattern answers how much deep, cream and dark lies over
// the tan at a place on the resting dog: x, up, forward, 240 at the withers.
const patterns={
  solid:(x,y,z,r,zn,up)=>[.30*ss(.1,.9,up)+(zn===6?.45:0)+.12*(r-.5),zn===4?.10:.16*ss(-.2,-.9,up),0],
  // Black over tan: eyebrows, cheeks, two chest patches, lower legs, under the tail.
  tan(x,y,z,r,zn,up){
    const a=Math.abs(x),j=(r-.5)*5+3*wave(x*1.6,y*1.6,z*1.6);let t=0
    if(zn<2){const brow=ss(7,4.6,Math.hypot(a-15,(y-305)*1.15,(z-204)*.5)+.3*j),jaw=ss(270,262,y+.35*j+.35*Math.max(0,z-204)-(a<8?.6*(8-a):0))*ss(158,170,z+j);t=Math.max(brow,jaw)}
    else if(zn===3)t=z>0?ss(104,84,y+j)*(z>122&&y>50?.75:1):ss(100,78,y+j+.35*Math.max(0,-112-z))
    else if(zn===4)t=.8*ss(-.25,-.7,up)
    else t=Math.max(ss(10,6,Math.hypot((a-17)*.8,(y-176)*.55)+.4*j)*ss(118,130,z),.8*ss(-.55,-.9,up)*ss(40,24,a)*(z<60?1:0))
    return [.5*(1-t)+.25*t,.10*t,1-t]
  },
  // Coloured patches on white: over the eyes and ears, one on the back, one at the tail.
  pied(x,y,z,r,zn,up){
    const a=Math.abs(x),j=(r-.5)*5+7*wave(x*1.3+2,y*1.3,z*1.3);let t=0
    if(zn===6)t=1
    else if(zn<2)t=ss(5+.6*j,11+.6*j,a+.10*(y-290))*ss(262,272,y+.6*j)*ss(219,207,z+.5*j)
    else if(zn===4)t=ss(-150,-168,z-j)>.5&&z>-205?1:z>-150?.9:0
    else if(zn===2)t=Math.max(ss(1.05,.95,Math.hypot((z+6)/44,(y-222)/46,(x-16)/52)+.03*j),ss(1.05,.95,Math.hypot((z+112)/36,(y-206)/38,(x+10)/54)+.03*j),.0)
    return [.35*ss(0,.9,up)*t,1-t,0]
  },
  // A hound's three colours: a black saddle, tan at its edges and on the head,
  // white below, on the muzzle, up the middle of the face and at the tail's end.
  hound(x,y,z,r,zn,up){
    const a=Math.abs(x),j=(r-.5)*6+5*wave(x*1.4+1,y*1.4,z*1.4);let white=0,dark=0
    if(zn===6)return [.55,0,0]
    if(zn<2){white=Math.max(ss(213,221,z+.35*j+.25*(280-y)*(y<280?1:0)),ss(6.5,3.5,a+.25*j)*ss(330,318,y),ss(262,252,y+.4*j));return [.25*ss(.1,.9,up),white,0]}
    if(zn===3)return [0,ss(150,126,y+j),0]
    if(zn===4){white=ss(-196,-206,z+.6*j);return [.3,white,ss(-150,-164,z-j)*(1-white)*.9]}
    dark=ss(184,197,y+j-.10*Math.abs(z+25))*ss(76,58,z+.8*j)*ss(-126,-108,z+j);white=Math.max(ss(164,152,y+j)*ss(-96,-78,z+j),ss(122,134,z+j)*ss(232,214,y+j),ss(150,136,y+j));return [.35*ss(0,.9,up),white*(1-dark),dark]
  },
  // Dark above and pale below, with a pale face under a dark cap.
  husky(x,y,z,r,zn,up){
    const a=Math.abs(x),j=(r-.5)*7+4*wave(x*1.7,y*1.7,z*1.7);let k=0
    if(zn===6)k=1
    else if(zn<2){const cap=ss(300,308,y+.5*j-.25*Math.max(0,a-14)),line=ss(5.5,2.5,a+.3*j)*ss(272,280,y)*ss(232,214,z),mask=ss(10,16,a+.3*j)*ss(286,294,y+.4*j)*ss(214,196,z)*.9,back=ss(176,160,z+.6*j)*ss(256,272,y+.5*j);k=Math.max(cap*(1-ss(6,3.5,Math.hypot(a-15,(y-304)*1.2,(z-203)*.5))),line*.85,mask*.55,back)}
    else if(zn===3)k=0
    else if(zn===4)k=ss(-.2,.35,up+.03*j)
    else k=ss(182,202,y+j+(z>70?.35*(z-70):0)-(z<-70?.10*(-70-z):0))*ss(150,132,z-.5*(y-200))
    return [.5*k,1-k,k*(r<.22?.62:.92)]
  },
  // A shepherd's saddle: black over the back and down the sides, tan below.
  saddle(x,y,z,r,zn,up){
    const a=Math.abs(x),j=(r-.5)*16+8*wave(x*1.3+3,y*1.3,z*1.3);let dark=0,pale=0
    if(zn===6)dark=.5*ss(300,345,y)
    else if(zn<2){dark=Math.max(ss(207,226,z+.4*j)*ss(292,270,y+.2*j),.28*ss(8,3,a+.2*j)*ss(276,292,y)*ss(238,212,z));pale=.55*ss(284,268,y+.4*j)*ss(206,190,z)}
    else if(zn===3){dark=0;pale=.25*ss(80,40,y)}
    else if(zn===4)dark=ss(-.35,.25,up+.02*j)
    else{dark=ss(170,192,y+j-(z>60?.25*(z-60):0))*ss(-138,-118,z+.6*j)*ss(132,112,z-.35*(y-200)+.5*j);pale=.6*ss(-.3,-.8,up)}
    return [.35*ss(0,.9,up),pale*(1-dark),dark*(r<.10?.6:.97)]
  },
  // Tiger stripes, down from the spine, with a dark muzzle.
  brindle(x,y,z,r,zn,up){
    const a=Math.abs(x),n=wave(x*1.2,y*1.2,z*1.2),m=wave(x*2.1+5,y*2.1,z*2.1),line=Math.sin((zn===3?y*.62+.12*z:zn<2?(z+.7*y)*.55:(z-.30*Math.abs(y-215))*.62)+4.6*n+2.2*m+1.7*Math.sign(x)),k=(zn<2?.42:.80)*ss(.0,.75,line+(r-.5)*1.1)*ss(-.62,.15,n+1.1*m+.25),nose=zn<2?ss(30,12,Math.hypot(a*.9,y-264,(z-228)*.8)+4*(r-.5)):0,chest=zn===2?ss(20,10,Math.hypot(a,(y-172)*.6)+5*(r-.5))*ss(116,128,z):0
    return [.45+.3*up,.9*chest,Math.max(nose*.95,k*(1-chest)*(zn===2?ss(-.75,-.3,up):1))]
  },
  // Round dark spots on white, smaller on the legs and the face.
  spotted(x,y,z,r,zn,up){
    const cell=zn===2?21:zn===4?17:14,j=(r-.5)*1.6+1.1*wave(x*3,y*3,z*3);let near=9
    const [u,v,w]=[x/cell+40,y/cell+40,z/cell+40],[a,b,c]=[u,v,w].map(Math.floor)
    for(let i=-1;i<2;i++)for(let k=-1;k<2;k++)for(let l=-1;l<2;l++){const A=a+i,B=b+k,C=c+l,s=spot(A,B,C);if(s<.52)continue;const d=Math.hypot(u-A-.2-.6*spot(B,C,A),v-B-.2-.6*spot(C,A,B),w-C-.2-.6*spot(A,C,B))*cell-cell*(.17+.24*(s-.52)/.48);near=Math.min(near,d)}
    const k=Math.max(ss(1.1,-.5,near+j),zn===6?ss(300,322,y+6*j):0);return [0,1-k,k]
  }
}

export async function openDog(folder,tell){
  const seen={},heard=n=>(got,all)=>{seen[n]=[got,all];const v=Object.values(seen);if(v.length>1)tell?.(v.reduce((t,q)=>t+q[0],0)/v.reduce((t,q)=>t+q[1],0))}
  const [{man,a:base,raw},{man:kit,a:more}]=await Promise.all([read(folder,'dog',heard('dog')),read(folder,'pup',heard('pup'))])
  // The page draws a finer skin than the game. The game's own points come first and get every change too.
  const both=k=>{const a=base[k],b=more['fine:'+k],c=new a.constructor(a.length+b.length);c.set(a);c.set(b,a.length);return c}
  const [pos,nrm,fold,foldNrm,col,shade,bare,joint,weight]=['pos','nrm','fold','foldNrm','col','shade','bare','joint','weight'].map(both),{hair,hairs}=base,{quad}=more,points=pos.length/3,own=base.pos.length/3,count=hair.length/9
  const {near,nearWeight,zone,pointZone,inner,pointInner,pointNose,pointLips,pointRim,pointEar,mix,pointMix}=more,L=man.look,first=kit.colours
  const lidOf=[],ruff=new Float32Array(points),feather=new Float32Array(points),limb=new Float32Array(points),limbAt=man.joints.map(n=>/^(thigh|shin|arm|fore|foot|hand)[LR]$/.test(n)),neckAt=['neck1','neck2','chest'].map(n=>man.joints.indexOf(n))
  for(let i=0;i<points;i++){
    if(pointZone[i]!==2&&pointZone[i]!==3)continue
    for(let k=0;k<4;k++)if(limbAt[joint[4*i+k]])limb[i]+=weight[4*i+k]/255
    const [,y,z]=pos.subarray(3*i,3*i+3),nx=nrm[3*i],ny=nrm[3*i+1],nz=nrm[3*i+2]
    if(pointZone[i]===2)for(let k=0;k<4;k++){const n=neckAt.indexOf(joint[4*i+k]);if(n>=0)ruff[i]+=weight[4*i+k]/255*(n===2?.6*ss(80,120,z):1)}
    // The long hair of a setter: belly, breeches, the back of each leg.
    feather[i]=pointZone[i]===2?Math.max(ss(-.35,-.8,ny)*ss(-60,-30,z)*ss(130,100,z),ss(-60,-92,z)*ss(-.05,-.6,nz)*ss(205,180,y)):ss(-.15,-.75,nz)*ss(30,54,y)*ss(.9,.6,Math.abs(nx))
  }
  const links=[];for(let q=0;q<quad.length;q+=4)for(let j=0;j<4;j++){const a=quad[q+j],b=quad[q+(j+1)%4];if(a!==b)links.push(a,b)}
  const pairs=Uint32Array.from(links),degree=new Float32Array(points);for(const p of pairs)degree[p]++
  const out={
    animal:'dog',man,kit,count,points,quad,nrm:Float32Array.from(nrm),shade:Float32Array.from(shade),leather:new Uint8Array(points),wet:Uint8Array.from(pointZone,(v,i)=>v===5||pointNose[i]>150?255:0),traits:Uint8Array.from(hairs),pj:Float32Array.from(joint),pw:Float32Array.from(weight,v=>v/255),
    stations:Float32Array.from(hair),pos:Float32Array.from(pos),col:Float32Array.from(col),cloth:new Float32Array(0),clothMove:new Float32Array(0),eyes:null,ready:0,tinted:0,under:1,room:1,skinTint:null,
    // He has no third shape. The renderer is told so with one that never comes on.
    shapes:{fold,foldNrm,hairFold:base.hairFold,limit:man.limit,rise:new Float32Array(3*points),riseNrm:nrm,hairRise:new Int16Array(12*count),riseLimit:0}
  }
  const move=new Float32Array(3*points),scale=new Float32Array(points).fill(1);Object.assign(out,{move,scale})
  let bones=man.bones,openings=man.eyes,folds=[null,null],asked=[]
  for(let i=0;i<count;i++)out.traits[24*i+22]=64
  // The standing ears, and which hairs are theirs.
  const cap=new Float32Array(3*points);out.cap=cap   // from every place on an ear to the skull under it
  const {earCap,earHair,earLine,earSide,earOpen,earPoint,earPos,earNrm}=more,earAt=new Int32Array(count).fill(-1);earHair.forEach((i,k)=>{earAt[i]=k})

  function blends(s){
    const list=[]
    for(const [k,{least,most,start:v0}] of Object.entries(kit.shapes)){
      const v=s.shape[k]??v0;if(Math.abs(v-v0)<1e-6)continue
      list.push(v<v0?[k+'-',(v0-v)/(v0-least)]:[k+'+',(v-v0)/(most-v0)])
    }
    if(s.age>0)list.push(['age+',s.age])
    return list
  }
  const headOf=s=>{const h=kit.shapes.head.start;return (s.shape.head+s.age*(kit.young.head-h))/h}
  function shape(s){
    const list=blends(s);move.fill(0)
    for(const [k,w] of list){const m=more['move:'+k],f=w*kit.moves[k].scale;for(let i=0;i<m.length;i++)move[i]+=m[i]*f}
    earPoint.forEach((i,k)=>{for(let h=0;h<3;h++)cap[3*i+h]=earCap[3*k+h]});for(const [k,w] of list){const m=more['cap:'+k],f=w*kit.moves[k].cap;earPoint.forEach((i,j)=>{for(let h=0;h<3;h++)cap[3*i+h]+=m[3*j+h]*f})}
    openings={c:man.eyes.c.map((q,i)=>q.map((x,h)=>x+list.reduce((t,[n,w])=>t+w*kit.moves[n].eyeC[i][h],0))),n:man.eyes.n.map(unit),r:man.eyes.r+list.reduce((t,[n,w])=>t+w*kit.moves[n].eyeR,0)}
    bones=Object.fromEntries(Object.entries(man.bones).map(([n,pq])=>{const i=kit.names.indexOf(n);return [n,pq.map((p,e)=>p.map((x,h)=>x+list.reduce((t,[m,w])=>t+w*kit.moves[m][e?'tails':'heads'][i][h],0)))]}))
    const f=s.fur,young=s.age,byZone=[f.face,f.head*lerp(1,.9,young),f.body*lerp(1,.8,young),f.legs*lerp(1,.9,young),f.tail*lerp(1,.62,young),1,f.ears,1]
    for(let i=0;i<points;i++)scale[i]=byZone[pointZone[i]]
    const stubby=.62*ss(.75,.2,lerp(s.shape.legs,.58,young))   // short legs would wear the thigh's fur like trousers
    const next=new Float32Array(points)
    for(let n=0;n<4;n++){next.fill(0);for(let i=0;i<pairs.length;i+=2){next[pairs[i]]+=scale[pairs[i+1]];next[pairs[i+1]]+=scale[pairs[i]]}for(let i=0;i<points;i++)if(degree[i])scale[i]=.4*scale[i]+.6*next[i]/degree[i]}
    for(let i=0;i<points;i++)scale[i]=Math.min(longest,scale[i]*(1+(f.ruff*lerp(1,.8,young)-1)*ruff[i])*(1+f.feather*2.2*feather[i])*(1-stubby*limb[i]*ss(34,60,pos[3*i+1])*ss(165,120,pos[3*i+1])))
    for(let i=0;i<3*points;i++)out.pos[i]=pos[i]+move[i]
    // ---- the ears: put up straight, moved, and folded again as they are asked to be
    const {left,right,at,out:wide,soft,side:yaw,flat=0}=s.fold,ear=headOf(s)*lerp(s.shape.ears,.94,s.age),line=kit.fold.c.map((v,h)=>v+list.reduce((t,[n,w])=>t+w*kit.moves[n].fold[h],0))
    asked=[left,right].map((turn,k)=>{const side=k?-1:1,up=unit([.20*side,1,.18]);return {side,root:bones[k?'ear1R':'ear1L'][0],c:[side*line[0],line[1],line[2]].map((v,h)=>v+up[h]*at*ear),over:kit.fold.over*soft*ear,turn,out:wide,yaw,flat}});folds=asked.map(earFold)
    out.nrm.set(nrm);const F=new Float64Array(9),to=[0,0,0]
    earPoint.forEach((i,k)=>{
      const p=[0,1,2].map(h=>earPos[3*k+h]+move[3*i+h]),n=earNrm.subarray(3*k,3*k+3),g=folds[p[0]<0?1:0]
      if(g)g(p,pointEar[i]/255,to,F,cap.subarray(3*i,3*i+3));else{to[0]=p[0];to[1]=p[1];to[2]=p[2];F.fill(0);F[0]=F[4]=F[8]=1}
      for(let h=0;h<3;h++){out.pos[3*i+h]=to[h];out.nrm[3*i+h]=F[3*h]*n[0]+F[3*h+1]*n[1]+F[3*h+2]*n[2]}
    })
  }
  const flat9=new Float64Array(9),tip=[0,0,0],foot=[0,0,0]
  function comb(s,to){
    const S=out.stations,D=out.traits,lift=s.fur.fluff,floppy=s.fold.flat??0
    for(let i=0;i<to;i++){
      const o=9*i,n=3*i,h=24*i,z=zone[i],w0=nearWeight[n]/255,w1=nearWeight[n+1]/255,w2=nearWeight[n+2]/255,p0=near[n],p1=near[n+1],p2=near[n+2],k=earAt[i],H=k<0?hair:earLine,b=k<0?o:9*k,e0=k<0?0:(w0*pointEar[p0]+w1*pointEar[p1]+w2*pointEar[p2])/255
      // Where a floppy ear bends, long hair would stand up off the fold.
      const l=z===5?1:(w0*scale[p0]+w1*scale[p1]+w2*scale[p2])*(1-.45*floppy*ss(.04,.2,e0)*ss(.75,.45,e0)),ax=H[b]+w0*move[3*p0]+w1*move[3*p1]+w2*move[3*p2],ay=H[b+1]+w0*move[3*p0+1]+w1*move[3*p1+1]+w2*move[3*p2+1],az=H[b+2]+w0*move[3*p0+2]+w1*move[3*p1+2]+w2*move[3*p2+2]
      let bx=(H[b+3]-H[b])*l,by=(H[b+4]-H[b+1])*l,bz=(H[b+5]-H[b+2])*l,cx=(H[b+6]-H[b])*l,cy=(H[b+7]-H[b+1])*l,cz=(H[b+8]-H[b+2])*l,AX=ax,AY=ay,AZ=az
      const sx=k<0?hairs[h+16]:earSide[3*k],sy=k<0?hairs[h+17]:earSide[3*k+1],sz=k<0?hairs[h+18]:earSide[3*k+2],nx=sx/127.5-1,ny=sy/127.5-1,nz=sz/127.5-1
      if(lift&&z!==5){
        const q=(hairs[h+15]/255*.7+.65)*lift,turn=(x,y,z,f)=>{const L=Math.sqrt(x*x+y*y+z*z)||1,X=x+nx*L*f,Y=y+ny*L*f,Z=z+nz*L*f,k=L/(Math.sqrt(X*X+Y*Y+Z*Z)||1);return [X*k,Y*k,Z*k]}
        ;[bx,by,bz]=turn(bx,by,bz,q*.6);[cx,cy,cz]=turn(cx,cy,cz,q)
      }
      if(k>=0){
        const right=ax<0,g=folds[right?1:0],F=flat9,much=Math.min(1,(right?s.fold.right:s.fold.left)/kit.fold.turn)
        if(g){
          for(let c=0;c<3;c++)foot[c]=w0*cap[3*p0+c]+w1*cap[3*p1+c]+w2*cap[3*p2+c];g([ax,ay,az],e0,tip,F,foot);[AX,AY,AZ]=tip
          const go=(x,y,z)=>[F[0]*x+F[1]*y+F[2]*z,F[3]*x+F[4]*y+F[5]*z,F[6]*x+F[7]*y+F[8]*z];[bx,by,bz]=go(bx,by,bz);[cx,cy,cz]=go(cx,cy,cz);const e=go(nx,ny,nz);for(let c=0;c<3;c++)D[h+16+c]=clamp(Math.round(127.5*(e[c]+1)),0,255)
        }else{D[h+16]=sx;D[h+17]=sy;D[h+18]=sz}
        // His left ear was drawn folded and his right one up. Either knows its own shade, the other is guessed.
        for(let c=0;c<3;c++)D[h+19+c]=right?earOpen[3*k+c]*(1-.18*much):lerp(earOpen[3*k+c],hairs[h+19+c],much)
      }
      S[o]=AX;S[o+1]=AY;S[o+2]=AZ;S[o+3]=AX+bx;S[o+4]=Math.max(Math.min(.3,hair[o+4]),AY+by);S[o+5]=AZ+bz;S[o+6]=AX+cx;S[o+7]=Math.max(Math.min(.3,hair[o+7]),AY+cy);S[o+8]=AZ+cz;D[h+22]=Math.min(255,Math.round(64*l))
    }
    out.ready=to
  }

  // ---- colour: four dyes, laid over each other as marks.py does
  const layers=c=>[c.tan,c.deep,c.cream,c.dark].map(rgb),before=layers(first),blend=(L4,w,to)=>{for(let h=0;h<3;h++)to[h]=lerp(lerp(lerp(L4[0][h],L4[1][h],w[0]),L4[2][h],w[1]),L4[3][h],w[2])}
  const was=[0,0,0],now=[0,0,0]
  // A small change tints what is there. A new coat keeps only its light and shade.
  const dye=(o,D,k,w0,w1,fresh,fade,top)=>{
    blend(before,w0,was);blend(fresh,w1,now);if(fade)for(let h=0;h<3;h++)now[h]=lerp(now[h],fresh[2][h],fade)
    const far=ss(.03,.30,Math.max(Math.abs(now[0]-was[0]),Math.abs(now[1]-was[1]),Math.abs(now[2]-was[2]))),even=clamp((o[k]+o[k+1]+o[k+2])/top/(was[0]+was[1]+was[2]),.35,1.9)**.8
    for(let h=0;h<3;h++)D[k+h]=Math.min(top,top*now[h]*lerp(o[k+h]/top/Math.max(was[h],.02),even,far))
  }
  const ups=new Float32Array(count);for(let i=0;i<count;i++)ups[i]=nrm[3*near[3*i]+1]
  const w0=[0,0,0],w1=[0,0,0]
  function paint(s,to){
    const c=s.coat,fresh=layers(c),kind=patterns[c.kind],D=out.traits,list=[]
    if(!kind)for(const [k,{least,most,start}] of Object.entries(kit.marks)){
      const v=s.marks[k]??start;if(Math.abs(v-start)<1e-6)continue
      const n=k+(v<start?'-':'+'),f=(v<start?(start-v)/(start-least):(v-start)/(most-start))/127;for(let h=0;h<3;h++){const m=more[`mark:${n}${h}`];if(m)list.push([m,h,f])}
    }
    const plainly=!kind&&!list.length&&!c.fade&&['tan','deep','cream','dark'].every(k=>c[k]===first[k])
    const hoary=['pied','husky','spotted'].includes(c.kind)?.72:c.kind==='solid'?.55*ss(.08,.35,bright(...fresh[0])):0
    if(plainly){for(let i=0;i<to;i++){const h=24*i;for(const k of [8,9,10,12,13,14])D[h+k]=hairs[h+k]}out.col.set(col)}
    else{
      const cup=(w,k)=>{w[1]=Math.max(w[1],.55*k);w[2]*=1-.7*k}   // the open face of an ear is pale
      for(let i=0;i<to;i++){
        if(zone[i]===5){const h=24*i;for(const k of [8,12])for(let c=0;c<3;c++)D[h+k+c]=lerp(hairs[h+k+c],235*fresh[2][c],hoary);continue}
        const o=9*i,h=24*i,n=3*i;for(let e=0;e<3;e++)w0[e]=w1[e]=mix[n+e]/255
        if(kind){const q=kind(hair[o+3],hair[o+4],hair[o+5],hairs[h+15]/255,zone[i],ups[i]);w1[0]=q[0];w1[1]=q[1];w1[2]=q[2];cup(w1,inner[i]/255)}
        else for(const [m,e,f] of list)w1[e]+=f*(m[near[n]]*nearWeight[n]+m[near[n+1]]*nearWeight[n+1]+m[near[n+2]]*nearWeight[n+2])/255
        for(let e=0;e<3;e++)w1[e]=clamp(w1[e])
        dye(hairs,D,h+8,w0,w1,fresh,c.fade,255);dye(hairs,D,h+12,w0,w1,fresh,c.fade,255)
      }
      for(let i=0;i<points;i++){
        const k=3*i,zn=pointZone[i],keep=zn===5||zn===7?1:Math.max(pointNose[i],pointLips[i],pointRim[i])/255   // so do the mouth and the claws
        if(keep>.98&&(zn===5||zn===7||pointNose[i]>5)){for(let h=0;h<3;h++)out.col[k+h]=col[k+h];continue}
        for(let e=0;e<3;e++)w0[e]=w1[e]=pointMix[k+e]/255
        if(kind){const q=kind(pos[k],pos[k+1],pos[k+2],.5,zn,nrm[k+1]);w1[0]=q[0];w1[1]=q[1];w1[2]=q[2];cup(w1,pointInner[i]/255)}else for(const [m,e,f] of list)w1[e]+=m[i]*f
        for(let e=0;e<3;e++)w1[e]=clamp(w1[e]);dye(col,out.col,k,w0,w1,fresh,c.fade,1);if(keep>.01)for(let h=0;h<3;h++)out.col[k+h]=lerp(out.col[k+h],Math.min(col[k+h],pointNose[i]>5?1:out.col[k+h]+.02),keep)
      }
    }
    if(s.nose!==leather){const nose=rgb(s.nose),old=rgb(leather);for(let i=0;i<points;i++)if(pointNose[i]>5)for(let h=0;h<3;h++)out.col[3*i+h]=lerp(out.col[3*i+h],Math.min(.95,nose[h]*Math.min(1.45,col[3*i+h]/old[h])),pointNose[i]/255)}
    // Under the coat the skin takes the brightness of the hair over it, as in the game.
    const T=out.col;out.skinTint??=new Float32Array(3*points);out.skinTint.set(T)
    for(let i=0;i<points;i++){const k=3*i,p=ss(L.seal,L.fur,.3*T[k]**2+.5*T[k+1]**2+.2*T[k+2]**2),b=1-bare[i];out.shade[i]=shade[i]*lerp(1,lerp(L.dark,L.under*out.room,p),b)}
    // A closed lid wears the fur that grows round it.
    man.eyes.c.forEach((q,k)=>{const sum=[0,0,0];let n=0;for(let i=0;i<points;i++)if(bare[i]<.5&&pointZone[i]<2&&Math.hypot(pos[3*i]-q[0],pos[3*i+1]-q[1],pos[3*i+2]-q[2])<16){n++;for(let h=0;h<3;h++)sum[h]+=T[3*i+h]*Math.sqrt(out.shade[i])}lidOf[k]=sum.map((v,h)=>lerp(Math.min(.98,.86*v/Math.max(n,1)),[.13,.10,.085][h],.40))})   // and is dark towards its edge
    out.tinted=to
  }
  const glass={black:L.black,glints:L.glints,brow:L.brow}
  function look(s){out.eyes=openings.c.map((c,k)=>eyeball({c,n:openings.n[k],r:openings.r},rgb(s.eyes.iris),k,s.eyes,{...glass,lid:lidOf[k],folds:[0,.06,.16,.4,.7,1]}));for(const e of out.eyes)e.close(0,s.eyes)}
  return Object.defineProperties(out,Object.getOwnPropertyDescriptors({
    shape,comb,paint,look,
    get openings(){return openings},get bones(){return bones},get earRoots(){return ['ear1L','ear1R'].map(n=>bones[n][0])},get ears(){return asked},
    size:s=>2*(s.size??1)*lerp(1,kit.young.size,s.age),
    // The same arrays, in the file the game already reads. Its hair knows no
    // cut length, so the seated shape is brought to that length here.
    pack(s){
      shape(s);comb(s,count);paint(s,count);look(s)
      const bin=new Uint8Array(raw.slice(0)),put=(k,x)=>bin.set(new Uint8Array(x.buffer,x.byteOffset,x.byteLength),man.arrays[k].offset),D=out.traits.slice(),F=Int16Array.from(base.hairFold)
      for(let i=0;i<count;i++){const l=D[24*i+22]/64;if(l!==1)for(let c=4;c<12;c++)if(c%4!==3)F[12*i+c]=clamp(F[12*i+c%4]+(F[12*i+c]-F[12*i+c%4])*l,-32767,32767);D[24*i+22]=hairs[24*i+22]}
      put('hairFold',F);put('hair',out.stations);put('hairs',D);for(const k of ['pos','nrm','col'])put(k,out[k].subarray(0,3*own))
      const {top,low,arch,slant,cup,pupil,slit,gaze,iris}=s.eyes,f=s.fur,{tail,back,turn}=s.mood
      return {bin,json:{...man,animal:'dog',studio:s,bones,mood:{tail,back,turn},eyes:openings,lids:{top,low,arch,slant,cup},look:{...L,lid:lidOf[0],pupil,slit,gaze,iris:rgb(iris),root:f.root,tip:f.tip,shine:f.shine,spread:f.thick}}}
    }
  }))
}
