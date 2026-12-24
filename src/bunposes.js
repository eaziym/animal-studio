// How the rabbit moves on the page. Nothing here was recorded: the game's own
// code works out every joint while the page runs, from this rabbit's skeleton.
import {rabbitBody,at,stridePlan,stepPose} from './bunny.js'
import {clamp,lerp,ss} from './cat.js'
import {mouthOf,mouthJoints} from './mouth.js'
import {easer} from './ease.js'
const here={x:0,y:0,z:0,yaw:0},run=(z,speed,before)=>stridePlan(here,{...here,z},speed,true,before)
// What each button asks of him. A gait goes round; the rest is held.
const does={sit:{action:'sit'},stand:{action:'look'},hop:{plan:run(.376,1.3,1)},run:{plan:run(.78,2.6,2.6)},loaf:{action:'loaf'},flop:{action:'flop'},yawn:{action:'yawn',lasts:66,again:190}}
const other=n=>n.endsWith('L')?n.slice(0,-1)+'R':n.endsWith('R')?n.slice(0,-1)+'L':n
export function openBunny(cat){
  const names=cat.man.joints,joints=names.length,out=new Float32Array(12*(joints+1)),seat=cat.man.seat,mood={},clips={}
  out[12*joints]=out[12*joints+4]=out[12*joints+8]=1
  for(const [k,{plan}] of Object.entries(does))clips[k]={speed:plan?plan.to.z/plan.duration*60/.92:0}   // for a body 300 long, as the cat's are
  const moved=names.map((_,j)=>j).filter(j=>!mouthJoints.includes(names[j])),speak=mouthOf(names)
  let body,made,left=null,gape=0
  // The seated shape belongs to a knee shut under the body, not to one that
  // swings through behind it. The game asks the same in trial/dandan.js.
  const shut=(f,up)=>ss(.05,1,clamp(f.shin/seat.shin))*lerp(ss(-34,-6,f.thigh-seat.thigh),1,up)
  // The game carries him from one held pose to another. A stride cut short on the
  // page has nowhere to land, so he is eased out of it, joint by joint.
  const ease=easer(out,moved,j=>made[names[j]][0])
  return {
    names,joints,out,clips,cloth:new Float32Array(0),head:names.indexOf('head'),neck:0,folds:[0,0],rise:0,
    turn:(j,p)=>[0,1,2].map(h=>out[12*j+h]*p[0]+out[12*j+3+h]*p[1]+out[12*j+6+h]*p[2]+out[12*j+9+h]),
    // How he holds his ears and head is part of the pose. His mouth comes on top.
    feel(mood){const now={open:Math.max(gape**2,mood.open??0),tongue:Math.max(.35*gape**3,mood.tongue??0)};if(cat.mouth)speak(out,cat.mouth,now);this.agape=now.open>.02||now.tongue>.02},
    leave(clip,t){left={clip,frame:Math.round(60*t),out:out.slice(),shapes:[...this.folds,this.rise]}},
    // Which stretch of a clip goes round, for a file that has to loop. A held pose is given time to settle first.
    span(clip){const {plan,again}=does[clip],round=(plan?.duration??again)/60;return round?{from:round,seconds:round}:{from:2.5,seconds:4}},
    // t seconds into a clip, on a clock that never stops for his breath.
    pose(clip,t,bones,{now=t,mood:felt={},alone=false}={}){
      if(made!==bones){body=rabbitBody(bones,mood);made=bones;left=null}
      const {left:l=0,right:r=0,lean=0}=felt;Object.assign(mood,{turn:0,flat:0,nod:0},felt,{left:r,right:l,lean:-lean})
      const {action,plan,lasts=1e9,again=1e9}=does[clip],tick=60*t,frame=clamp(tick%again,1,lasts),u=plan?(tick%plan.duration)/plan.duration:0
      const a={...here,action:action??'hop',frame,phase:u,settle:plan?0:1};let y=0,z=0
      if(plan){const s=stepPose(plan,u);Object.assign(a,s,{x:0,y:0,z:0,yaw:0,settle:0});y=1000*s.y;z=1000*(s.z-u*plan.to.z)}
      const from=!alone&&left,soft=from&&!(action&&does[left.clip].action)
      if(from&&!soft&&tick<12)a.release={name:does[left.clip].action,frame:left.frame,tick}
      const {joints:J,folds,flop,joy,up,yawn=0}=body(a,now,{LF:{},RF:{},LH:{},RH:{}}),lift=v=>v/.92
      // The game lays him down on his left side. The page shows its mirror image,
      // so that he flops with his face and belly to the usual camera.
      gape=yawn;for(const i of moved){const f=J[other(names[i])],k=12*i;for(let h=0;h<3;h++){const q=h?1:-1;out[k+h]=-q*f.x[h];out[k+3+h]=q*f.y[h];out[k+6+h]=q*f.z[h];out[k+9+h]=q*f.p[h]}out[k+10]+=lift(y);out[k+11]+=lift(z)}
      this.folds=[shut(folds.LH,up),shut(folds.RH,up)].map(v=>v*(1-flop)*(1-.6*joy)*(1-up));this.rise=up
      const w=soft?ss(14,0,tick):0;if(w>0){ease(left.out,w);const [f0,f1,r0]=left.shapes;this.folds=[lerp(this.folds[0],f0,w),lerp(this.folds[1],f1,w)];this.rise=lerp(up,r0,w)}
      return {sink:0}
    }
  }
}
