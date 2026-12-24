// The studio page: one settings object, a control for everything in it, and
// the same coat, pose and camera for the live view and every picture.
// Each kind of animal brings its own file, page-cat.js, page-rabbit.js or page-dog.js.
import {clamp,rgb} from './cat.js'
import {stage} from './draw.js'
import {catPage} from './page-cat.js'
import {rabbitPage} from './page-rabbit.js'
import {dogPage} from './page-dog.js'
import {copy} from './controls.js'
import {model,weigh,furs} from './export.js'
// On the machine it was built on, the server marks the page, and workshop.js
// adds a full render in Blender and the way into the game. Anywhere else this
// page is all there is, and the browser keeps the animals.
const home='workshop' in document.documentElement.dataset;let shop=null
const $=id=>document.getElementById(id)
const make=(tag,o={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(o))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids);return e}
const icon=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 16 16');s.setAttribute('width',16);s.setAttribute('height',16);s.setAttribute('aria-hidden','true');s.innerHTML=d;return s}
const icons={
  undo:'<path d="M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H7"/>',redo:'<path d="m10.500 3 3 3-3 3M13.500 6h-7a4 4 0 0 0 0 8H9"/>',
  before:'<path d="M8 2v12M3 4h2.500v8H3zM10.500 4H13v8h-2.500z"/>',chance:'<rect x="2.500" y="2.500" width="11" height="11" rx="2.500"/><path d="M5.500 5.500h.01M10.500 10.500h.01M8 8h.01" stroke-width="2.200"/>',
  pause:'<path d="M5.500 3.500v9M10.500 3.500v9" stroke-width="2"/>',play:'<path d="m5 3.500 7 4.500-7 4.500z" fill="currentColor"/>',more:'<path d="m4.500 6.500 3.500 3.500 3.500-3.500"/>',open:'<path d="m6 4 4 4-4 4"/>',close:'<path d="m4.500 4.500 7 7M11.500 4.500l-7 7"/>'
}
for(const [id,k] of [['undo','undo'],['redo','redo'],['before','before'],['chance','chance'],['pause','pause']])$(id).append(icon(icons[k]))
// A short message. busy keeps it until it is told otherwise.
function toast(text,{bad=false,busy=false,act}={}){
  const t=make('div',{className:'toast'+(bad?' bad':'')});if(busy)t.append(make('div',{className:'bead'}));const words=make('span',{textContent:text});t.append(words)
  if(act)t.append(make('button',{textContent:act[0],onclick:()=>{act[1]();t.remove()}}))
  $('toasts').append(t);if(!busy)setTimeout(()=>t.remove(),act?9000:bad?8000:3600)
  return {say:s=>{words.textContent=s},done:()=>t.remove()}
}
// ---- the animals. Cats come with the page, the others when first asked for.
const kinds={cat:{label:'Cats',one:'cat',page:catPage},rabbit:{label:'Rabbits',one:'rabbit',page:rabbitPage},dog:{label:'Dogs',one:'dog',page:dogPage}},opened={}
let A,cat,scene,poses
const stop=m=>{$('loading').querySelector('.bead').remove();document.querySelector('#loading p').textContent=m}
const words=document.querySelector('#loading p'),brushing=words.textContent
const ui={get look(){return look},change:(...a)=>change(...a)}
async function bring(kind,tell){
  if(opened[kind])return opened[kind]
  const p=await kinds[kind].page(ui,tell);p.drawn=stage($('view'),p.animal,p.poses);return opened[kind]=p
}
const use=kind=>{A=opened[kind];({animal:cat,poses,drawn:scene}=A)}

// ---- light. The lane's lamps were read from the game at his usual spot.
const night=await (await fetch('data/night.json')).json()
const warm=[1.85,.74,.29],cold=[.54,1.05,.94],P=night.player
const laneLamps=Array.from({length:night.lights.length/6},(_,i)=>night.lights.slice(6*i,6*i+6)).map(([x,y,z,r,p,w])=>({at:[-(x-P.x),y-P.y,-(z-P.z)],reach:r,tint:warm.map((v,k)=>p*(v*w+cold[k]*(1-w)))})).filter(l=>l.at[1]>0)
const places={
  lane:{ambient:night.sky.ambient,gain:night.sky.lampGain,exposure:1,lane:1,far:[.006,.020,.085],near:[.020,.050,.150],lamps:laneLamps},
  blue:{ambient:[.62,.62,.70],gain:1,exposure:1,lane:0,far:[.010,.024,.062],near:[.018,.036,.085],lamps:[{at:[.55,1.0,1.3],reach:16,tint:[3.1,2.5,1.95]},{at:[-1.0,.8,1.2],reach:16,tint:[2.2,2.0,1.8]},{at:[.9,.85,-.85],reach:16,tint:[3.4,2.05,1.1]},{at:[-.95,.7,-.75],reach:16,tint:[2.3,1.9,1.4]}]},
  studio:{ambient:[.95,1.0,1.10],gain:1,exposure:.92,lane:0,far:[.060,.075,.115],near:[.120,.135,.175],lamps:[{at:[-1.3,1.5,1.4],reach:16,tint:[3.6,3.2,2.75]},{at:[1.5,.9,1.0],reach:16,tint:[1.1,1.25,1.5]},{at:[.5,1.4,-1.5],reach:16,tint:[2.6,2.4,2.2]}]},
  morning:{ambient:[1.25,1.32,1.45],gain:1,exposure:.95,lane:0,far:[.40,.47,.55],near:[.60,.56,.48],lamps:[{at:[1.7,1.5,.8],reach:18,tint:[6.4,5.1,3.5]},{at:[-1.2,.8,-1.2],reach:16,tint:[1.5,1.7,2.0]}]}
}
function lightNow(){
  const l=places[look.light.kind],a=look.light.turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  return {...l,lamps:l.lamps.map(q=>({at:[c*q.at[0]+s*q.at[2],q.at[1],c*q.at[2]-s*q.at[0]],reach:q.reach,tint:q.tint.map(v=>v*look.light.power)}))}
}

// ---- state
let look,origin,past=[],later=[],tab='Face',held=null
const read=(o,p)=>p.split('.').reduce((q,k)=>q?.[k],o),write=(o,p,v)=>{const k=p.split('.'),l=k.pop();k.reduce((q,n)=>q[n],o)[l]=v}
const jobs=new Set();let last=0,quick=false
const quickly=90000
function change(kind,drag=false){for(const k of kind==='all'?['shape','paint','eyes','light']:kind==='mood'?['shape']:[kind])jobs.add(k);quick=drag;last=performance.now()}
// While a slider moves only part of the coat follows. The rest catches up when it stops.
function work(now){
  const s=held??look,to=quick&&now-last<140?quickly:cat.count
  if(jobs.has('shape')){cat.shape(s);cat.comb(s,to);scene.send.skin(cat.under);scene.send.hair()}
  else if(cat.ready<cat.count&&to===cat.count){cat.comb(s,to);scene.send.hair()}
  if(jobs.has('paint')){cat.paint(s,to);scene.send.paint();scene.send.skin(cat.under)}
  else if(cat.tinted<cat.count&&to===cat.count){cat.paint(s,to);scene.send.paint()}
  if(jobs.has('eyes')||jobs.has('shape')||jobs.has('paint')){cat.look(s);scene.send.eyes(!cat.sentEyes);cat.sentEyes=true}   // lids wear the fur around them
  const busy=jobs.size;jobs.clear();return busy
}
const tools=()=>{$('undo').disabled=!past.length;$('redo').disabled=!later.length}
const state=()=>({look:copy(look),origin})
function remember(){past.push(state());if(past.length>120)past.shift();later=[];tools()}
function become(s,from){if(A?.kind!==s.kind)turnTo(s.kind);for(const k in A.base)s[k]??=copy(A.base[k]);   // saved before the page knew this setting
  look=s;origin=from;$('name').value=look.name;change('all');build()}
// Put on a whole new look. An animal that is not here yet is fetched first.
function wear(s,first){
  if(!opened[s.kind])return fetchKind(s.kind).then(ok=>ok&&wear(s,first))
  if(!first)remember();become(copy(s),copy(s))
}
let fetching=null
async function fetchKind(kind){
  if(fetching)return false;const {label}=kinds[kind],t=toast(`Fetching the ${label.toLowerCase()}`,{busy:true});fetching=kind
  try{await bring(kind,q=>t.say(`Fetching the ${label.toLowerCase()}: ${Math.floor(100*q)}%`));return true}
  catch(e){toast(`The ${label.toLowerCase()} could not be read: ${e.message}`,{bad:true});return false}
  finally{t.done();fetching=null}
}
// Another kind of animal: its own moves, starting looks and words.
function turnTo(kind){
  if(A)A.was=state();use(kind);clip='';$('moves').replaceChildren(...Object.keys(A.moves).map(n=>button(n,()=>play(n))));play(A.first)
  for(const b of $('kinds').children)press(b,b.dataset.name===kind)
  const {one}=kinds[kind];$('chance').title=`A random ${one}  R`;$('name').setAttribute('aria-label',`The ${one}'s name`);$('library').setAttribute('aria-label',kinds[kind].label);$('mine').textContent=`Your ${kinds[kind].label.toLowerCase()}`
  canvas.setAttribute('aria-label',`The ${one}. Drag to turn him, scroll to come closer.`);shop?.turn(one,A.base.name)
  Object.assign(goal,{distance:A.parts[part]});shelf()
}
async function visit(kind){if(kind===A.kind)return;if(!opened[kind]&&!await fetchKind(kind))return;remember();const w=opened[kind].was;w?become(copy(w.look),w.origin):become(copy(opened[kind].base),copy(opened[kind].base))}
function step(from,to){if(!from.length)return;to.push(state());const q=from.pop();become(q.look,q.origin);tools()}
$('undo').onclick=()=>step(past,later);$('redo').onclick=()=>step(later,past)

// ---- controls. A slider reads 0 where Wick, Dandan or Dahuang is, and 100 at either end.
const press=(b,on)=>{b.setAttribute('aria-pressed',!!on);return b}
function tile(name,src,on,go){const b=make('button',{className:'tile',title:name},src?make('img',{src,alt:'',loading:'lazy',onerror(){this.replaceWith(make('div',{className:'none'}))}}):make('div',{className:'none'}),make('span',{textContent:name}));b.onclick=go;return press(b,on)}
const slug=n=>n.toLowerCase().replace(/[^a-z]+/g,'-'),pic=n=>`thumbs/${A.kind==='cat'?'':A.kind+'-'}${slug(n)}.jpg`
const same=(a,b)=>JSON.stringify({...a,light:0,thumb:0})===JSON.stringify({...b,light:0,thumb:0})
const openNow={}
let marks=[]
function build(){
  marks=[]
  $('presets').replaceChildren(...A.presets.map(p=>tile(p.name,pic(p.name),same(look,p),()=>wear({...copy(p),light:look.light}))))
  $('tabs').replaceChildren(...Object.keys(A.tabs).map(t=>{const b=make('button',{textContent:t});b.setAttribute('role','tab');b.setAttribute('aria-selected',t===tab);b.onclick=()=>{tab=t;build();$('panel').scrollTop=0};return b}))
  $('panel').replaceChildren(...A.tabs[tab].filter(([,,...it])=>it.every(i=>!i.when||i.when())).map(([title,open,...items])=>{
    const key=A.kind+tab+title,box=make('details',{open:openNow[key]??!!open}),body=make('div'),reset=make('button',{textContent:'Reset',title:'Put this group back'}),paths=items.filter(i=>i.path).map(i=>i.path)
    box.ontoggle=()=>{openNow[key]=box.open}
    box.append(make('summary',{},icon(icons.open),title,reset),body)
    const moved=()=>box.classList.toggle('moved',paths.some(p=>{const a=read(look,p),b=read(origin,p);return typeof a==='number'?Math.abs(a-b)>1e-6:a!==b}));marks.push(moved)
    reset.onclick=e=>{e.preventDefault();remember();if(title==='Expression')A.feel(look,origin.mood.name,origin.mood.much);for(const p of paths)write(look,p,read(origin,p));change('all');build()}
    for(const it of items){
      if(it.when)continue
      if(it.hint){body.append(make('p',{className:'hint',textContent:it.hint}));continue}
      if(it.names){
        const pick=n=>()=>{remember();it.go(n);build()}
        body.append(it.pics?make('div',{className:'pics'},...it.names.map(n=>tile(n,pic(it.pics+'-'+n),it.on(n),pick(n)))):make('div',{className:'wide',role:'group'},...it.names.map(n=>press(make('button',{textContent:n,onclick:pick(n)}),it.on(n)))));continue
      }
      body.append(it.colour?colour(it):slider(it))
    }
    return box
  }));refresh()
}
function refresh(){for(const f of marks)f()}
function slider({path,label,a,b,does,unit,whole}){
  const home=read(A.base,path),two=!unit&&!whole&&(home-a)/(b-a)>.05&&(home-a)/(b-a)<.95,low=unit?a:two?-100:0,high=unit?b:100
  const show=v=>unit?v:two?(v<home?-100*(home-v)/(home-a):100*(v-home)/(b-home)):100*(v-a)/(b-a),real=u=>unit?u:two?(u<0?home+u/100*(home-a):home+u/100*(b-home)):a+u/100*(b-a)
  const r=make('input',{type:'range',min:low,max:high,step:1,id:'s-'+path.replace('.','-')}),n=make('input',{type:'text',className:'num',inputMode:'numeric','aria-label':label+', number'}),row=make('div',{className:'row'},make('label',{textContent:label,htmlFor:r.id,title:label}),make('div',{className:'slide'},r),n)
  const zero=(clamp(show(read(origin,path)),low,high)-low)/(high-low);row.querySelector('.slide').style.setProperty('--home',zero)
  const paint=()=>{const u=clamp(show(read(look,path)),low,high),q=(u-low)/(high-low),z=(clamp(0,low,high)-low)/(high-low);r.value=u;r.style.setProperty('--a',100*Math.min(q,z)+'%');r.style.setProperty('--b',100*Math.max(q,z)+'%');if(document.activeElement!==n)n.value=Math.round(u)+(unit??'');row.classList.toggle('moved',Math.abs(read(look,path)-read(origin,path))>(b-a)/400)}
  const put=(v,drag)=>{if(does==='mood')A.feel(look,look.mood.name,v);else write(look,path,v);change(does,drag);if(does==='mood'){for(const f of marks)f()}paint();refresh()}
  let open=false
  r.oninput=()=>{if(!open){remember();open=true}put(real(+r.value),true)};r.onchange=()=>{open=false;change(does)}
  r.ondblclick=()=>{remember();put(read(origin,path))}
  const typed=()=>{const v=parseFloat(n.value);if(Number.isFinite(v)&&Math.round(v)!==Math.round(show(read(look,path)))){remember();put(real(clamp(v,low,high)))}}
  n.onfocus=()=>n.select();n.onblur=()=>{typed();paint()}
  n.onkeydown=e=>{const d={ArrowUp:1,ArrowDown:-1}[e.key];if(d){e.preventDefault();remember();put(real(clamp(Math.round(show(read(look,path)))+d*(e.shiftKey?10:1),low,high)));n.value=Math.round(show(read(look,path)))}else if(e.key==='Enter')n.blur();else if(e.key==='Escape'){n.value=Math.round(show(read(look,path)));n.blur()}}
  marks.push(paint);return row
}
function colour({path,label,does}){
  const r=make('input',{type:'color',id:'c-'+path.replace('.','-'),value:read(look,path)}),h=make('input',{type:'text',className:'hex',maxLength:7,value:read(look,path),spellcheck:false,'aria-label':label+', code'})
  let open=false;const put=(v,drag)=>{write(look,path,v);change(does,drag);refresh()}
  r.oninput=()=>{if(!open){remember();open=true}h.value=r.value;put(r.value,true)};r.onchange=()=>{open=false;change(does)}
  h.onchange=()=>{const v=(h.value[0]==='#'?'':'#')+h.value.trim().toLowerCase();if(/^#[0-9a-f]{6}$/.test(v)){remember();r.value=v;put(v)}h.value=read(look,path)}
  return make('div',{className:'row colour'},make('label',{textContent:label,htmlFor:r.id}),make('div',{className:'swatch'},r,h))
}
const hold=on=>{held=on?{...copy(origin),light:look.light}:null;press($('before'),on);change('all')}
for(const [a,b] of [['pointerdown',true],['pointerup',false],['pointerleave',false]])$('before').addEventListener(a,()=>{if(b||held)hold(b)})
$('name').oninput=()=>{look.name=$('name').value};$('name').onkeydown=e=>{if(e.key==='Enter')$('name').blur()}
$('chance').onclick=()=>wear({...A.random(),light:look.light})
$('kinds').append(...Object.entries(kinds).map(([k,{label}])=>{const b=make('button',{textContent:label,onclick:()=>visit(k)});b.dataset.name=k;return b}))

// ---- camera
const cam={target:[0,.2,0],yaw:.6,pitch:.12,distance:1.9,fov:.46},goal=copy(cam)
const sides={Front:[0,.04],'Three-quarter':[.66,.10],Side:[Math.PI/2,.05],Back:[2.5,.16],Above:[.5,.85]}
let part='Body',side='Three-quarter'
const middle=what=>A.middle(what,held??look)
const marked=()=>{for(const b of $('views').children)press(b,b.dataset.name===side);for(const b of $('parts').children)press(b,b.dataset.name===part)}
function frame(s=side,p=part){side=s;part=p;if(sides[s]){const [y,t]=sides[s];let a=y;while(a-cam.yaw>Math.PI)a-=2*Math.PI;while(cam.yaw-a>Math.PI)a+=2*Math.PI;Object.assign(goal,{yaw:a,pitch:p==='Face'?t*.5:t})}Object.assign(goal,{distance:A.parts[p],what:p});marked()}
const button=(name,go)=>{const b=make('button',{textContent:name,onclick:go});b.dataset.name=name;return b}
$('views').append(...Object.keys(sides).map(n=>button(n,()=>frame(n))));$('parts').append(...['Body','Face'].map(n=>button(n,()=>frame(side,n))))
let clip='',since=0,went=0,halted=false,clock=0
function play(n){const to=A.moves[n];if(!to||to===clip)return;if(clip)poses.leave?.(clip,clock-since);clip=to;since=clock;if(A.from?.[n]&&goal.pitch<A.from[n]){goal.pitch=A.from[n];side='';marked()}for(const b of $('moves').children)press(b,b.dataset.name===n)}
$('pause').onclick=()=>{halted=!halted;$('pause').replaceChildren(icon(icons[halted?'play':'pause']));$('pause').title=(halted?'Play':'Pause')+'  Space'}
const canvas=$('view');let drag=null
const loose=()=>{side='';marked()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onpointermove=e=>{if(!drag)return;goal.yaw+=(e.clientX-drag[0])*.008;goal.pitch=clamp(goal.pitch+(e.clientY-drag[1])*.006,-.12,1.35);drag=[e.clientX,e.clientY];loose()}
canvas.onpointerup=canvas.onpointercancel=()=>{drag=null}
canvas.addEventListener('wheel',e=>{e.preventDefault();goal.distance=clamp(goal.distance*Math.exp(e.deltaY*.0012),.38,4)},{passive:false})
canvas.onkeydown=e=>{const d={ArrowLeft:[.15,0],ArrowRight:[-.15,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(d){e.preventDefault();goal.yaw+=d[0];goal.pitch=clamp(goal.pitch+d[1],-.12,1.35);loose()}}
addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&e.target.type!=='text'){e.preventDefault();if(!making)$(e.shiftKey?'redo':'undo').click();return}
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.type==='text')return
  if(e.key==='Escape'){shop?.shut();unfold(false)}if(e.repeat||making)return
  const k=e.key.toLowerCase();if(k==='c')hold(true);else if(k==='r')$('chance').click();else if(k===' '&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='SUMMARY'){e.preventDefault();$('pause').click()}else if(k==='f')frame(side||'Front',part==='Body'?'Face':'Body');else if(k>='1'&&k<='5')frame(Object.keys(sides)[k-1])
})
addEventListener('keyup',e=>{if(e.key.toLowerCase()==='c'&&held)hold(false)})

// ---- every frame
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;let nextBlink=2.5,lidded=0,portraying=false,ratio=Math.min(devicePixelRatio,2),slow=0,previous=0,sharp=0,alone=false
function show(now){
  const dt=now-previous;previous=now;if(!halted)clock+=Math.min(dt,100)/1000
  const t=clock,s=held??look;work(now)
  poses.sink=poses.pose(clip,still&&clip===A.still?0:Math.max(0,t-since),cat.bones,{now:still?0:t,mood:s.mood,alone:portraying}).sink;poses.feel(s.mood,cat.earRoots,cat.bones);scene.send.cloth(A.wears(s))
  const e=still||document.hidden?1:.16,mid=middle(goal.what);for(const k of ['yaw','pitch','distance'])cam[k]+=(goal[k]-cam[k])*e;cam.target=cam.target.map((v,i)=>v+(mid[i]-v)*e);const reach=.42+.58*cat.size(s)
  // He blinks now and then, and shuts his eyes where a move says so.
  {const q=still||halted?-1:t-nextBlink,b=q<0?0:q<.09?q/.09:q<.24?1-(q-.09)/.15:0,lid=Math.max(clamp(b),poses.shut??0);if(q>=0||lid||lidded){for(const y of cat.eyes)y.close(lid,s.eyes);scene.send.eyes(false);lidded=lid}if(q>.26)nextBlink=t+2.4+Math.random()*4}
  // A slow machine gets fewer pixels, never fewer frames of thought.
  if(!halted)went+=Math.min(dt,100)/1000*(poses.clips[clip].speed??0)*cat.size(s);if(dt<400)slow=slow*.95+dt*.05;if(slow>45&&ratio>1){ratio=1;slow=20}
  scene.resize(sharp||ratio)
  const size=cat.size(s),light=lightNow(),view={cam:{...cam,distance:cam.distance*reach},light,fur:s.fur,look:A.look,size,time:still?0:t,share:sharp?1:clamp((1.5/cam.distance)**1.1,.2,1),travel:went,alone,...A.scene(clip,s,alone,light)}
  scene.draw(view);return view
}
const loop=now=>{show(now);requestAnimationFrame(loop)}

// ---- pictures
const download=(url,name)=>{const a=make('a',{href:url,download:name});a.click()}
const picture=()=>{sharp=2*Math.min(devicePixelRatio,2);show(performance.now());canvas.toBlob(b=>{sharp=0;const u=URL.createObjectURL(b);download(u,(look.name||'Cat')+'.png');setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Picture saved to your downloads')})}
$('photo').onclick=picture
// ---- a 3D file of him: export.js makes it
const want={hairs:'Light',moves:'All moves'};let making=false
function unfold(on){$('models').hidden=!on;$('model').setAttribute('aria-expanded',on);if(on)offer()}
function offer(){
  const choose=(key,label,names)=>[make('span',{textContent:label}),make('div',{className:'wide',role:'group','aria-label':label},...names.map(n=>press(make('button',{textContent:n,onclick:()=>{want[key]=n;offer()}}),want[key]===n)))]
  const all=want.moves==='All moves',mb=weigh(A,furs[want.hairs],all),n=Object.keys(A.moves).length
  const credit=make('p',{},'The body under the fur was generated with Tripo. ',make('a',{href:'https://github.com/eaziym/animal-studio/blob/main/MODELS.md',target:'_blank',rel:'noopener',textContent:'Read this before selling it'}),'.')
  $('models').replaceChildren(...choose('hairs','Fur',Object.keys(furs)),...choose('moves','Moves',['All moves','This pose']),
    make('p',{textContent:`A GLB file of about ${Math.round(mb)} MB, with ${all?`a skeleton and ${n} moves`:'nothing left to move'}. Tried in Blender and three.js. Most game engines read GLB too.`}),credit,make('button',{className:'main',textContent:'Download',onclick:solid}))
}
$('model').onclick=()=>unfold($('models').hidden)
addEventListener('click',e=>{if(e.target.isConnected&&!$('solid').contains(e.target))unfold(false)},true)
async function solid(){
  if(making)return;making=true;unfold(false);const shut=['bar','library','inspector'],t=toast('Packing him up',{busy:true});for(const id of shut)$(id).inert=true
  await new Promise(r=>setTimeout(r,30))
  try{
    quick=false;const view=show(performance.now()),b=await model(A,look,{...view,cloth:()=>scene.clothNow()},{hairs:furs[want.hairs],moves:want.moves==='All moves',tell:t.say})
    const u=URL.createObjectURL(b);download(u,(look.name||'Animal')+'.glb');setTimeout(()=>URL.revokeObjectURL(u),20000);toast(`3D model saved to your downloads, ${Math.max(1,Math.round(b.size/1e6))} MB`)
  }catch(e){toast('Not saved: '+e.message,{bad:true});console.error(e)}
  for(const id of shut)$(id).inert=false;t.done();making=false
}
// ---- keeping cats
function portrait(px=176,o={}){
  const {yaw,pitch,distance,what='Face'}={...A.portrait,...o},old={cam:copy(cam),clip,since,clock,p:goal.what},g=copy(goal);Object.assign(cam,{yaw,pitch,distance});clip=A.still;since=clock=0;portraying=true
  poses.pose(clip,0,cat.bones,{mood:look.mood,alone:true});poses.feel(look.mood,cat.earRoots,cat.bones);cam.target=middle(what);goal.what=what;Object.assign(goal,cam,{what});show(performance.now())
  const c=make('canvas',{width:px,height:px}),q=Math.min(canvas.width,canvas.height);c.getContext('2d').drawImage(canvas,(canvas.width-q)/2,(canvas.height-q)/2,q,q,0,0,px,px)
  Object.assign(cam,old.cam);Object.assign(goal,g,{what:old.p});({clip,since,clock}=old);portraying=false;show(performance.now());return c.toDataURL('image/jpeg',.86)
}
const chest={
  all:()=>{try{return JSON.parse(localStorage.getItem('cats'))||[]}catch{return []}},
  set(list){try{localStorage.setItem('cats',JSON.stringify(list))}catch{throw Error('this browser is not keeping anything for this page')}},
  put(c){this.set([...this.all().filter(q=>q.name!==c.name),c].sort((a,b)=>a.name.localeCompare(b.name)))},
  drop(name){this.set(this.all().filter(q=>q.name!==name))}
}
if(home)shop=(await import('./workshop.js')).workshop({$,make,icon,icons,toast,download,show,picture,canvas,
  get page(){return A},get look(){return look},get held(){return held},get cat(){return cat},get poses(){return poses},get scene(){return scene},
  get sharp(){return sharp},set sharp(v){sharp=v},set alone(v){alone=v}})
const saves=shop?.saves??{all:async()=>chest.all(),put:async c=>chest.put(c),drop:async n=>chest.drop(n)}
async function shelf(){
  const kind=A.kind,list=(await saves.all()).filter(c=>(c.kind??'cat')===kind);if(kind!==A.kind)return
  $('mine').hidden=!list.length
  $('saved').replaceChildren(...list.map(c=>{
    const b=tile(c.name,c.thumb,false,()=>{const s=copy(A.base);for(const [k,v] of Object.entries(c))if(k in s)s[k]=v&&typeof v==='object'?{...s[k],...v}:v;wear(s)})
    const x=make('button',{className:'drop',title:'Remove '+c.name},icon(icons.close));x.onclick=async()=>{try{await saves.drop(c.name);await shelf();toast(c.name+' removed',{act:['Undo',async()=>{await saves.put(c);shelf()}]})}catch(e){toast('Not removed: '+e.message,{bad:true})}}
    return make('div',{className:'keep'},b,x)
  }))
}
$('save').onclick=async()=>{look.name=$('name').value.trim()||'Cat';$('name').value=look.name;try{await saves.put({...look,thumb:portrait()});origin=copy(look);build();await shelf();toast(look.name+' saved')}catch(e){toast('Not saved: '+e.message,{bad:true})}}

try{await bring('cat',home?null:q=>{words.textContent=q<1?`Fetching the cat: ${Math.floor(100*q)}%`:brushing})}catch(e){stop('The cat could not be read: '+e.message);throw e}
wear(opened.cat.base,true);frame();Object.assign(cam,goal);tools();await scene.ready
requestAnimationFrame(now=>{previous=now;loop(now);$('loading').classList.add('done')})
window.studio={get cat(){return cat},get scene(){return scene},get poses(){return poses},get page(){return A},get presets(){return A.presets},get moods(){return A.moods},feel:(...a)=>A.feel(...a),cam,goal,frame,play,wear,visit,change,build,portrait,get look(){return look},show,get develop(){return shop?.develop},get order(){return shop?.order},model:(o={})=>{quick=false;const view=show(performance.now());return model(A,look,{...view,cloth:()=>scene.clothNow()},o)},halt(on){halted=on},at(t){since=0;clock=t}}
