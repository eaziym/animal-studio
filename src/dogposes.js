// How the dog moves on the page. Nothing here was recorded: the game's own code
// works out every joint while the page runs, from this dog's skeleton.
import {dogBody,gaitOf,footfalls,gallop,gallopFeet,sits} from './hound.js'
import {lerp,ss} from './cat.js'
import {easer} from './ease.js'
// What each button asks of him. A gait goes round, a bark comes again, the rest
// is held. low says how far he is down: seated, and lying on top of that.
const does={
  stand:{action:'guard'},sit:{action:'guard',low:[1,0]},walk:{speed:.62},trot:{speed:1.6},run:{gallop:true},bark:{action:'bark',lasts:52,again:96},growl:{action:'lunge',lasts:30},bow:{action:'charge',lasts:19},
  paw:{action:'paw',low:[1,0]},lie:{action:'lie',low:[1,1]},howl:{action:'howl',low:[1,0]},shake:{action:'shake'},sniff:{action:'sniff',speed:.36},glad:{action:'glad'}
}
export function openHound(dog){
  const names=dog.man.joints,joints=names.length,out=new Float32Array(12*(joints+1)),mood={},clips=Object.fromEntries(Object.keys(does).map(k=>[k,{speed:0}]))
  out[12*joints]=out[12*joints+4]=out[12*joints+8]=1
  let body,gait,made,left=null,low=[0,0]
  // The added joints of the lip and the tongue have no place of their own. They go with the head.
  const ease=easer(out,names.map((_,j)=>j),j=>(made[names[j]]??made.head)[0])
  // He sits before he lies, and gets up in the other order, from wherever he was.
  const lower=(from,to,tick)=>{
    const go=(a,b,t0,t1)=>a===b?b:lerp(a,b,ss(t0,t1,tick)),[s0,d0]=from,[s1,d1]=to
    return [s1<s0?go(s0,s1,d0>.5?14:1,d0>.5?46:34):go(s0,s1,1,sits),d1>d0?go(d0,d1,s0>.5?2:16,s0>.5?44:60):go(d0,d1,1,36)]
  }
  return {
    names,joints,out,clips,cloth:new Float32Array(0),head:names.indexOf('head'),neck:0,folds:[0,0],rise:0,shut:0,agape:false,
    turn:(j,p)=>[0,1,2].map(h=>out[12*j+h]*p[0]+out[12*j+3+h]*p[1]+out[12*j+6+h]*p[2]+out[12*j+9+h]),
    feel(){},   // how he holds his head, ears, mouth and tail is part of the pose
    leave(clip,t){left={clip,out:out.slice(),low:[...low]}},
    // Which stretch of a clip goes round, for a file that has to loop. A walk is watched to see when its feet come round.
    span(clip){
      const {speed,again,gallop:fast}=does[clip],tricks={paw:[sits,200],howl:[sits,270],shake:[10,210]}[clip]
      if(tricks)return {from:(tricks[0]+tricks[1])/60,seconds:tricks[1]/60}
      if(again)return {from:again/60,seconds:again/60}
      if(fast){const s=Math.sqrt(gait.stride/545)/gallop.rate;return {from:s,seconds:s}}
      return speed?{from:2}:{from:2,seconds:4}
    },
    // t seconds into a clip, on a clock that never stops for his breath.
    pose(clip,t,bones,{now=t,mood:felt={},alone=false}={}){
      // A pose kept from another build is no place to come from.
      if(made!==bones){body=dogBody(bones,mood);gait=gaitOf(bones);made=bones;left=null}
      // He does it only when he is on his feet. Until then he is getting up.
      const goes=!does[clip].low&&clip!=='stand'
      if(!alone&&goes&&left?.low[0]>.3){
        if(60*t<(left.low[1]>.5?46:34)){const o=this.pose('stand',t,bones,{now,mood:felt});clips[clip].speed=0;return o}
        left={clip:'stand',out:out.slice(),low:[0,0],since:t}
      }
      t-=!alone&&left?.since||0
      const {tail=1,tuck=0}=felt;// An ear that hangs swings as he goes, a tipped one a little, one that stands hardly.
      Object.assign(mood,felt,{tail:tail-(tail+1)*tuck,loose:dog.ears?.map(q=>q.flat?1:.4*Math.min(1,q.turn/110))??[.4,0]})
      const {action='escort',speed=0,lasts=1e9,again=1e9,gallop:fast,low:down=[0,0]}=does[clip],tick=60*t,legs=gait.stride/545,rate=gallop.rate/Math.sqrt(legs)
      const v=fast?gallop.stride*legs*rate:speed*legs,from=!alone&&left,start=from?from.low:[0,0];low=lower(start,down,tick)
      // Someone already sitting gives his paw without sitting down again.
      const frame=Math.min(lasts,Math.max(1,tick%again))+(down[0]&&start[0]>.5?sits:0),a={x:0,y:0,z:0,yaw:0,action,frame,speed:v,distance:v*t,seat:low[0],down:low[1]}
      clips[clip].speed=v/2   // for a dog whose size is 1. He is drawn at 2.
      const {joints:J,cues,tricks}=body(a,now,fast?gallopFeet(gait.pads,legs,rate*t):footfalls('dog',gait)(a,now))
      names.forEach((n,i)=>{const f=J[n],k=12*i;for(let h=0;h<3;h++){out[k+h]=f.x[h];out[k+3+h]=f.y[h];out[k+6+h]=f.z[h];out[k+9+h]=f.p[h]}})
      const plain=k=>['stand','sit','lie'].includes(k),w=from&&!(plain(from.clip)&&plain(clip))?ss(18,0,tick):0;if(w>0)ease(left.out,w)
      const fold=low[0]*(1-.35*low[1]);this.folds=[fold,fold];this.low=low
      this.shut=Math.max(.33*cues.bark,.86*tricks.voice,.9*tricks.shaking,.22*tricks.glad);this.agape=Math.max(cues.mouth,mood.open??0,mood.tongue??0,tricks.voice,tricks.glad,fast?1:0)>.02
      return {sink:0}
    }
  }
}
