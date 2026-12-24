// What the page knows about dogs. The first one is Dahuang, as he is in the
// game; the rest are the same body with other settings.
import {openDog,leather} from './dog.js'
import {openHound} from './dogposes.js'
import {lerp,clamp,hex} from './cat.js'
import {copy,number as N,colour as C,choose,lightTab,vary} from './controls.js'
export async function dogPage(ui,tell){
  const dog=await openDog('data/',tell),poses=openHound(dog),{man,kit}=dog,m=man.look,{change}=ui,dyes=kit.colours,{turn:tipped,out}=kit.fold
  // His eyes are almonds: a lid shows only once it comes below .5.
  const own={top:.6,low:-.6,arch:0,slant:0,cup:0,pupil:m.pupil,slit:m.slit,gaze:m.gaze},calm={back:0,turn:0,tuck:0,wag:1,nod:0,lean:0,look:0,open:0,tongue:0,snarl:0}
  const from=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.start]))
  const dahuang={
    kind:'dog',name:'Dahuang',age:0,size:1,shape:from(kit.shapes),fold:{left:tipped,right:0,at:0,out,soft:1,side:0,flat:0},eyes:{...own,iris:hex(m.iris)},mood:{name:'Calm',much:1,tail:1,...calm},
    coat:{kind:'marks',tan:dyes.tan,deep:dyes.deep,cream:dyes.cream,dark:dyes.dark,fade:0},marks:from(kit.marks),nose:leather,
    fur:{face:1,head:1,ruff:1,body:1,feather:0,legs:1,tail:1,ears:1,fluff:0,thick:1,root:m.root,tip:m.tip,shine:.5},light:{kind:'lane',power:1,turn:0}
  }
  const moods={
    Calm:{...own,...calm},
    Happy:{...own,...calm,top:.42,low:-.40,arch:.05,cup:-.04,back:.22,open:.72,tongue:1,nod:4,wag:2.2},
    Alert:{...own,...calm,pupil:m.pupil*1.12,turn:-.30,nod:4},
    Curious:{...own,...calm,turn:-.22,nod:3,lean:17,pupil:m.pupil*1.15},
    Sorry:{...own,...calm,top:.36,slant:-.16,arch:.10,back:.92,tuck:1,nod:-15,look:-9,wag:.4},
    Wary:{...own,...calm,top:.24,low:-.40,slant:.16,back:.38,nod:-5,tuck:.25},
    Growling:{...own,...calm,top:.20,low:-.38,slant:.24,back:.45,nod:-7,snarl:1,open:.24,wag:.2},
    Barking:{...own,...calm,top:.44,back:.15,open:1.05,nod:11},
    Sleepy:{...own,...calm,top:-.02,low:-.40,arch:.14,back:.40,nod:-8,wag:.3},
    Yawning:{...own,...calm,top:-.32,low:-.27,back:.60,open:1.2,tongue:.25,nod:15,wag:.3}
  }
  const feel=(s,name,much)=>{
    const v=Object.fromEntries(Object.entries(moods[name]).map(([k,x])=>[k,much===1?x:lerp({...own,...calm}[k],x,much)]))
    for(const k of Object.keys(own))s.eyes[k]=v[k];for(const k of Object.keys(calm))s.mood[k]=v[k];s.mood.name=name;s.mood.much=much;return s
  }
  const lengths={
    Smooth:{face:.8,head:.62,ruff:.6,body:.45,feather:0,legs:.65,tail:.42,ears:.7,fluff:0},Village:{face:1,head:1,ruff:1,body:1,feather:0,legs:1,tail:1,ears:1,fluff:0},
    Plush:{face:1.05,head:1.3,ruff:1.3,body:1.6,feather:.25,legs:1.2,tail:1.35,ears:1.1,fluff:.35},Feathered:{face:1,head:1.05,ruff:1.45,body:1.45,feather:1,legs:1.15,tail:1.7,ears:2.1,fluff:.05},
    Shaggy:{face:1.6,head:1.9,ruff:1.6,body:2.4,feather:.8,legs:2.2,tail:1.6,ears:2.2,fluff:.3}
  }
  const flat={at:0,out,soft:1,side:0,flat:0},earKinds={Up:{left:0,right:0,...flat},'One tipped':{left:tipped,right:0,...flat},Tipped:{left:tipped,right:tipped,...flat},Hanging:{left:166,right:166,at:-13,out:0,soft:1.2,side:62,flat:1}}
  const variant=(name,mood,o)=>vary(feel(copy(dahuang),mood,1),{name,...o})
  // One body, bent into the builds that tell these kinds of dog apart.
  const floppy=earKinds.Hanging,presets=[dahuang,
    variant('Puppy','Happy',{age:1,eyes:{top:.6,low:-.6},mood:{open:.55},fold:{left:110,right:110,at:2},coat:{fade:.10},fur:{...lengths.Plush,tail:1}}),
    variant('Shiba','Alert',{size:.82,coat:{tan:'#c98a4c',deep:'#a5622c',cream:'#f1e2c8'},fold:earKinds.Up,marks:{mask:.1,cheek:1,muzzle:.8,chest:1,legs:.6,belly:1,saddle:0},shape:{ears:.78,cheeks:1.30,muzzleLong:.86,skull:1.08,stop:.5,neckLong:.84,legs:.86,long:.92},fur:lengths.Plush}),
    variant('Corgi','Happy',{size:.72,coat:{tan:'#bd7a38',deep:'#94582a',cream:'#f6efe2'},marks:{mask:0,muzzle:1,cheek:.75,blaze:1,chest:1,belly:1,legs:1,toes:1,brow:0,saddle:0,ears:.2,back:.5,tailUnder:0},fold:earKinds.Up,mood:{tail:.2},shape:{legs:.24,long:1.30,ears:1.32,earWide:1.15,earSet:.2,head:1.12,muzzleLong:.98,muzzleWide:.84,stop:.4,brow:.3,jowl:.4,chest:9,girth:1.10,bone:1.12,tail:.35},fur:{...lengths.Plush,tail:.9}}),
    variant('Labrador','Happy',{size:1.12,coat:{kind:'solid',tan:'#d3a86c',deep:'#b58548',cream:'#f0dfc0'},fold:floppy,mood:{tail:-.12},shape:{skull:1.15,stop:1.1,muzzleWide:1.32,muzzleDeep:1.32,muzzleLong:1.02,brow:.3,jowl:2.2,ears:1.16,earWide:1.22,earSet:-.9,neck:1.14,girth:1.18,chest:8,legs:.90,bone:1.22,feet:1.08,tail:1.12},fur:{...lengths.Village,body:.8,ruff:.8,tail:.8}}),
    variant('Golden','Happy',{size:1.10,coat:{kind:'solid',tan:'#bf8443',deep:'#9a602a',cream:'#ecd2a4'},fold:floppy,mood:{tail:-.05},shape:{skull:1.12,stop:.9,muzzleWide:1.18,muzzleDeep:1.24,muzzleLong:1.05,brow:.2,jowl:1.8,ears:1.22,earWide:1.2,earSet:-1,neck:1.10,girth:1.08,chest:7,legs:.96,bone:1.1,tail:1.2},fur:{...lengths.Feathered,body:1.7,ruff:1.2}}),
    variant('Husky','Alert',{size:1.08,coat:{kind:'husky',tan:'#8c8f98',deep:'#5b5f69',cream:'#f0ede6',dark:'#24262c'},fold:earKinds.Up,eyes:{iris:'#7fb0d0',pupil:.42},shape:{ears:.92,earSet:.4,cheeks:1.14,skull:1.04,stop:.4,muzzleWide:.92,brow:.7,neck:1.08,legs:1.04,tail:1.3},mood:{tail:.45},fur:{...lengths.Plush,tail:1.9}}),
    variant('Shepherd','Calm',{size:1.2,coat:{kind:'saddle',tan:'#a8703a',deep:'#6b4322',cream:'#c99b62',dark:'#17120f'},fold:earKinds.Up,mood:{tail:-.8},shape:{muzzleLong:1.26,muzzleWide:.96,muzzleDeep:1.08,ears:1.34,earWide:1.05,earSet:.35,stop:-.1,skull:.98,brow:.7,cheeks:.95,neck:1.14,chest:8,long:1.12,belly:-6,tail:1.35},fur:{...lengths.Plush,body:1.4,ruff:1.25,tail:1.6}}),
    variant('Beagle','Curious',{size:.74,coat:{kind:'hound',tan:'#a8662f',deep:'#7d4620',cream:'#f3ece0',dark:'#1b1512'},fold:floppy,mood:{tail:.38},shape:{stop:1,dome:.5,skull:1.02,muzzleDeep:1.16,muzzleWide:1.04,muzzleLong:.98,jowl:1.7,brow:0,cheeks:.92,eyeSize:1.12,ears:1.42,earWide:1.2,earSet:-1.2,legs:.78,girth:1.06,chest:6,bone:1.1,tail:1.0},fur:lengths.Smooth}),
    variant('Dachshund','Calm',{size:.60,coat:{kind:'solid',tan:'#87553a',deep:'#5e3826',cream:'#b08562'},fold:floppy,mood:{tail:-.25},shape:{legs:.22,long:1.48,muzzleLong:1.42,muzzleWide:.78,muzzleDeep:.96,stop:-.6,skull:.88,cheeks:.86,brow:0,jowl:.8,ears:1.42,earWide:1.2,earSet:-1,neckLong:1.2,chest:12,girth:.96,bone:1.15,feet:1.08,tail:1.2},fur:{...lengths.Smooth,body:.62}}),
    variant('Dalmatian','Alert',{size:1.12,coat:{kind:'spotted',tan:'#cfc4b4',deep:'#a99a88',cream:'#f4f0e8',dark:'#17141a'},fold:floppy,mood:{tail:-.2},shape:{legs:1.16,muzzleLong:1.14,muzzleDeep:1.12,muzzleWide:1.02,stop:.4,skull:.98,cheeks:.88,brow:.2,jowl:1.4,ears:1.12,earWide:1.15,earSet:-.6,neckLong:1.22,chest:8,belly:-8,waist:.90,tail:1.3},fur:lengths.Smooth}),
    variant('Greyhound','Calm',{size:1.16,coat:{tan:'#b8926a',deep:'#8f6c4a',cream:'#efe4d0'},marks:{mask:.55,muzzle:0,cheek:.2,brow:0,chest:1,belly:1,legs:.5,toes:1,ears:.6,back:.35,saddle:0,tailUnder:.4},fold:{left:150,right:150,at:-9,out:0,soft:1.1,side:78,flat:1},mood:{tail:-.95,back:.55},shape:{legs:1.30,head:.92,muzzleLong:1.34,muzzleWide:.72,muzzleDeep:.92,stop:-.7,dome:-.3,skull:.82,cheeks:.82,brow:0,jowl:.2,ears:.66,earSet:-.3,neck:.80,neckLong:1.5,girth:.84,chest:16,belly:-22,waist:.68,bone:.76,feet:.95,tail:1.4},fur:{...lengths.Smooth,body:.5}}),
    variant('Rottweiler','Calm',{size:1.2,coat:{kind:'tan',tan:'#96602f',deep:'#64391b',cream:'#c98f55',dark:'#15110f'},fold:floppy,mood:{tail:-.1},shape:{head:1.12,skull:1.28,stop:1.2,muzzleWide:1.38,muzzleDeep:1.34,muzzleLong:.84,jowl:2.6,cheeks:1.18,brow:.8,ears:.96,earWide:1.2,earSet:-.7,neck:1.32,girth:1.30,chest:10,bone:1.36,feet:1.15,tail:1.1},fur:lengths.Smooth}),
    variant('Staffy','Happy',{size:.80,coat:{tan:'#747980',deep:'#565a61',cream:'#f1ede6',dark:'#3a3d43'},marks:{mask:0,muzzle:0,cheek:0,brow:0,blaze:.6,chest:1,belly:.6,legs:0,toes:1,tailUnder:0,back:.4,saddle:0},fold:earKinds.Tipped,mood:{tail:-.55},shape:{head:1.10,skull:1.34,stop:1.2,cheeks:1.52,muzzleLong:.60,muzzleWide:1.36,muzzleDeep:1.24,jowl:1.5,brow:.5,ears:.72,neck:1.34,neckLong:.9,girth:1.34,chest:9,legs:.80,bone:1.36,tail:.9},fur:lengths.Smooth})
  ]

  const S=(k,label)=>({path:'shape.'+k,label,a:kit.shapes[k].least,b:kit.shapes[k].most,does:'shape'}),M=(k,label)=>({path:'marks.'+k,label,a:kit.marks[k].least,b:kit.marks[k].most,does:'paint'})
  const E=(k,label,a,b)=>N('eyes.'+k,label,a,b,'eyes'),F=(k,label,a,b)=>N('fur.'+k,label,a,b,'shape'),L=(k,label,a,b)=>N('fur.'+k,label,a,b,'light'),O=(k,label,a,b,u)=>N('mood.'+k,label,a,b,'light',u),T=(k,label,a,b,u)=>N('fold.'+k,label,a,b,'shape',u)
  const kinds={Village:'marks','Black and tan':'tan',Patches:'pied',Husky:'husky',Brindle:'brindle',Spots:'spotted',Hound:'hound',Saddle:'saddle',Plain:'solid'},ages={Grown:0,'Half grown':.5,Puppy:1},village={when:()=>ui.look.coat.kind==='marks'}
  const tabs={
    Face:[
      ['Expression',1,choose(Object.keys(moods),n=>ui.look.mood.name===n,n=>{feel(ui.look,n,ui.look.mood.much);change('shape')},{pics:'mood'}),{...N('mood.much','Strength',0,1.3,'mood'),whole:true}],
      ['Ears',1,choose(Object.keys(earKinds),n=>Object.entries(earKinds[n]).every(([k,v])=>Math.abs(ui.look.fold[k]-v)<.6),n=>{Object.assign(ui.look.fold,earKinds[n]);change('shape')}),T('left','Left ear folds',0,172,'°'),T('right','Right ear folds',0,172,'°'),T('at','Where it folds',-18,12),T('out','Fold outward',-10,60,'°'),T('soft','Softness of fold',.6,2.2),T('side','To the side',0,85,'°'),T('flat','Floppy',0,1),S('earSet','Set low, high'),S('ears','Size'),S('earWide','Width')],
      ['Eyes',1,C('eyes.iris','Colour','eyes'),S('eyeSize','Size'),E('pupil','Pupil size',.3,.8),E('top','Upper lid',-.35,.6),E('low','Lower lid',-.6,-.15),E('slant','Slant',-.2,.5),E('arch','Lid curve',0,.5)],
      ['Head and mouth',1,O('back','Ears laid back',0,1),O('turn','Ears turned out',-.6,1),O('nod','Head down, up',-24,24,'°'),O('lean','Head tilt',-26,26,'°'),O('look','Head turned',-60,60,'°'),O('open','Mouth open',0,1.2),O('tongue','Tongue out',0,1),O('snarl','Lips lifted',0,1),{hint:'For pictures. Bark, Howl and Growl move them by themselves.'}],
      ['Head shape',1,S('muzzleLong','Muzzle length'),S('muzzleWide','Muzzle width'),S('muzzleDeep','Muzzle depth'),S('stop','Step of the brow'),S('skull','Skull width'),S('dome','Skull height'),S('cheeks','Cheeks'),S('brow','Brow'),S('jowl','Loose lips'),C('nose','Nose colour','paint')]
    ],
    Markings:[
      ['Pattern',1,choose(Object.keys(kinds),n=>ui.look.coat.kind===kinds[n],n=>{ui.look.coat.kind=kinds[n];change('paint')},{pics:'coat'}),C('coat.tan','Main colour','paint'),C('coat.deep','Deeper shade','paint'),C('coat.cream','Pale fur','paint'),C('coat.dark','Dark fur','paint'),N('coat.fade','Fade',0,.8,'paint')],
      ['Face',1,village,M('mask','Dark muzzle'),M('muzzle','Pale muzzle'),M('cheek','Pale cheeks'),M('brow','Eyebrow spots'),M('blaze','Blaze'),M('ears','Darker ears')],
      ['Body',1,village,M('back','Deeper back'),M('saddle','Dark saddle'),M('chest','Pale chest'),M('belly','Pale belly'),M('legs','Pale legs'),M('toes','Pale feet'),M('tailUnder','Pale under tail')]
    ],
    Coat:[
      ['Length',1,choose(Object.keys(lengths),n=>Object.entries(lengths[n]).every(([k,v])=>Math.abs(ui.look.fur[k]-v)<.005),n=>{Object.assign(ui.look.fur,lengths[n]);change('shape')}),F('body','Body',.35,3),F('ruff','Neck ruff',.4,2.6),F('feather','Belly and leg fringe',0,1.6),F('head','Cheeks, crown',.4,2.4),F('face','Face',.4,2.4),F('ears','Ears',.5,2.6),F('legs','Legs',.4,2.6),F('tail','Tail',.35,2.2)],
      ['Character',1,F('fluff','Fluff',0,1),L('thick','Hair thickness',.6,1.8),L('root','Light at roots',.3,2),L('tip','Light at tips',.5,3),L('shine','Shine',0,3)]
    ],
    Body:[
      ['Age',1,choose(Object.keys(ages),n=>ui.look.age===ages[n],n=>{ui.look.age=ages[n];change('shape')}),N('age','Puppy',0,1,'shape'),{...N('size','Size of the dog',.45,1.4,'light'),whole:false},{hint:'Shown at real size.'}],
      ['Build',1,S('legs','Leg length'),S('long','Body length'),S('girth','Width'),S('chest','Chest depth'),S('belly','Tucked up, belly'),S('waist','Waist'),S('neck','Neck'),S('neckLong','Neck length'),S('bone','Leg thickness'),S('head','Head size'),S('feet','Paws')],
      ['Tail',1,O('tail','Low, curled',-1,1),S('tail','Length'),O('tuck','Tucked',0,1),O('wag','Wag',0,3)]
    ],
    Light:lightTab(ui)
  }
  function random(){
    const r=Math.random,pick=a=>a[r()*a.length|0],s=copy(dahuang);s.name=pick(['Bao','Noodle','Peanut','Rusty','Olive','Chestnut','Smudge','Toffee','Lucky','Juno'])
    // A cross of two of the kinds above, and a little of his own.
    const kinds=presets.slice(2),a=pick(kinds),b=pick(kinds),t=.25+.5*r()
    for(const [k,{least,most}] of Object.entries(kit.shapes))s.shape[k]=clamp(lerp(a.shape[k],b.shape[k],t)+(r()+r()-1)*.09*(most-least),least,most)
    s.coat.kind=pick(['marks','marks','marks','tan','tan','pied','pied','husky','hound','saddle','spotted','solid','solid','brindle'])
    const [tan,deep,cream,dark]=pick({marks:[['#b67a38','#86501f','#e2cca6','#2a1d16'],['#c98a4c','#a5622c','#f1e2c8','#2a1d16'],['#8d6a4a','#5b3f2a','#d6c4aa','#1d1512'],['#d3b88a','#b08c58','#f2e6cd','#4a3628']],tan:[['#a8652c','#6d3c18','#d9b98c','#15110f'],['#b58252','#7e5430','#e2cba6','#4a2a1c']],pied:[['#7a4826','#33211a','#f2ece0','#15110f'],['#c0803f','#97592a','#f3eadb','#15110f'],['#3a3638','#1f1c1e','#efeae2','#15110f']],husky:[['#8c8f98','#5b5f69','#f0ede6','#24262c'],['#b07a4c','#8a5630','#f2e8d8','#5a3018']],brindle:[['#9a6a3c','#6e4524','#dcc8a4','#1a1411'],['#8a8078','#5e564f','#e6e0d6','#22201f']],saddle:[['#a8703a','#6b4322','#c99b62','#17120f'],['#b98a55','#8f6236','#e2c89c','#3a2a20']],hound:[['#a8662f','#7d4620','#f3ece0','#1b1512'],['#b98a55','#8f6236','#f3ece0','#5a3420']],spotted:[['#cfc4b4','#a99a88','#f4f0e8','#17141a'],['#cfc4b4','#a99a88','#f4f0e8','#5a3420']],solid:[['#cf9f62','#b07c40','#efdcb8','#2a1d16'],['#2a2624','#171413','#4a4440','#0f0d0c'],['#efe8da','#e0d3bd','#f8f4ec','#2a1d16'],['#6b4128','#4a2a18','#8a5c3c','#1a100b']]}[s.coat.kind]);Object.assign(s.coat,{tan,deep,cream,dark})
    feel(s,pick(['Calm','Calm','Happy','Happy','Alert','Curious','Wary','Sorry']),1);s.mood.tail=pick([a,b]).mood.tail;Object.assign(s.fold,pick([a,b]).fold);s.eyes.iris=pick([dahuang.eyes.iris,dahuang.eyes.iris,'#3a2010','#8a5a24','#7fb0d0']);Object.assign(s.fur,lengths[pick(s.coat.kind==='brindle'||s.coat.kind==='spotted'?['Smooth','Village']:Object.keys(lengths))]);s.size=lerp(a.size,b.size,t);if(r()<.2)s.age=.4+r()*.6
    return s
  }
  const id=n=>man.joints.indexOf(n)
  function middle(what,s){
    const k=.001*dog.size(s),c=dog.openings.c,b=dog.bones,e=poses.turn(poses.head,[0,1,2].map(i=>(c[0][i]+c[1][i])/2))
    if(what==='Face')return [e[0]*k,(e[1]-10)*k,(e[2]+2)*k]
    const top=Math.max(e[1]+34,poses.turn(id('tail3'),b.tail3[0])[1]),rump=poses.turn(id('pelvis'),b.pelvis[0])[2]-40;return [0,.47*top*k,(e[2]+18+rump)/2*k]
  }
  // Where his shadow lies under each move: how dark, how far ahead, how wide, how long.
  const under={sit:[.03,.24,.34],stand:[0,.24,.50],walk:[0,.24,.50],trot:[0,.24,.50],run:[.01,.24,.52],bark:[0,.24,.50],growl:[0,.24,.50],bow:[.02,.25,.52],paw:[.03,.24,.34],howl:[.03,.24,.34],lie:[.10,.26,.44],shake:[0,.24,.50],sniff:[.02,.24,.52],glad:[0,.24,.50]}
  const scene=(clip,s,alone)=>{
    const g=dog.size(s)/2,b=dog.bones,k=g*(b.armL[0][2]-b.thighL[0][2])/234,w=g*s.shape.girth,[z,x,y]=under[clip]
    return {look:m,shadow:[alone?.4:.66,z*g,x*w,y*k],hang:0,tuck:0,shapes:[...poses.folds,0],walking:+(poses.clips[clip].speed>0)}
  }
  const order=(s,view,scene,put)=>{
    put('cap',dog.cap,'f4')
    const shut=s.eyes.top<.5||s.eyes.low>-.5||s.eyes.slant>.05||poses.shut>.05;if(shut)dog.eyes.forEach((e,i)=>put('lidC'+i,e.lids().col,'f4'))
    return {animal:'dog',shapes:view.shapes,ears:dog.ears,coat:.05,shine0:dahuang.fur.shine,shut,base:{iris:m.iris,pupil:m.pupil}}
  }
  return {
    kind:'dog',many:'Dogs',seconds:45,animal:dog,poses,base:dahuang,look:m,presets,moods,feel,tabs,random,middle,scene,order,wears:()=>false,still:'stand',first:'Stand',
    moves:{Stand:'stand',Walk:'walk',Trot:'trot',Run:'run',Sit:'sit','Lie down':'lie','Give paw':'paw','Play bow':'bow',Sniff:'sniff','Happy wag':'glad','Shake off':'shake',Bark:'bark',Howl:'howl',Growl:'growl'},parts:{Body:1.42,Face:.62},portrait:{yaw:.55,pitch:.05,distance:.66},
    thumbs:{preset:p=>({yaw:.55,pitch:.05,distance:p.age?.50:p.size<.9?.62:.68}),mood:{yaw:.36,pitch:.03,distance:.60},coat:{yaw:1.05,pitch:.12,distance:1.42,what:'Body'},plain:{},coats:{marks:{},pied:{tan:'#7a4826',deep:'#33211a',cream:'#f2ece0',dark:'#15110f'},...Object.fromEntries([...presets,{coat:{kind:'brindle',tan:'#8d6843',deep:'#5f4029',cream:'#dcc8a4',dark:'#1a1411'}}].filter(p=>!['marks','pied'].includes(p.coat.kind)).reverse().map(p=>[p.coat.kind,p.coat]))}}
  }
}
