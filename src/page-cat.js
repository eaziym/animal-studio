// What the page knows about cats: the ones to start from, their moods, their
// controls, what they do and how they are framed. studio.js does the rest.
import {openCat,clamp,lerp,rgb,hex} from './cat.js'
import {openPoses} from './poses.js'
import {copy,number as N,colour as C,choose,lightTab,vary} from './controls.js'
export async function catPage(ui,tell){
  const cat=await openCat('data/',tell),poses=await openPoses('data/',cat),{man,kit}=cat,m=man.look,at=(k,d)=>kit.shapes[k].start??d,{change}=ui
  cat.under=m.under
  // ---- one plain object describes a cat
  const own={...man.lids,pupil:m.pupil,slit:m.slit,gaze:m.gaze}
  const calm={turn:0,flat:0,prick:0,nod:0,lean:0,open:0,snarl:0,tongue:0}
  const wick={
    kind:'cat',name:'Wick',age:0,shape:Object.fromEntries(Object.keys(kit.shapes).map(k=>[k,at(k)])),
    eyes:{...own,iris:hex(m.iris)},mood:{name:'Determined',much:1,...calm},
    coat:{kind:'points',light:'#e9dccb',dark:'#171213',points:1,sock:0,fade:0},
    mask:{deepen:kit.seal.deepen,cheek:kit.seal.cheek,sides:kit.seal.sides,crown:kit.seal.crown,lighten:kit.seal.lighten,sideTop:kit.seal.sideTop,reach:0,width:1},
    fur:{face:1,head:1,mane:1,body:1,legs:1,tail:1,fluff:0,thick:1,root:m.root,tip:m.tip,shine:m.shine??.5},
    nose:hex([.012,.007,.005].map(v=>v**(1/2.2))),scarf:'#9e1717',wear:true,light:{kind:'lane',power:1,turn:0}
  }
  // A mood sets the lids, the pupils, the ears, the corners of the mouth and how
  // the head is held. Strength runs from a resting face to beyond the full mood.
  const smile=at('smileMM',0),rest={top:.30,low:-.62,arch:.14,slant:.24,cup:.18,pupil:.42,slit:.84,gaze:0,...calm,smile}
  const moods={
    Determined:{...own,...calm,smile},
    Fierce:{...calm,top:.12,low:-.50,arch:.02,slant:.46,cup:.12,pupil:.27,slit:.55,gaze:0,turn:.45,flat:.35,prick:0,nod:-9,lean:0,smile:smile-1.4},
    Cross:{...calm,top:.04,low:-.44,arch:.02,slant:.48,cup:.10,pupil:.30,slit:.62,gaze:-.02,turn:.75,flat:1,prick:0,nod:-13,lean:0,smile:smile-2},
    Alert:{...calm,top:.62,low:-.74,arch:.30,slant:.08,cup:.22,pupil:.46,slit:.9,gaze:.03,turn:0,flat:0,prick:.7,nod:5,lean:0,smile},
    Curious:{...calm,top:.52,low:-.70,arch:.32,slant:.10,cup:.24,pupil:.52,slit:.95,gaze:.06,turn:0,flat:0,prick:.5,nod:3,lean:15,smile:smile+.6},
    Gentle:{...calm,top:.26,low:-.56,arch:.26,slant:.10,cup:.26,pupil:.44,slit:.88,gaze:.02,turn:.15,flat:.05,prick:0,nod:-2,lean:0,smile:smile+1.6},
    Content:{...calm,top:-.26,low:-.36,arch:.30,slant:.04,cup:.02,pupil:.36,slit:.8,gaze:0,turn:.2,flat:.12,prick:0,nod:-3,lean:5,smile:smile+3},
    Calling:{top:.34,low:-.58,arch:.20,slant:.16,cup:.20,pupil:.40,slit:.82,gaze:.03,...calm,turn:.12,nod:6,open:.72,smile},
    Hissing:{top:.10,low:-.40,arch:.02,slant:.46,cup:.10,pupil:.34,slit:.7,gaze:0,...calm,turn:.8,flat:1.05,nod:-4,open:1,snarl:1,smile:smile-1},
    Yawning:{top:-.30,low:-.34,arch:.26,slant:.10,cup:.02,pupil:.36,slit:.8,gaze:0,...calm,turn:.5,flat:.45,nod:9,open:1,tongue:.5,smile},
    Sleepy:{...calm,top:-.08,low:-.46,arch:.18,slant:.08,cup:.18,pupil:.36,slit:.7,gaze:-.05,turn:.35,flat:.3,prick:0,nod:-14,lean:0,smile:smile+.4}
  }
  const feel=(s,name,much)=>{
    const v=Object.fromEntries(Object.entries(moods[name]).map(([k,x])=>[k,name==='Determined'&&much===1?x:lerp(rest[k],x,much)]))
    for(const k of Object.keys(own))s.eyes[k]=v[k];for(const k of Object.keys(calm))s.mood[k]=v[k]
    s.shape.smileMM=clamp(v.smile,kit.shapes.smileMM.least,kit.shapes.smileMM.most);s.mood.name=name;s.mood.much=much;return s
  }
  const variant=(name,mood,o)=>vary(feel(copy(wick),mood,1),{name,...o})
  const lengths={Short:{face:.8,head:.34,mane:.36,body:.27,legs:.62,tail:.34,fluff:0},Medium:{face:.9,head:.65,mane:.62,body:.58,legs:.8,tail:.65,fluff:.08},Long:{face:1,head:1,mane:1,body:1,legs:1,tail:1,fluff:0},'Extra fluffy':{face:1.05,head:1.2,mane:1.3,body:1.25,legs:1.2,tail:1.2,fluff:.35}}
  const presets=[wick,
    variant('Kitten Wick','Curious',{age:1,eyes:{iris:'#6f9ce0'},mood:{lean:0},coat:{fade:.06},mask:{deepen:.5,cheek:.06},fur:{fluff:.35,mane:.8}}),
    variant('Ginger','Gentle',{coat:{kind:'tabby',light:'#f3ddbb',dark:'#a8541c'},eyes:{iris:'#c99a34'},nose:'#a8615a',scarf:'#23506b',shape:{cheekWidth:2.05,muzzleWidth:1.0}}),
    variant('Tuxedo','Alert',{coat:{kind:'tuxedo',light:'#f1ece2',dark:'#15131a'},eyes:{iris:'#a8b545'},fur:lengths.Short}),
    variant('Midnight','Fierce',{coat:{kind:'solid',light:'#4a4550',dark:'#121017'},eyes:{iris:'#d9a520'},fur:lengths.Medium}),
    variant('Snow','Gentle',{coat:{kind:'solid',light:'#fbf6ee',dark:'#efe6d8'},eyes:{iris:'#5fa3d8'},nose:'#c98f8a',fur:lengths['Extra fluffy']}),
    variant('Smoke','Determined',{coat:{kind:'solid',light:'#a9b0bd',dark:'#5b6472'},eyes:{iris:'#8fae4e'},nose:'#3b3a42',fur:lengths.Short,shape:{cheekWidth:2.05,jawWidth:1.35}}),
    variant('Mackerel','Curious',{coat:{kind:'tabby',light:'#cfc6b4',dark:'#2f2a26'},eyes:{iris:'#8f9c3a'},mood:{lean:0},nose:'#8a4f49',scarf:'#c98a1e',fur:lengths.Medium})
  ]

  // ---- what can be moved
  const S=(k,label)=>({path:'shape.'+k,label,a:kit.shapes[k].least,b:kit.shapes[k].most,does:'shape'})
  const E=(k,label,a,b)=>N('eyes.'+k,label,a,b,'eyes'),M=(k,label,a,b)=>N('mask.'+k,label,a,b,'paint'),F=(k,label,a,b)=>N('fur.'+k,label,a,b,'shape'),L=(k,label,a,b)=>N('fur.'+k,label,a,b,'light')
  const tabs={
    Face:[
      ['Expression',1,choose(Object.keys(moods),n=>ui.look.mood.name===n,n=>{feel(ui.look,n,ui.look.mood.much);change('shape')},{pics:'mood'}),{...N('mood.much','Strength',0,1.4,'mood'),whole:true}],
      ['Eyes',1,C('eyes.iris','Colour','eyes'),E('top','Upper lid',-.35,.8),E('low','Lower lid',-.85,-.3),E('slant','Slant',-.1,.6),E('arch','Lid curve',0,.5),E('pupil','Pupil size',.18,.62),E('slit','Pupil roundness',.25,1),E('gaze','Look down, up',-.25,.25),S('eyeWidth','Eye width'),S('eyeHeight','Eye height'),S('cantDegrees','Eye tilt')],
      ['Ears and head',0,N('mood.turn','Ears turned out',0,1.2,'light'),N('mood.flat','Ears flattened',0,1.2,'light'),N('mood.prick','Ears pricked',0,1,'light'),N('mood.nod','Head down, up',-20,20,'light','°'),N('mood.lean','Head tilt',-25,25,'light','°'),{hint:'Head down and tilt are for pictures.'}],
      ['Ear shape',0,S('earLine','Height'),S('earGap','Apart'),S('earTips','Tips spread'),S('earTurnMM','Set outwards')],
      ['Mouth',0,N('mood.open','Open',0,1,'light'),N('mood.snarl','Lifted lip',0,1,'light'),N('mood.tongue','Tongue out',0,1,'light'),{hint:'For pictures. Meow, Hiss and Wash open it by themselves.'}],
      ['Muzzle',0,S('muzzleWidth','Width'),S('muzzleDepth','Length'),S('smileMM','Mouth corners'),S('mouthLine','Mouth lower'),S('chinLine','Chin lower'),S('noseWidth','Nose width'),S('noseLine','Nose lower'),C('nose','Nose colour','paint')],
      ['Head shape',0,S('cheekWidth','Cheeks'),S('jawWidth','Jaw'),S('skullWidth','Forehead')]
    ],
    Markings:[
      ['Pattern',1,choose(['Points','Tabby','Tuxedo','Solid'],n=>ui.look.coat.kind===n.toLowerCase(),n=>{ui.look.coat.kind=n.toLowerCase();change('paint')},{pics:'coat'}),C('coat.light','Light fur','paint'),C('coat.dark','Dark fur','paint'),N('coat.fade','Fade',0,.8,'paint')],
      ['Mask',1,{when:()=>ui.look.coat.kind==='points'},M('width','Width',.75,1.35),M('reach','Towards the ears',-.5,.5),M('sideTop','Height at the side',-.25,.6),M('deepen','Depth',0,1.3),M('cheek','Paler cheeks',.02,.35),M('sides','Paler behind',.15,.95),M('crown','Paler crown',.05,.8),M('lighten','Paler brow',.7,1.5)],
      ['Legs, ears and tail',0,{when:()=>ui.look.coat.kind==='points'},N('coat.points','Darkness',.05,1,'paint'),N('coat.sock','Sock height',-45,45,'paint')]
    ],
    Coat:[
      ['Length',1,choose(Object.keys(lengths),n=>Object.entries(lengths[n]).every(([k,v])=>Math.abs(ui.look.fur[k]-v)<.005),n=>{Object.assign(ui.look.fur,lengths[n]);change('shape')}),F('body','Body',.22,1.5),F('mane','Mane',.3,1.7),F('head','Cheeks, crown',.3,1.6),F('face','Face',.5,1.6),F('legs','Legs',.5,2),F('tail','Tail',.3,1.4)],
      ['Character',1,F('fluff','Fluff',0,1),L('thick','Hair thickness',.6,1.8),L('root','Light at roots',.5,1.4),L('tip','Light at tips',1,2.4),L('shine','Shine',0,3)]
    ],
    Body:[
      ['Age',1,choose(['Grown','Half grown','Kitten'],n=>ui.look.age==={Grown:0,'Half grown':.5,Kitten:1}[n],n=>{ui.look.age={Grown:0,'Half grown':.5,Kitten:1}[n];change('shape')}),N('age','Kitten',0,1,'shape'),{hint:'Shown at real size.'}],
      ['Build',1,S('head','Head size'),S('neckLong','Neck'),S('girth','Width'),S('long','Length'),S('belly','Belly'),S('legs','Leg length'),S('legGirth','Leg thickness'),S('paw','Paws')],
      ['Scarf',1,choose(['On','Off'],n=>ui.look.wear===(n==='On'),n=>{ui.look.wear=n==='On';change('light')}),C('scarf','Colour','paint')]
    ],
    Light:lightTab(ui)
  }
  function random(){
    const r=Math.random,pick=a=>a[r()*a.length|0],s=copy(wick);s.name=pick(['Mochi','Pepper','Dumpling','Soot','Biscuit','Plum','Tofu','Ash','Sesame','Clover'])
    for(const [k,{least,most,start}] of Object.entries(kit.shapes))s.shape[k]=start+(r()+r()-1)*.7*(r()<.5?start-least:most-start)
    s.coat.kind=pick(['points','points','tabby','tabby','tuxedo','solid'])
    const [light,dark]=pick(s.coat.kind==='points'?[['#eee3d2','#2a1a14'],['#e9e6e2','#4d5564'],['#f3e6cf','#9c5a2c'],['#e9dccb','#171213']]:s.coat.kind==='tabby'?[['#f3ddbb','#a8541c'],['#cfc6b4','#2f2a26'],['#d8dadd','#3b414c'],['#e6cfae','#5d3a20']]:s.coat.kind==='tuxedo'?[['#f4efe6','#15131a'],['#f4efe6','#59606d'],['#f4efe6','#a35a26']]:[['#4a4550','#121017'],['#a9b0bd','#5b6472'],['#fbf6ee','#efe6d8'],['#c98a52','#8a4a1c']]);Object.assign(s.coat,{light,dark})
    feel(s,pick(Object.keys(moods)),1);s.eyes.iris=pick(['#4585f2','#c99a34','#a8b545','#6fae7a','#d9a520','#7fb6d9']);s.scarf=pick(['#9e1717','#23506b','#c98a1e','#2f6146','#5a2f63'])
    Object.assign(s.fur,lengths[pick(Object.keys(lengths))]);if(r()<.25)s.age=.4+r()*.6
    return s
  }
  // Where the camera looks: at his face, or at the middle of him.
  function middle(what,s){const k=.001*cat.size(s),c=cat.openings.c,e=poses.turn(poses.head,[0,1,2].map(i=>(c[0][i]+c[1][i])/2));return what==='Face'?[e[0]*k,(e[1]-8)*k,(e[2]-42)*k]:[0,.52*e[1]*k,(e[2]*.22-24)*k]}
  const brownLegs=s=>s.coat.kind==='points'?lerp(.25,1,s.coat.points)*(1-s.coat.fade):.25
  // What the drawing needs besides the pose: the shadow and how a sit moves his fur.
  function scene(clip,s,alone){
    const size=cat.size(s),grow=size*(1+.12*(s.fur.body-1)),sit=clip==='sit'||clip==='wash',dark=alone?.5:.86
    return {shadow:sit?[dark,-.02*size,.17*grow,.19*grow]:[dark,-.045*size,.125*grow,.30*grow],hang:sit?.5:0,tuck:+sit,brown:brownLegs(s),walking:+(clip==='walk'||clip==='trot'||clip==='run')}
  }
  // What the full render is told besides coat, skin, joints, eyes and camera.
  const order=(s,view,drawn,put)=>{
    const cloth=s.wear?drawn.clothNow():{at:new Float32Array(0),col:new Float32Array(0)};put('cloth',cloth.at,'f4');put('clothCol',cloth.col,'f4')
    const shut=s.eyes.top<-.2||poses.shut>.7;if(shut)cat.eyes.forEach((e,i)=>put('lidC'+i,e.lids().col,'f4'))
    return {shut,brown:brownLegs(s),tuck:view.tuck,hang:view.hang,droop:m.droop??1,tailLong:s.fur.tail*lerp(1,.62,s.age),coat:.08,shine0:wick.fur.shine,ears:[man.joints.indexOf('ears'),man.joints.length],elbow:cat.bones.foreL[0].slice(1),scarf:rgb(s.scarf)}
  }
  return {
    kind:'cat',many:'Cats',seconds:90,animal:cat,poses,base:wick,look:m,presets,moods,feel,tabs,random,middle,scene,order,wears:s=>s.wear,still:'stand',first:'Stand',
    moves:{Stand:'stand',Walk:'walk',Trot:'trot',Run:'run',Sit:'sit',Wash:'wash',Meow:'meow',Hiss:'hiss',Swipe:'swipe'},parts:{Body:1.62,Face:.70},portrait:{yaw:.52,pitch:.05,distance:.78},
    thumbs:{preset:p=>({yaw:.5,pitch:.05,distance:p.age?.66:.58}),mood:{yaw:0,pitch:.03,distance:.43},coat:{yaw:1.1,pitch:.12,distance:1.22,what:'Body'},plain:{wear:false},coats:{points:{},tabby:{light:'#cfc6b4',dark:'#2f2a26'},tuxedo:{},solid:{light:'#8d8f98',dark:'#4b4e58'}}}
  }
}
