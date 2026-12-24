// What the page knows about rabbits. The first one is Dandan, as he is in the
// game; the rest are the same body with other settings.
import {openRabbit,browns,pink,snout,pale} from './rabbit.js'
import {openBunny} from './bunposes.js'
import {lerp,hex} from './cat.js'
import {copy,number as N,colour as C,choose,lightTab,vary} from './controls.js'
export async function rabbitPage(ui,tell){
  const rabbit=await openRabbit('data/',tell),poses=openBunny(rabbit),{man,kit}=rabbit,m=man.look,{change}=ui
  // A rabbit's eye is round and stands open. A mood closes it from there.
  const own={top:.985,low:-.985,arch:0,slant:0,cup:0,pupil:m.pupil,slit:m.slit,gaze:m.gaze},calm={turn:0,flat:0,left:0,right:0,nod:0,lean:0,open:0,tongue:0}
  const from=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.start]))
  const dandan={
    kind:'rabbit',name:'Dandan',age:0,shape:from(kit.shapes),eyes:{...own,iris:hex(m.iris)},mood:{name:'Calm',much:1,...calm},
    coat:{kind:'points',light:browns[0],dark:browns[5],fade:0},marks:from(kit.marks),inner:pink,nose:snout,
    fur:{face:1,head:1,mane:1,body:1,legs:1,tail:1,ears:1,fluff:0,thick:1,root:m.root,tip:m.tip,shine:.5},light:{kind:'lane',power:1,turn:0}
  }
  const moods={
    Calm:{...own,...calm},
    Alert:{...own,...calm,pupil:m.pupil*1.2,turn:-.28,nod:5},
    Curious:{...own,...calm,right:.22,turn:-.15,nod:3,lean:13},
    Shy:{...own,...calm,top:.62,low:-.80,arch:.2,flat:.92,nod:-9},
    Grumpy:{...own,...calm,top:.20,low:-.66,slant:.36,flat:.5,turn:.35,nod:-8},
    Sleepy:{...own,...calm,top:.02,low:-.56,arch:.22,cup:.2,flat:.34,turn:.2,nod:-7},
    Happy:{...own,...calm,top:-.20,low:-.19,arch:.42,cup:-.42,flat:.16,turn:.25,nod:2,lean:-4},
    Yawning:{...own,...calm,top:-.22,low:-.30,arch:.36,cup:-.10,flat:.55,turn:.1,nod:20,open:1,tongue:.35},
    Lopsided:{...own,...calm,left:1,lean:-6,nod:2}
  }
  const feel=(s,name,much)=>{
    const v=Object.fromEntries(Object.entries(moods[name]).map(([k,x])=>[k,much===1?x:lerp({...own,...calm}[k],x,much)]))
    for(const k of Object.keys(own))s.eyes[k]=v[k];for(const k of Object.keys(calm))s.mood[k]=v[k];s.mood.name=name;s.mood.much=much;return s
  }
  const lengths={
    Short:{face:.8,head:.62,mane:1,body:.55,legs:.8,tail:.7,ears:.8,fluff:0},Medium:{face:1,head:1,mane:1,body:1,legs:1,tail:1,ears:1,fluff:0},
    Plush:{face:1.1,head:1.35,mane:1.1,body:1.45,legs:1.3,tail:1.4,ears:1.1,fluff:.3},Lionhead:{face:.95,head:1.5,mane:3.1,body:.95,legs:1,tail:1.2,ears:1.2,fluff:.45},
    Angora:{face:1.15,head:1.8,mane:1.35,body:2.5,legs:2,tail:2.1,ears:1.7,fluff:.35}
  }
  const variant=(name,mood,o)=>vary(feel(copy(dandan),mood,1),{name,...o}),lop={left:1,right:1}
  const presets=[dandan,
    variant('Baby Dandan','Curious',{age:1,mood:{lean:0,right:0},coat:{fade:.10},fur:lengths.Plush}),
    variant('Clover','Alert',{coat:{kind:'wild',light:'#e2d3bd',dark:'#2f241c'},inner:'#96685a'}),
    variant('Domino','Calm',{coat:{kind:'dutch',light:'#ece6da',dark:'#14121a'},inner:'#96685a'}),
    variant('Floppy','Calm',{coat:{kind:'solid',light:'#b9b4b0',dark:'#77716f'},mood:lop,inner:'#8f6a62',nose:'#8d655c',shape:{ears:1.26,cheeks:1.12,head:1.06},fur:{...lengths.Plush,ears:2.2}}),
    variant('Snowball','Shy',{coat:{kind:'solid',light:'#f6f1e8',dark:'#e9e1d5'},eyes:{iris:'#4d6f96',top:.985,low:-.985},mood:{flat:.12,nod:0},inner:'#b88478',nose:'#c08a80',fur:lengths.Angora}),
    variant('Lion','Grumpy',{coat:{kind:'solid',light:'#e8d8c0',dark:'#c4a582'},inner:'#a87362',fur:lengths.Lionhead}),
    variant('Patches','Curious',{coat:{kind:'spotted',light:'#eee8dc',dark:'#3c2a20'},mood:{lean:0},inner:'#a87568',fur:lengths.Short})
  ]

  // Two of the measured shapes go further than a rabbit does.
  const top={earWide:1.6,cheeks:1.15},S=(k,label)=>({path:'shape.'+k,label,a:kit.shapes[k].least,b:top[k]??kit.shapes[k].most,does:'shape'}),M=(k,label)=>({path:'marks.'+k,label,a:kit.marks[k].least,b:kit.marks[k].most,does:'paint'})
  const E=(k,label,a,b)=>N('eyes.'+k,label,a,b,'eyes'),F=(k,label,a,b)=>N('fur.'+k,label,a,b,'shape'),L=(k,label,a,b)=>N('fur.'+k,label,a,b,'light'),O=(k,label,a,b,u)=>N('mood.'+k,label,a,b,k==='left'||k==='right'?'shape':'light',u)
  const kinds=['Points','Wild','Dutch','Spotted','Solid'],ages={Grown:0,'Half grown':.5,Baby:1},points={when:()=>ui.look.coat.kind==='points'}
  const tabs={
    Face:[
      ['Expression',1,choose(Object.keys(moods),n=>ui.look.mood.name===n,n=>{feel(ui.look,n,ui.look.mood.much);change('shape')},{pics:'mood'}),{...N('mood.much','Strength',0,1.4,'mood'),whole:true}],
      ['Ears and head',1,O('left','Left ear hangs',0,1.1),O('right','Right ear hangs',0,1.1),O('flat','Laid back',0,1),O('turn','Turned out',-.6,1),O('nod','Head down, up',-20,20,'°'),O('lean','Head tilt',-25,25,'°'),{hint:'Head down and tilt are for pictures.'}],
      ['Eyes',1,C('eyes.iris','Colour','eyes'),S('eyeSize','Size'),E('pupil','Pupil size',.3,.8),E('top','Upper lid',-.35,1),E('low','Lower lid',-1,-.3),E('slant','Slant',-.1,.5),E('arch','Lid curve',0,.5)],
      ['Ear shape',0,S('ears','Length'),S('earWide','Width'),S('earBroad','Depth'),C('inner','Inside colour','paint')],
      ['Mouth',0,O('open','Open',0,1),O('tongue','Tongue out',0,1),{hint:'For pictures. Yawn opens it by itself.'}],
      ['Nose',0,C('nose','Colour','paint')],
      ['Head shape',0,S('cheeks','Cheeks'),S('muzzleWide','Muzzle width'),S('muzzleLong','Muzzle length'),S('crownUp','Forehead')]
    ],
    Markings:[
      ['Pattern',1,choose(kinds,n=>ui.look.coat.kind===n.toLowerCase(),n=>{ui.look.coat.kind=n.toLowerCase();change('paint')},{pics:'coat'}),C('coat.light','Light fur','paint'),C('coat.dark','Dark fur','paint'),N('coat.fade','Fade',0,.8,'paint')],
      ['Mask',1,points,M('mask','Depth'),M('reach','Size'),M('top','Up the forehead'),M('cheek','Darker cheeks')],
      ['Ears, feet and tail',0,points,M('ears','Ears'),M('feet','Feet'),M('tail','Tail'),M('rim','Pale edge of the feet')],
      ['Body',0,points,M('saddle','Back'),M('sides','Sides'),M('belly','Belly')]
    ],
    Coat:[
      ['Length',1,choose(Object.keys(lengths),n=>Object.entries(lengths[n]).every(([k,v])=>Math.abs(ui.look.fur[k]-v)<.005),n=>{Object.assign(ui.look.fur,lengths[n]);change('shape')}),F('body','Body',.4,3.2),F('mane','Mane',.5,3.2),F('head','Cheeks, crown',.4,2.4),F('face','Face',.4,2),F('ears','Ears',.5,2.4),F('legs','Legs',.4,2.4),F('tail','Tail',.5,2.6)],
      ['Character',1,F('fluff','Fluff',0,1),L('thick','Hair thickness',.6,1.8),L('root','Light at roots',.8,3.2),L('tip','Light at tips',1.2,5.4),L('shine','Shine',0,3)]
    ],
    Body:[
      ['Age',1,choose(Object.keys(ages),n=>ui.look.age===ages[n],n=>{ui.look.age=ages[n];change('shape')}),N('age','Baby',0,1,'shape'),{hint:'Shown at real size.'}],
      ['Build',1,S('head','Head size'),S('girth','Width'),S('long','Length'),S('belly','Belly'),S('withers','Shoulders'),S('feet','Paws')]
    ],
    Light:lightTab(ui)
  }
  function random(){
    const r=Math.random,pick=a=>a[r()*a.length|0],s=copy(dandan);s.name=pick(['Mochi','Bean','Clementine','Thistle','Oat','Radish','Taro','Peanut','Juniper','Button'])
    for(const [k,{least,most,start}] of Object.entries(kit.shapes))s.shape[k]=start+(r()+r()-1)*.7*Math.min(start-least,(top[k]??most)-start)
    s.coat.kind=pick(['points','points','wild','dutch','spotted','solid'])
    const [light,dark]=pick(s.coat.kind==='points'?[[browns[0],browns[5]],['#e6ddd0','#3a4150'],['#ecdcc2','#6d3f22']]:s.coat.kind==='wild'?[['#e2d3bd','#2f241c'],['#cfcac2','#2f3238'],['#e8c79a','#7a4320']]:s.coat.kind==='solid'?[['#b9b4b0','#77716f'],['#e8d8c0','#c4a582'],['#f6f1e8','#e9e1d5'],['#5a4032','#2c1c14'],['#3a363c','#141218']]:[['#ece6da','#14121a'],['#ece6da','#6b4a34'],['#ece6da','#5d646f'],['#ece6da','#a8703a']]);Object.assign(s.coat,{light,dark})
    feel(s,pick(Object.keys(moods)),1);if(r()<.3)Object.assign(s.mood,lop);s.eyes.iris=pick(['#422414','#422414','#2a1810','#6b4a2a','#4d6f96']);s.inner=pick([pink,'#a87568','#8f6a62']);Object.assign(s.fur,lengths[pick(Object.keys(lengths))]);if(r()<.25)s.age=.4+r()*.6
    return s
  }
  const id=n=>man.joints.indexOf(n)
  function middle(what,s){
    const k=.001*rabbit.size(s),c=rabbit.openings.c,b=rabbit.bones,e=poses.turn(poses.head,[0,1,2].map(i=>(c[0][i]+c[1][i])/2))
    if(what==='Face')return [e[0]*k,(e[1]+20)*k,(e[2]+4)*k]
    const ear=Math.max(...['ear2L','ear2R'].map(n=>poses.turn(id(n),b[n][1])[1])),rump=poses.turn(id('pelvis'),b.pelvis[0])[2]-24;return [0,.5*Math.max(ear,e[1]+34)*k,(e[2]+18+rump)/2*k]
  }
  // Where his shadow lies under each move: how dark, how far ahead, how wide, how long.
  const under={sit:[-.030,.105,.155],stand:[-.085,.100,.105],hop:[-.012,.095,.185],run:[-.005,.095,.210],loaf:[-.022,.115,.175],flop:[-.030,.150,.215],yawn:[-.030,.105,.155]}
  // His coat's light was set for the game's dim street. Here it was measured
  // against the full render at the same camera instead: less lift at the roots,
  // more shade between the hairs, and the lane's lamps more gold than red,
  // less gold on fur with no brown in it.
  const room={root:.42,tip:.92,lamp:[1.65,2.4,2.5],sky:[.55,.54,.40],grey:[.94,.98,1.32],cool:.3,bounce:.2},times=(a,b)=>a.map((v,i)=>v*b[i])
  const scene=(clip,s,alone,light)=>{
    const g=rabbit.size(s),w=g*(1+.10*(s.fur.body-1)),[z,x,y]=under[clip],{less,warm}=pale(s),lamp=room.lamp.map((v,i)=>v*lerp(room.grey[i],1,warm)),lane=light.lane?{ambient:times(light.ambient,room.sky),lamps:light.lamps.map(l=>({...l,tint:times(l.tint,lamp)}))}:{}
    return {light:{...light,...lane},look:{...m,cool:room.cool,bounce:room.bounce},fur:{...s.fur,root:s.fur.root*less*room.root,tip:s.fur.tip*less*room.tip},shadow:[alone?.5:.86,z*g,x*w,y*w],hang:0,tuck:0,shapes:[...poses.folds,poses.rise],walking:+(clip==='hop'||clip==='run')}
  }
  // What photo-rabbit.py needs besides the coat: how far each drawn shape is on, and his lids once they close.
  const order=(s,view,scene,put)=>{
    const shut=s.eyes.top<.9||s.eyes.low>-.9;if(shut)rabbit.eyes.forEach((e,i)=>put('lidC'+i,e.lids().col,'f4'))
    if(rabbit.hung)for(const [k,a] of [['P','P'],['Q','Q'],['N','N'],['F','F'],['Shut','shut']])put('hang'+k,rabbit.hung[a],'f4')
    return {animal:'rabbit',crown:rabbit.crownLong(s),shapes:view.shapes,coat:.05,shine0:dandan.fur.shine,shut,base:{iris:m.iris,pupil:m.pupil}}
  }
  return {
    kind:'rabbit',many:'Rabbits',seconds:45,animal:rabbit,poses,base:dandan,look:m,presets,moods,feel,tabs,random,middle,scene,order,room,wears:()=>false,still:'sit',first:'Sit',from:{Flop:.62},
    moves:{Sit:'sit','Stand up':'stand',Hop:'hop',Run:'run',Loaf:'loaf',Flop:'flop',Yawn:'yawn'},parts:{Body:1.10,Face:.52},portrait:{yaw:.62,pitch:.06,distance:.60},
    thumbs:{preset:p=>({yaw:.62,pitch:.06,distance:p.age?.34:.56}),mood:{yaw:.42,pitch:.03,distance:.48},coat:{yaw:1.05,pitch:.14,distance:.98,what:'Body'},plain:{},coats:{points:{},wild:{light:'#e2d3bd',dark:'#2f241c'},dutch:{light:'#ece6da',dark:'#14121a'},spotted:{light:'#eee8dc',dark:'#3c2a20'},solid:{light:'#b9b4b0',dark:'#77716f'}}}
  }
}
