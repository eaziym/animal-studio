// The rabbit behind the page, with the same handles as the cat in cat.js. He is
// the game's own rabbit (data/rabbit) with the measured moves of every slider
// (data/bun). His three drawn shapes, at rest, sitting and standing up, keep
// their places relative to each other whatever the sliders do.
import {read,clamp,lerp,rgb,hex,ss,bright,dyes,eyeball} from './cat.js'
import {mouthPlace} from './mouth.js'
import {hangingEar,sideOf,bent,draped} from './bend.js'
// His coat was lit to match his photographs in the lane. Paler fur needs less of
// that light, and fur with no brown in it needs no correction of its hue.
const Y=h=>bright(...rgb(h)),own=Y('#c4b5a3')
export const pale=s=>{const [r,,b]=rgb(s.coat.light);return {less:Math.min(1,own/Y(s.coat.light))**.62,warm:clamp((r-b)/Math.max(r,.01)/.16)}}
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)}
export const browns=['#c4b5a3','#9d8874','#776051','#523f35','#2a1f1a','#0d0808'],{ramp,plain,toneOf}=dyes([0,.2,.42,.6,.8,1],browns)
export const snout='#9c7065',split='#24100e'
export const pink=hex([.200,.100,.078].map(v=>v**(1/2.2)))
const wave=(x,y,z)=>.5*Math.sin(x*.071+y*.053+1.3)+.3*Math.sin(y*.093-z*.062+x*.04)+.2*Math.sin(z*.127+x*.1+2.1)
// A hair keeps how long it was cut in a spare byte, 64 for as he was made.
const longest=255/64

export async function openRabbit(folder,tell){
  const seen={},heard=n=>(got,all)=>{seen[n]=[got,all];const v=Object.values(seen);if(v.length>1)tell?.(v.reduce((t,q)=>t+q[0],0)/v.reduce((t,q)=>t+q[1],0))}
  const [{man,a:base,raw},{man:kit,a:more}]=await Promise.all([read(folder,'rabbit',heard('rabbit')),read(folder,'bun',heard('bun'))])
  const {pos,nrm,col,shade,bare,quad,joint,weight,hair,hairs}=base,points=pos.length/3,count=hair.length/9
  const {near,nearWeight,zone,pointZone,inner,pointInner,pointNose,pointSlit,pointLips,pointLip}=more,L=man.look
  const lidOf=[],eyeAt=man.eyes.c.map(c=>[c[0]+10*Math.sign(c[0]),c[1]+2,c[2]+3])

  // How dark each hair and each point is, and how much of the mane it carries.
  const first=new Uint8Array(count),last=new Uint8Array(count),ptone=new Uint8Array(points),mane=new Float32Array(points)
  for(let i=0;i<count;i++){const h=24*i;first[i]=255*toneOf(bright(hairs[h+8]/255,hairs[h+9]/255,hairs[h+10]/255));last[i]=255*toneOf(bright(hairs[h+12]/255,hairs[h+13]/255,hairs[h+14]/255))}
  for(let i=0;i<points;i++){
    const z=pos[3*i+2];ptone[i]=255*toneOf(bright(col[3*i],col[3*i+1],col[3*i+2]))
    // The mane grows round the back of the head, the cheeks and the throat.
    if(pointZone[i]<3)mane[i]=ss(8,40,z)*ss(116,92,z)
  }
  const links=[];for(let q=0;q<quad.length;q+=4)for(let j=0;j<4;j++){const a=quad[q+j],b=quad[q+(j+1)%4];if(a!==b)links.push(a,b)}
  const pairs=Uint32Array.from(links),degree=new Float32Array(points);for(const p of pairs)degree[p]++

  const out={
    animal:'rabbit',man,kit,count,points,quad,nrm:Float32Array.from(nrm),shade:Float32Array.from(shade),leather:new Uint8Array(points),wet:pointZone.map(v=>v===5?255:0),traits:Uint8Array.from(hairs),pj:Float32Array.from(joint),pw:Float32Array.from(weight,v=>v/255),
    stations:Float32Array.from(hair),pos:Float32Array.from(pos),col:Float32Array.from(col),cloth:new Float32Array(0),clothMove:new Float32Array(0),eyes:null,ready:0,tinted:0,
    under:1,room:1,skinTint:null,shapes:{fold:base.fold,foldNrm:base.foldNrm,hairFold:base.hairFold,limit:man.limit,rise:base.rise,riseNrm:base.riseNrm,hairRise:base.hairRise,riseLimit:man.riseLimit}
  }
  // How much of every point is left ear, and how much right ear.
  const names=man.joints,ears=['L','R'].map(k=>[names.indexOf('ear1'+k),names.indexOf('ear2'+k)]),share=(j,w,i,n)=>ears.map(e=>{let t=0,all=0;for(let k=0;k<4;k++){all+=w[n*i+k];if(e.includes(j[n*i+k]))t+=w[n*i+k]}return ss(.03,.40,t/(all||1))})
  const pointEar=new Float32Array(2*points),earHairs=[]
  for(let i=0;i<points;i++)pointEar.set(share(joint,weight,i,4),2*i)
  // The side of the head, down from the root of the ear.
  const skull=[...['head','jaw','chin'].map(n=>names.indexOf(n)),...ears.flat()],onHead=i=>{let t=0;for(let k=0;k<4;k++)if(skull.includes(joint[4*i+k]))t+=weight[4*i+k]/255;return t>.5&&pos[3*i+1]<153}
  let hung=null
  {const by=new Uint8Array(points);for(let i=0;i<points;i++)by[i]=pointEar[2*i]+pointEar[2*i+1]>0?1:0;for(const p of [1,2])for(let i=0;i<pairs.length;i+=2){if(by[pairs[i]]===p&&!by[pairs[i+1]])by[pairs[i+1]]=p+1;if(by[pairs[i+1]]===p&&!by[pairs[i]])by[pairs[i]]=p+1}
    for(let i=0;i<count;i++)if(zone[i]!==5&&(by[near[3*i]]||by[near[3*i+1]]||by[near[3*i+2]]))earHairs.push(i)}
  const isEar=new Uint8Array(count);for(const i of earHairs)isEar[i]=1
  // Where the mouth of a hanging ear is pinched shut, crown fur grows over it:
  // each of those places takes its colour from the nearest piece of the crown.
  const hairShut=new Float32Array(count)
  const crown=(()=>{let got;return ()=>{
    if(got)return got
    const near2=(list,at,n,x,y,z)=>{let best=0,far=1e9;for(const j of list){const d=(at[n*j]-x)**2+(at[n*j+1]-y)**2+(at[n*j+2]-z)**2;if(d<far){far=d;best=j}}return best}
    const place=(x,y,z)=>y>148&&z>58&&z<112&&Math.abs(x)<32,ps=[],hs=[],point=new Uint32Array(points),strand=new Uint32Array(count)
    for(let i=0;i<points;i++)if(pointZone[i]===1&&bare[i]<.3&&place(pos[3*i],pos[3*i+1],pos[3*i+2]))ps.push(i)
    for(let i=0;i<count&&hs.length<700;i++)if(zone[i]===1&&place(hair[9*i],hair[9*i+1],hair[9*i+2]))hs.push(i)
    for(let i=0;i<points;i++)if(pointEar[2*i]+pointEar[2*i+1]>0)point[i]=near2(ps,pos,3,pos[3*i],pos[3*i+1],pos[3*i+2])
    for(const i of earHairs)if(hair[9*i+1]<205)strand[i]=near2(hs,hair,9,hair[9*i],hair[9*i+1],hair[9*i+2])
    return got={point,strand}
  }})()
  const move=new Float32Array(3*points),scale=new Float32Array(points).fill(1);Object.assign(out,{move,scale})
  let bones=man.bones,openings=man.eyes,mouth=man.mouth
  for(let i=0;i<count;i++)out.traits[24*i+22]=64

  function blends(s){
    const list=[]
    for(const [k,{least,most,start:v0}] of Object.entries(kit.shapes)){
      const v=s.shape[k]??v0;if(Math.abs(v-v0)<1e-6)continue
      list.push(v<v0?[k+'-',(v0-v)/(v0-least)]:[k+'+',(v-v0)/(most-v0)])
    }
    if(s.age>0)list.push(['age+',s.age])
    return list
  }
  function shape(s){
    const list=blends(s);move.fill(0)
    for(const [k,w] of list){const m=more['move:'+k],f=w*kit.moves[k].scale;for(let i=0;i<m.length;i++)move[i]+=m[i]*f}
    openings={c:man.eyes.c.map((q,i)=>q.map((x,h)=>x+list.reduce((t,[n,w])=>t+w*kit.moves[n].eyeC[i][h],0))),n:man.eyes.n.map(unit),r:man.eyes.r+list.reduce((t,[n,w])=>t+w*kit.moves[n].eyeR,0)}
    bones=Object.fromEntries(Object.entries(man.bones).map(([n,pq])=>{const i=kit.names.indexOf(n);return [n,pq.map((p,e)=>p.map((x,h)=>x+list.reduce((t,[m,w])=>t+w*kit.moves[m][e?'tails':'heads'][i][h],0)))]}))
    mouth=mouthPlace(man,kit.moves,list,headSize())
    const f=s.fur,young=s.age,byZone=[f.face,f.head*lerp(1,.85,young),f.body*lerp(1,.75,young),f.legs*lerp(1,.85,young),f.tail*lerp(1,.8,young),1,f.ears],most=f.mane
    for(let i=0;i<points;i++)scale[i]=byZone[pointZone[i]]
    const next=new Float32Array(points)
    for(let n=0;n<9;n++){next.fill(0);for(let i=0;i<pairs.length;i+=2){next[pairs[i]]+=scale[pairs[i+1]];next[pairs[i+1]]+=scale[pairs[i]]}for(let i=0;i<points;i++)if(degree[i])scale[i]=.3*scale[i]+.7*next[i]/degree[i]}
    for(let i=0;i<points;i++)scale[i]=Math.min(longest,scale[i]*(1+(most-1)*mane[i]))
    for(let i=0;i<3*points;i++)out.pos[i]=pos[i]+move[i]
    const tables=hang(s);hung=tables[0]||tables[1]?draped({P:out.pos.slice(),normal:nrm,quad,pairs,ear:pointEar,tables,skull:headSize()}):null
    out.nrm.set(hung?hung.N:nrm);if(hung)out.pos.set(hung.Q);out.hung=hung;if(hung)hung.lines=tables.map(t=>t&&[...t.at])
  }
  // A hanging ear is bent, not swung: see bend.js. Its joints go where it goes.
  const span=b=>Math.hypot(...b[1].map((v,h)=>v-b[0][h])),headSize=()=>span(bones.head)/span(man.bones.head)
  function hang(s){
    const much=[s.mood.left,s.mood.right].map(v=>v??0);if(much.every(v=>v<.004))return [null,null]
    const head=sideOf(out.pos,onHead)
    return ['L','R'].map((k,e)=>{
      if(much[e]<.004)return null
      const one=bones['ear1'+k],two=bones['ear2'+k],t=hangingEar({root:one[0],tip:two[1],side:e?-1:1,amount:much[e],head})
      bones={...bones,['ear1'+k]:[one[0],bent(t,one[1])],['ear2'+k]:two.map(p=>bent(t,p))};return t
    })
  }
  // Records lie in random order, so the first part of them is a thinner coat.
  const crownLong=s=>7.5*Math.min(1.6,s.fur.head)*lerp(1,.7,s.age)   // of the fur over the root of a hanging ear
  const flat9=new Float64Array(9),shaded=new Uint8Array(count)
  function comb(s,to){
    const S=out.stations,D=out.traits,lift=s.fur.fluff,crown0=crownLong(s)
    for(let i=0;i<to;i++){
      const o=9*i,n=3*i,h=24*i,z=zone[i],w0=nearWeight[n]/255,w1=nearWeight[n+1]/255,w2=nearWeight[n+2]/255,p0=near[n],p1=near[n+1],p2=near[n+2]
      let l=z===5?1:w0*scale[p0]+w1*scale[p1]+w2*scale[p2]
      const ax=hair[o]+w0*move[3*p0]+w1*move[3*p1]+w2*move[3*p2],ay=hair[o+1]+w0*move[3*p0+1]+w1*move[3*p1+1]+w2*move[3*p2+1],az=hair[o+2]+w0*move[3*p0+2]+w1*move[3*p1+2]+w2*move[3*p2+2]
      let bx=(hair[o+3]-hair[o])*l,by=(hair[o+4]-hair[o+1])*l,bz=(hair[o+5]-hair[o+2])*l,cx=(hair[o+6]-hair[o])*l,cy=(hair[o+7]-hair[o+1])*l,cz=(hair[o+8]-hair[o+2])*l
      if(lift&&z!==5){
        const nx=hairs[h+16]/127.5-1,ny=hairs[h+17]/127.5-1,nz=hairs[h+18]/127.5-1,q=(hairs[h+15]/255*.7+.65)*lift
        const turn=(x,y,z,f)=>{const L=Math.sqrt(x*x+y*y+z*z)||1,X=x+nx*L*f,Y=y+ny*L*f,Z=z+nz*L*f,k=L/(Math.sqrt(X*X+Y*Y+Z*Z)||1);return [X*k,Y*k,Z*k]}
        ;[bx,by,bz]=turn(bx,by,bz,q*.6);[cx,cy,cz]=turn(cx,cy,cz,q)
      }
      let AX=ax,AY=ay,AZ=az,closed=0
      if(!isEar[i]&&z!==5&&(hung||shaded[i])){   // in the shade of a hanging ear
        const k=hung?w0*hung.under[p0]+w1*hung.under[p1]+w2*hung.under[p2]:1,dim=k<.995;if(dim||shaded[i])for(const c of [19,20,21,23])D[h+c]=hairs[h+c]*(dim?k:1);shaded[i]=dim?1:0
      }
      if(isEar[i]){
        if(!hung){if(hairShut[i]>=0)for(let c=16;c<24;c++)if(c!==22)D[h+c]=hairs[h+c]}
        else{
          // The hair stands on the new skin as it stood on the old one.
          const {P,Q,N,F}=hung,F9=flat9,m=[0,0,0],on=[0,0,0];F9.fill(0);AX=AY=AZ=0
          for(const [p,w] of [[p0,w0],[p1,w1],[p2,w2]]){
            const k=9*p,x=ax-P[3*p],y=ay-P[3*p+1],z=az-P[3*p+2];AX+=w*(Q[3*p]+F[k]*x+F[k+1]*y+F[k+2]*z);AY+=w*(Q[3*p+1]+F[k+3]*x+F[k+4]*y+F[k+5]*z);AZ+=w*(Q[3*p+2]+F[k+6]*x+F[k+7]*y+F[k+8]*z);closed+=w*hung.shut[p]
            for(let c=0;c<9;c++)F9[c]+=w*F[k+c];for(let c=0;c<3;c++){m[c]+=w*N[3*p+c];on[c]+=w*nrm[3*p+c]}
          }
          const n1=unit(m),n0=unit(on),go=v=>{
            const L=Math.hypot(...v)||1,up=v[0]*n0[0]+v[1]*n0[1]+v[2]*n0[2],t=[v[0]-up*n0[0],v[1]-up*n0[1],v[2]-up*n0[2]],T=Math.hypot(...t);let f=[F9[0]*t[0]+F9[1]*t[1]+F9[2]*t[2],F9[3]*t[0]+F9[4]*t[1]+F9[5]*t[2],F9[6]*t[0]+F9[7]*t[1]+F9[8]*t[2]];const q=f[0]*n1[0]+f[1]*n1[1]+f[2]*n1[2];f=unit(f.map((c,h)=>c-q*n1[h]))
            return f.map((c,h)=>c*T+n1[h]*up)
          }
          ;[bx,by,bz]=go([bx,by,bz]);[cx,cy,cz]=go([cx,cy,cz]);const e=go([hairs[h+16]/127.5-1,hairs[h+17]/127.5-1,hairs[h+18]/127.5-1]);for(let c=0;c<3;c++)D[h+16+c]=clamp(Math.round(127.5*(e[c]+1)),0,255)
          if(closed>.01){   // over the root it is crown fur: as long as the crown's, and combed back
            const C=Math.hypot(cx,cy,cz)||1,B=Math.hypot(bx,by,bz)||1,long=lerp(1,crown0*(.75+.5*hairs[h+15]/255)/C,closed),D3=[(AX<0?-.55:.55)*Math.min(1,Math.abs(AX)/16),0,-1],d=D3[0]*n1[0]+D3[2]*n1[2],back=unit(D3.map((v,h)=>v-d*n1[h])),lay=(v,n,up)=>{const g=unit(v.map((c,h)=>lerp(c/n,back[h]*Math.cos(up)+n1[h]*Math.sin(up),.9*closed)));return g.map(c=>c*n*long)}
            ;[bx,by,bz]=lay([bx,by,bz],B,.8);[cx,cy,cz]=lay([cx,cy,cz],C,.5);l*=long
          }
        }
      }
      hairShut[i]=closed
      S[o]=AX;S[o+1]=AY;S[o+2]=AZ;S[o+3]=AX+bx;S[o+4]=Math.max(Math.min(.3,hair[o+4]),AY+by);S[o+5]=AZ+bz;S[o+6]=AX+cx;S[o+7]=Math.max(Math.min(.3,hair[o+7]),AY+cy);S[o+8]=AZ+cz;D[h+22]=Math.min(255,Math.round(64*l))
    }
    out.ready=to
  }

  // ---- markings. Every pattern answers how dark the fur is here, 0 to 1.
  // Places are on the rabbit at rest, in millimetres: x, up, forward.
  const spots=[[-8,112,15],[-34,96,12],[-62,118,17],[-88,92,13],[-104,120,14],[-18,82,9],[-52,72,10],[-118,84,12],[8,88,8],[-80,66,8]]
  const patterns={
    solid:(x,y,z,r,zn)=>(zn===6?1:zn===0?.90:.80)+.10*(r-.5),   // ears a shade darker, as on most of them
    // A wild coat: every hair banded, cream underneath and round the eyes.
    wild(x,y,z,r,zn,up){
      const n=wave(x,y,z),a=Math.abs(x),eye=Math.min(...eyeAt.map(q=>Math.hypot(x-q[0],y-q[1],z-q[2])))
      let t=lerp(.44,.62,up)+.07*n+(r<.34?.30:r>.82?-.20:0)
      if(zn===6)t=lerp(t,.92,ss(206,226,y))
      if(zn<2){t=lerp(t,.22,ss(19+2.5*n,11,eye)*.85);t=lerp(t,.12,ss(100,90,y+3*n))}
      if(zn===2)t=lerp(t,.07,ss(76,58,y+4*n)*ss(62,44,a));if(zn===4)t=lerp(.85,.05,ss(.1,-.5,up))
      if(zn===3)t=lerp(t,.30,ss(24,10,y))
      return clamp(t)
    },
    // Dutch: a white blaze, collar and forelegs, dark behind the saddle line.
    dutch(x,y,z,r,zn){
      const j=(r-.5)*5+3*wave(x*1.7,y*1.7,z*1.7),a=Math.abs(x),dark=.94+.06*(r-.5)
      if(zn===6)return dark
      if(zn<2){const blaze=ss(4+j,-3+j,a-lerp(5,24,ss(116,144,z))),muzzle=ss(132,141,z+j),chin=ss(98,90,y+j*.5),nape=ss(62,52,z+j);return lerp(dark,0,Math.max(blaze,muzzle,chin,nape))}
      if(zn===3)return z>-40?0:lerp(dark,0,ss(-86,-78,z+j*.7))
      return lerp(dark,0,ss(-22,-14,z+j))
    },
    // Dark ears, eyes and nose on white, a line along the back and loose spots.
    spotted(x,y,z,r,zn,up){
      const j=(r-.5)*3.5+2.5*wave(x*2,y*2,z*2),a=Math.abs(x),dark=.94+.06*(r-.5);if(zn===6||zn===4)return dark
      if(zn<2){const eye=Math.min(...eyeAt.map(q=>Math.hypot(x-q[0],(y-q[1])*1.15,z-q[2]))),nose=Math.hypot(a*.62,(y-104)*1.05,(z-150)*.9);return lerp(0,dark,Math.max(ss(20,16,eye+j),ss(24,19,nose+j),ss(8.5,6,Math.hypot(a-37,y-99,z-101)+j*.6)))}
      if(zn===3)return 0
      let t=ss(8.5,5.5,a+j)*ss(.45,.7,up)*ss(62,50,z);for(const [sz,sy,sr] of spots)if(a>14)t=Math.max(t,ss(sr+1.5,sr-1.5,Math.hypot((z-sz-(x<0?7:0))*.86,y-sy)+1.7*j))
      return dark*t
    }
  }
  const ups=new Float32Array(count);for(let i=0;i<count;i++)ups[i]=nrm[3*near[3*i]+1]
  function paint(s,to){
    const c=s.coat,fresh=ramp(c.light,c.dark),kind=patterns[c.kind],D=out.traits,list=[]
    if(!kind)for(const [k,{least,most,start}] of Object.entries(kit.marks)){const v=s.marks[k]??start;if(Math.abs(v-start)<1e-6)continue;const n=k+(v<start?'-':'+');if(more['mark:'+n])list.push([more['mark:'+n],more['pointMark:'+n],(v<start?(start-v)/(start-least):(v-start)/(most-start))/127])}
    const plainly=!kind&&!list.length&&c.light===browns[0]&&c.dark===browns[5]&&!c.fade
    const dye=(o,D,k,t0,t1,byte)=>{
      const a=3*Math.round(clamp(t0)*256),b=3*Math.round(clamp(t1)*256),one=byte?255:1
      // A new pattern keeps some of the light and shade of the old hair, not its brown.
      const even=kind&&lerp(1,(o[k]+o[k+1]+o[k+2])/one/(plain[a]+plain[a+1]+plain[a+2]),.6)
      for(let h=0;h<3;h++)D[k+h]=Math.min(one,kind?one*fresh[b+h]*even:o[k+h]*fresh[b+h]/plain[a+h])
    }
    if(plainly){for(let i=0;i<to;i++){const h=24*i;for(const k of [8,9,10,12,13,14])D[h+k]=hairs[h+k]}out.col.set(col)}
    else{
      for(let i=0;i<to;i++){
        if(zone[i]===5)continue
        const o=9*i,h=24*i,a0=first[i]/255,a1=last[i]/255;let t0=a0,t1=a1
        if(kind){const q=kind(hair[o+3],hair[o+4],hair[o+5],hairs[h+15]/255,zone[i],ups[i]);t0=lerp(q,.35*q,inner[i]/255);t1=t0}
        else for(const [m,,f] of list){t0+=m[i]*f;t1+=m[i]*f}
        dye(hairs,D,h+8,a0,t0*(1-c.fade),true);dye(hairs,D,h+12,a1,t1*(1-c.fade),true)
      }
      for(let i=0;i<points;i++){
        const k=3*i,a=ptone[i]/255;if(bare[i]>.5&&(pointZone[i]<2||pointZone[i]>4)){for(let h=0;h<3;h++)out.col[k+h]=col[k+h];continue}   // eyelids, lips and ears
        let t=a;if(kind)t=kind(pos[k],pos[k+1],pos[k+2],.5,pointZone[i],nrm[k+1]);else for(const [,m,f] of list)t+=m[i]*f
        dye(col,out.col,k,a,t*(1-c.fade),false)
      }
    }
    const nose=rgb(s.nose??snout),pale1=ss(.25,.75,Y(kind?c.light:c.dark)),dark=rgb(split).map((v,h)=>lerp(v,nose[h]*lerp(.42,.55,pale1),lerp(.45,.62,pale1)));if(kind||c.light!==browns[0]||c.dark!==browns[5]||(s.nose??snout)!==snout)for(let i=0;i<points;i++){const a=Math.max(pointNose[i],pointLips[i])/255,b=pointSlit[i]/255;if(a+b>.02)for(let h=0;h<3;h++)out.col[3*i+h]=lerp(lerp(out.col[3*i+h],nose[h],a),dark[h],b)}
    if(kind||c.light!==browns[0])for(let i=0;i<points;i++)if(pointLip[i]>8)for(let h=0;h<3;h++)out.col[3*i+h]=lerp(out.col[3*i+h],.62*nose[h]+.03,pointLip[i]/255)
    const to1=rgb(s.inner),was=rgb(pink);if(s.inner!==pink)for(let i=0;i<points;i++)if(pointInner[i]>20&&bare[i]>.5)for(let h=0;h<3;h++)out.col[3*i+h]=clamp(col[3*i+h]*lerp(1,to1[h]/was[h],Math.min(1,pointInner[i]/160)))
    if(kind||s.inner!==pink)for(let i=0;i<to;i++)if(inner[i]>20){const h=24*i,k=.8*inner[i]/255;for(const e of [8,12])for(let c=0;c<3;c++)D[h+e+c]=lerp(D[h+e+c],255*Math.min(1,to1[c]*(1.02+.22*hairs[h+15]/255)),k)}
    if(kind||s.inner!==pink)for(let i=0;i<points;i++)if(pointInner[i]>20)for(let c=0;c<3;c++)out.col[3*i+c]=lerp(out.col[3*i+c],Math.min(1,to1[c]*1.1),.9*Math.min(1,pointInner[i]/200))
    if(hung){
      const {point,strand}=crown()
      const {shut}=hung;for(let i=0;i<points;i++)if(shut[i]>.01)for(let h=0;h<3;h++)out.col[3*i+h]=lerp(out.col[3*i+h],out.col[3*point[i]+h],shut[i]*Math.max(bare[i],ss(2,25,pointInner[i])))
      for(const i of earHairs)if(i<to&&hairShut[i]>.01){const h=24*i,g=24*strand[i],k=hairShut[i]*ss(2,25,inner[i]);for(const b of [8,9,10,12,13,14])D[h+b]=lerp(D[h+b],D[g+b],k);for(const b of [19,20,21,23])D[h+b]=lerp(hairs[h+b],Math.max(hairs[h+b],hairs[g+b]),hairShut[i])}
    }
    // Under the coat the skin takes the brightness of the hair over it, as in the game.
    const T=out.col,{less,warm}=pale(s),hue=(L.hue??[1,1,1]).map(v=>lerp(1,v,warm));out.skinTint??=new Float32Array(3*points)
    for(let i=0;i<points;i++){const k=3*i,p=ss(L.seal,L.fur,.3*T[k]**2+.5*T[k+1]**2+.2*T[k+2]**2),b=1-bare[i]*(1-(hung?hung.shut[i]:0));out.shade[i]=shade[i]*(hung?hung.under[i]:1)*lerp(1,lerp(L.dark,L.under*less*out.room,p),b);for(let h=0;h<3;h++)out.skinTint[k+h]=T[k+h]*lerp(1,hue[h],b)}
    // A closed lid wears the fur that grows round it.
    man.eyes.c.forEach((c,k)=>{const sum=[0,0,0];let n=0;for(let i=0;i<points;i++)if(bare[i]<.5&&pointZone[i]<2&&Math.hypot(pos[3*i]-c[0],pos[3*i+1]-c[1],pos[3*i+2]-c[2])<19){n++;for(let h=0;h<3;h++)sum[h]+=T[3*i+h]*Math.sqrt(out.shade[i])}const mean=sum.map(v=>v/Math.max(n,1)),k1=lerp(.72,.97,ss(.15,.5,mean[1]));lidOf[k]=mean.map(v=>Math.min(.98,k1*v))})
    out.tinted=to
  }
  const glass={black:L.black,glints:L.glints,brow:L.brow}
  function look(s){out.eyes=openings.c.map((c,k)=>eyeball({c,n:openings.n[k],r:openings.r},rgb(s.eyes.iris),k,s.eyes,{...glass,lid:lidOf[k],folds:[0,.06,.16,.4,.7,1]}));for(const e of out.eyes)e.close(0,s.eyes)}
  return Object.defineProperties(out,Object.getOwnPropertyDescriptors({
    shape,comb,paint,look,crownLong,
    get openings(){return openings},get bones(){return bones},get mouth(){return mouth},get earRoots(){return ['ear1L','ear1R'].map(n=>bones[n][0])},
    size:s=>.92*lerp(1,kit.young.size,s.age),
    // The same arrays, in the file the game already reads. Its hair knows no
    // cut length, so the other two shapes are brought to that length here.
    pack(s){
      shape(s);comb(s,count);paint(s,count);look(s)
      const bin=new Uint8Array(raw.slice(0)),put=(k,x)=>bin.set(new Uint8Array(x.buffer,x.byteOffset,x.byteLength),man.arrays[k].offset),D=out.traits.slice()
      for(const k of ['hairFold','hairRise']){
        const F=Int16Array.from(base[k]);for(let i=0;i<count;i++){const l=D[24*i+22]/64;if(l!==1)for(let c=4;c<12;c++)if(c%4!==3)F[12*i+c]=clamp(F[12*i+c%4]+(F[12*i+c]-F[12*i+c%4])*l,-32767,32767)}
        put(k,F)
      }
      for(let i=0;i<count;i++)D[24*i+22]=hairs[24*i+22]
      put('hair',out.stations);put('hairs',D);put('pos',out.pos);put('col',out.col)
      if(hung){   // the ears hang in all three drawn shapes, with the shade they throw
        const {N,moved,under,shut}=hung,own={nrm:out.nrm,foldNrm:Float32Array.from(base.foldNrm),riseNrm:Float32Array.from(base.riseNrm),fold:Float32Array.from(base.fold),rise:Float32Array.from(base.rise),shade:Float32Array.from(shade,(v,i)=>v*under[i]),bare:Float32Array.from(bare,(v,i)=>v*(1-shut[i]))}
        for(let i=0;i<points;i++)if(moved[i]===1)for(let h=0;h<3;h++){own.foldNrm[3*i+h]=own.riseNrm[3*i+h]=N[3*i+h];own.fold[3*i+h]=own.rise[3*i+h]=0}
        for(const k in own)put(k,own[k])
        const side=new Int16Array(bin.buffer,man.arrays.hairFold.offset,12*count),open=new Int16Array(bin.buffer,man.arrays.hairRise.offset,12*count)
        for(const i of earHairs)for(let e=0;e<3;e++){side[12*i+4*e+3]=clamp((D[24*i+16+e]/127.5-1)*32767,-32767,32767);open[12*i+4*e+3]=D[24*i+19+e]/255*32767}
      }
      // The game's street lifts his coat to cream. A plain grey or brown rabbit must not go white with it.
      const {less:thin,warm}=pale(s),less=thin*(s.coat.kind==='solid'?lerp(.5,1,ss(.2,.65,Y(s.coat.dark))):1),light={under:L.under*less,hue:(L.hue??[1,1,1]).map(v=>lerp(1,v,warm))}
      const {top,low,arch,slant,cup,pupil,slit,gaze,iris}=s.eyes,f=s.fur,{turn,flat,left,right}=s.mood
      // The game takes fewer faces, over the same points: the coat hides the rest.
      const arrays={...man.arrays,quad:{...man.arrays.quad,length:more.thin.length}};bin.set(new Uint8Array(more.thin.buffer,more.thin.byteOffset,more.thin.byteLength),arrays.quad.offset)
      return {bin,json:{...man,arrays,mouth,animal:'rabbit',studio:s,bones,mood:{turn,flat,left,right},eyes:openings,lids:{top,low,arch,slant,cup},look:{...L,...light,lid:lidOf[0],pupil,slit,gaze,iris:rgb(iris),root:f.root*less,tip:f.tip*less,shine:f.shine,spread:f.thick}}}
    }
  }))
}
