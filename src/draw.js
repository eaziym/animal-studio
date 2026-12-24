// Draws the animal with WebGL 2. The hair is the game's: one ribbon per hair,
// bent through three stations, lit by the same lamps through the same shade.
// An animal may bring two more drawn shapes, for sitting and for standing up.
const common=`
precision highp float;precision highp int;
uniform mat4 view;uniform vec3 eye;uniform float size,time,pixel;
uniform vec4 bones[126];uniform vec3 ambient,lampTint[8];uniform vec4 lamps[8];uniform int lampCount;uniform float gain;
// A place on Wick's own legs, whatever length this cat's are.
uniform vec3 elbow;vec3 onWick(vec3 q){return vec3(q.x,q.y+min(q.y,elbow.x)*elbow.y,q.z-elbow.z);}
// Seated, the fur over the elbow closes round the foreleg instead of hanging off the belly.
vec3 sleeve(vec3 at,float on){vec3 q=onWick(at);vec2 d=vec2(q.x-33.*sign(q.x),q.z-71.-max(0.,q.y-108.));return vec3(-d.x,0.,-d.y)*on*.46*smoothstep(74.,104.,q.y)*smoothstep(168.,120.,q.y)*smoothstep(64.,30.,length(d))*smoothstep(3.,15.,abs(q.x));}
// The forelegs' own brown, which the belly fur covers until he sits. It fades out below the shoulder.
// A cat without dark legs only has a little shade there.
uniform float brown;vec3 foreleg(vec3 at,float on){vec3 q=onWick(at);float s=on*brown*smoothstep(4.,24.,abs(q.x)-26.*smoothstep(118.,196.,q.y))*smoothstep(166.,120.,q.y)*smoothstep(8.,50.,q.z)*smoothstep(40.,72.,q.y);return mix(vec3(1.),vec3(.40,.33,.29),s);}
vec3 film(vec3 c,float exposure){vec3 x=max(vec3(.00001),c*exposure);x=x*(1.84*x+.16)/(x*(1.82*x+.76)+.19);x=sqrt(clamp(x,0.,1.));return mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,.955)*vec3(1.012,.991,.951);}
`
const shaped='#version 300 es\n#define SHAPES\n',plainly='#version 300 es\n'
const hairVertex=`${common}
layout(location=0) in vec2 corner;layout(location=1) in vec3 A;layout(location=2) in vec3 B;layout(location=3) in vec3 C;
layout(location=8) in vec4 joints;layout(location=9) in vec4 weights;layout(location=4) in vec4 low;layout(location=5) in vec4 high;layout(location=6) in vec4 lie;layout(location=7) in vec4 free;
#ifdef SHAPES
layout(location=10) in vec4 foldA;layout(location=11) in vec4 foldB;layout(location=12) in vec4 foldC;layout(location=13) in vec4 riseA;layout(location=14) in vec4 riseB;layout(location=15) in vec4 riseC;
uniform vec2 limits;
#endif
uniform vec3 shapes,napeShift;uniform vec4 nape;uniform float seal,fur;
uniform float spread,root,tip,shine,cool,vary,veil,dark,fade,bounce,fill,rim,droop,hang,tuck;
out vec3 vColor;out vec4 vCover;
void main(){
  vec4 m0=vec4(0),m1=vec4(0),m2=vec4(0);for(int i=0;i<4;i++){int j=int(joints[i]*255.+.5)*3;float w=weights[i];m0+=bones[j]*w;m1+=bones[j+1]*w;m2+=bones[j+2]*w;}
  float sum=max(.001,dot(weights,vec4(1.))),k0=.001*size/sum;
  #define CARRY(p,w) vec3(dot(m0,vec4(p,w)),dot(m1,vec4(p,w)),dot(m2,vec4(p,w)))
  vec3 at0=A,at1=B,at2=C,sides=lie.xyz*2.-1.;float o0=lie.w,o1=free.x,o2=free.y;
#ifdef SHAPES
  // Cut hair keeps the way it moves between the shapes, over its own length.
  float cut=free.z*3.984375,sit=mix(shapes.y,shapes.x,smoothstep(-14.,14.,A.x))*limits.x,up=shapes.z*limits.y;
  at0+=foldA.xyz*sit+riseA.xyz*up;at1+=(foldA.xyz+(foldB.xyz-foldA.xyz)*cut)*sit+(riseA.xyz+(riseB.xyz-riseA.xyz)*cut)*up;at2+=(foldA.xyz+(foldC.xyz-foldA.xyz)*cut)*sit+(riseA.xyz+(riseC.xyz-riseA.xyz)*cut)*up;
  // Hair that was in his own shade on all fours comes out into the light when he sits.
  float seat=sit/limits.x;o1+=max(0.,free.w-o1)*seat;o2+=max(0.,free.w-o2)*seat;o0+=max(0.,free.w*.7-o0)*seat;
  sides=mix(sides,vec3(foldA.w,foldB.w,foldC.w),shapes.z);o0=mix(o0,riseA.w,shapes.z);o1=mix(o1,riseB.w,shapes.z);o2=mix(o2,riseC.w,shapes.z);
#endif
  vec3 in3=sleeve(A,tuck),a=CARRY(at0+in3,1.)*k0,b=CARRY(at1+in3,1.)*k0,c=CARRY(at2+in3,1.)*k0,free3=CARRY(sides,0.)/sum;
  // The hair of a bowed nape turns with the skin, further than its joints say.
  if(nape.w!=0.){vec3 q=A-napeShift;float g=nape.w*smoothstep(236.,250.,q.y)*smoothstep(292.,272.,q.y)*smoothstep(112.,94.,q.z)*smoothstep(66.,44.,abs(q.x)),cg=cos(g),sg=sin(g);
  #define LEVEL(v) ((v)*cg+cross(nape.xyz,v)*sg+nape.xyz*dot(nape.xyz,v)*(1.-cg))
  b=a+LEVEL(b-a);c=a+LEVEL(c-a);free3=LEVEL(free3);}
  vec3 lean=normalize(free3+vec3(0,.0001,0));float t=corner.y,s=corner.x,reach=length(c-a);
  // Seated, the belly swings up in front: only the bib between the forelegs stays long.
  vec3 Q=onWick(A);float edge=abs(Q.x)-26.*smoothstep(118.,196.,Q.y),skirt=tuck*smoothstep(6.,24.,edge)*smoothstep(222.,148.,Q.y)*smoothstep(6.,46.,Q.z),less=1.-skirt*(.20+.40*fract(high.w*7.3));b=a+(b-a)*less;c=a+(c-a)*less;reach*=less;
  vec3 leg=foreleg(A,tuck);
  // Hair combed on a standing cat answers to the new down when a joint turns.
  vec3 pull=(vec3(0,-1.-hang,0)-normalize(CARRY(vec3(0,-1,0),0.)))*droop*(1.-shapes.z);pull-=lean*min(0.,dot(pull,lean))*.85;
  float heavy=smoothstep(.006,.045,reach/size);
  #define FALL(q) (a+normalize((q-a)+pull*length(q-a)*heavy+vec3(0,0,.0000001))*length(q-a))
  b=mix(b,FALL(b),.5);c=FALL(c);
  c+=vec3(sin(time*2.1+a.z*23.+high.w*2.2),sin(time*1.7+a.x*19.)*.45,sin(time*1.33+a.z*17.+high.w))*reach*.022;
  vec3 k=b*2.-(a+c)*.5;float r=1.-t;vec3 p=a*r*r+k*r*t*2.+c*t*t;
  vec3 along=normalize((k-a)*r+(c-k)*t+vec3(0,.000001,0)),ray=p-eye;float range=length(ray);vec3 dir=ray/range;
  vec3 side=normalize(cross(along,dir)+vec3(.000001,0,0));
  float width=low.w*.002*mix(1.,.14,smoothstep(.2,1.,t))*spread*size,px=range*pixel*1.1,drawn=max(width,px);
  p+=side*s*drawn*.5;
  vec3 across=normalize(-dir-along*dot(-dir,along)+.00001),n=normalize(lean+across*.12);
  float deep=smoothstep(0.,.85,t);vec3 tint=mix(low.xyz,high.xyz,smoothstep(.1,.9,t))*leg,pigment=tint*tint;float pale=dot(pigment,vec3(.3,.5,.2));
  float open=mix(mix(o0,o1,smoothstep(0.,.5,t)),o2,smoothstep(.5,1.,t)),thin=mix(1.,1.-bounce,smoothstep(.02,.45,pale));
  float lift=mix(dark,tip,smoothstep(seal,fur,pale)),shade=mix(min(root,lift),lift,deep)*(1.+(high.w-.5)*2.*vary);
  vec3 lit=vec3(0);
  for(int i=0;i<lampCount;i++){
    vec3 d=lamps[i].xyz-p;float q=dot(d,d),fall=max(0.,1.-q/lamps[i].w);vec3 to=d/sqrt(q+.01);
    float facing=dot(to,n),glow=pow(max(0.,dot(to,dir)),4.)*deep*.55,ta=dot(to,along),sh=pow(max(0.,1.-ta*ta),8.)*.10*shine*max(0.,facing+.3);
    lit+=lampTint[i]*fall*fall*(max(0.,facing*.75+.25)*.63+.37+glow+sh)*mix(1.,pow(clamp(open+dot(free3,to),.02,1.),thin),veil)/(q+.57);
  }
  float clear=mix(1.,pow(clamp(open*1.7,.03,1.),thin),veil)*fill,sky=(n.y*.157+.302)*(clamp(p.y,0.,.63)*.28+.47)*clear+.079+n.y*.047;
  vec3 plain=lit/(lit*.21+1.)*gain,soft=mix(plain,dot(plain,vec3(.38,.44,.18))*vec3(1.08,1.,.86),cool*.6),lighting=ambient*sky+soft;
  float base=shade*(shade*.21+.79);vec3 result=pigment*base*lighting;
  result+=(soft*vec3(.39,.32,.25)+lighting*.073)*pow(clamp(1.-abs(dot(lean,dir)),0.,1.),3.)*shade*deep*(pigment+.015)*rim;
  vColor=result;vCover=vec4(s,pow(min(1.,width/drawn),.5)*smoothstep(1.04,fade,t),width/px,high.w*.72+.06);
  gl_Position=view*vec4(p,1.);
}`
const hairFragment=`${common}
uniform float exposure;in vec3 vColor;in vec4 vCover;out vec4 o;
void main(){if((1.-abs(vCover.x))*max(1.,vCover.z)*1.4<.35||vCover.y<vCover.w)discard;o=vec4(film(vColor,exposure),1.);}`
const skinVertex=`${common}
layout(location=0) in vec3 P;layout(location=1) in vec3 N;layout(location=2) in vec3 tone;layout(location=3) in vec2 kind;layout(location=4) in vec4 joints;layout(location=5) in vec4 weights;
#ifdef SHAPES
layout(location=6) in vec3 foldP;layout(location=7) in vec3 foldN;layout(location=8) in vec3 riseP;layout(location=9) in vec3 riseN;
#endif
uniform vec3 shapes;uniform float tuck;out vec3 p,n,c,warm;out vec2 what;
void main(){
  vec4 m0=vec4(0),m1=vec4(0),m2=vec4(0);for(int i=0;i<4;i++){int j=int(joints[i]+.5)*3;m0+=bones[j]*weights[i];m1+=bones[j+1]*weights[i];m2+=bones[j+2]*weights[i];}
  vec3 at=P,face=N;
#ifdef SHAPES
  float sit=mix(shapes.y,shapes.x,smoothstep(-14.,14.,P.x));at+=foldP*sit+riseP*shapes.z;face+=foldN*sit+riseN*shapes.z;
#endif
  vec4 q0=vec4(kind.y<.5?at+sleeve(P,tuck):at,1.);p=vec3(dot(m0,q0),dot(m1,q0),dot(m2,q0))*.001*size;n=normalize(vec3(dot(m0.xyz,face),dot(m1.xyz,face),dot(m2.xyz,face)));c=tone*(kind.y<.5?foreleg(P,tuck):vec3(1.));what=kind;warm=vec3(0);
  for(int i=0;i<lampCount;i++){vec3 d=lamps[i].xyz-p;float q=dot(d,d),f=max(0.,1.-q/lamps[i].w);warm+=lampTint[i]*f*f*(.37+.63*max(0.,dot(d,n))/sqrt(q+.01))/(q+.57);}
  gl_Position=view*vec4(p,1.);
}`
// kind.x: brightness baked into the skin. kind.y: 1 wet leather, 2 cloth, 3 eye.
const skinFragment=`${common}
uniform float exposure;in vec3 p,n,c,warm;in vec2 what;out vec4 o;
void main(){
  vec3 N=normalize(n),dir=normalize(p-eye);float sky=(.47+.28*clamp(p.y,0.,.63));
  float amb=.073+sky*(.32+.14*N.y)+.049*N.y,ao=what.x*(.79+.21*what.x);
  vec3 lamp=warm/(warm*.21+1.)*gain,r=c*c*ao*(ambient*amb+lamp);
  if(what.y>.5&&what.y<1.5||what.y>2.5){
    float nd=max(0.,-dot(N,dir));vec3 mirror=dir+N*2.*nd,key=normalize(vec3(.235,.31,.24)-dir*1.43);float src=max(0.,dot(N,key));
    r+=ambient/1.01*vec3(.52,.36,.29)*1.6*smoothstep(.19,.76,mirror.y)*.11*(what.y<1.5?.55:.5)+vec3(1.,.86,.64)*(what.y<1.5?pow(src,90.)*.16+pow(src,18.)*.035:(pow(src,545.)*1.34+pow(src,51.)*.047)*.25);
  }
  o=vec4(film(r,exposure),1.);
}`
const stageVertex=`${common}
layout(location=0) in vec2 q;uniform float floorMode;uniform mat4 inverseView;out vec3 p;out vec2 uv;
void main(){uv=q;if(floorMode>.5){p=vec3(q.x*9.,0.,q.y*9.);gl_Position=view*vec4(p,1.);}else{vec4 f=inverseView*vec4(q,1.,1.);p=f.xyz/f.w;gl_Position=vec4(q,.9999,1.);}}`
const stageFragment=`${common}
uniform float exposure,floorMode,lane,travel,walking;uniform vec3 far,near;uniform vec4 shadow;in vec3 p;in vec2 uv;out vec4 o;
float h(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5);}
float ns(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
uniform sampler2D soft,street,paving;
const float high=.55; // the street was photographed from this height, in metres
vec2 around(vec3 d){return vec2(atan(d.x,d.z)/6.2831853+.5,.5-asin(clamp(d.y,-1.,1.))/3.1415927);}
vec3 lens(vec3 d,float blur){vec3 c=textureLod(soft,around(d),blur).rgb;return pow(c,vec3(2.2))*2.5;}
vec3 sky(vec3 d,float blur){return lane>.5?lens(d,blur):mix(near,far,smoothstep(-.12,.55,d.y));}
vec3 show(vec3 c){float g=h(gl_FragCoord.xy)-.5;return (lane>.5?pow(clamp(c,0.,1.),vec3(1./2.2)):film(c,1.))+g/200.;}
void main(){
  vec3 d=normalize(p-eye);
  if(floorMode<.5){o=vec4(show(sky(d,0.)),1.);return;}
  float r=length(p.xz);vec2 g=(p.xz-vec2(0,shadow.y))/shadow.zw;float under=exp(-dot(g,g)*1.5)*shadow.x;
  if(lane>.5){
    vec3 down=normalize(vec3(p.x,-high,p.z)),still=pow(texture(street,around(down)).rgb,vec3(2.2)),far2=lens(down,0.);
    // While he walks the stones pass under him and the light on them stays.
    vec2 t=(p.xz+vec2(0,travel))/(2.*high*.8);float stones=texture(paving,t).r;vec3 pass=lens(down,3.)*stones*stones*4.;
    vec3 c=mix(mix(still,pass,walking),far2,smoothstep(.75,1.7,r+max(0.,length(p-eye)-2.2)*.3));
    c=mix(c,sky(d,0.),smoothstep(1.5,5.,r));
    o=vec4(show(c*(1.-under)),1.);return;
  }
  float grain=ns((p.xz+vec2(0,travel))*21.)*.35+ns((p.xz+vec2(0,travel))*63.)*.25+ns((p.xz+vec2(0,travel))*4.)*.4;vec3 warm=vec3(0);
  for(int i=0;i<lampCount;i++){vec3 L=lamps[i].xyz-p;float q=dot(L,L),f=max(0.,1.-q/lamps[i].w);warm+=lampTint[i]*f*f*(.37+.63*max(0.,L.y)/sqrt(q+.01))/(q+.57);}
  vec3 stone=mix(near*1.1+.25,vec3(.62),.4)*(.93+.14*grain),c=stone*stone*(ambient*.38+warm*gain)*(1.-under);
  o=vec4(mix(film(c,exposure),show(sky(normalize(vec3(d.x,0.,d.z)),0.)),smoothstep(1.4,6.2,r)),1.);
}`

const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[4*c+r]+=a[4*k+r]*b[4*c+k];return o}
function invert(m){ // general 4x4
  const a=[...m],o=new Float32Array(16);for(let i=0;i<4;i++)o[5*i]=1
  for(let c=0;c<4;c++){let p=c;for(let r=c+1;r<4;r++)if(Math.abs(a[4*c+r])>Math.abs(a[4*c+p]))p=r
    for(let k=0;k<4;k++){[a[4*k+c],a[4*k+p]]=[a[4*k+p],a[4*k+c]];[o[4*k+c],o[4*k+p]]=[o[4*k+p],o[4*k+c]]}
    const d=a[5*c];for(let k=0;k<4;k++){a[4*k+c]/=d;o[4*k+c]/=d}
    for(let r=0;r<4;r++)if(r!==c){const f=a[4*c+r];for(let k=0;k<4;k++){a[4*k+r]-=f*a[4*k+c];o[4*k+r]-=f*o[4*k+c]}}}
  return o
}
const norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
function camera({target,yaw,pitch,distance,fov},aspect){
  const e=[target[0]+distance*Math.cos(pitch)*Math.sin(yaw),target[1]+distance*Math.sin(pitch),target[2]+distance*Math.cos(pitch)*Math.cos(yaw)];e[1]=Math.max(.02,e[1])
  const z=norm(e.map((v,i)=>v-target[i])),x=norm(cross([0,1,0],z)),y=cross(z,x),f=1/Math.tan(fov/2),n=.02,far=30
  const V=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])
  return {eye:e,view:mul(new Float32Array([-f/aspect,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]),V)}
}

// Pictures of the street, shared by every animal drawn on this canvas.
const streets=new WeakMap()
export function stage(canvas,cat,poses){
  const gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
  if(!gl)throw Error('This page needs WebGL 2')
  const program=(v,f)=>{
    const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
    const at={};return {p,u:n=>n in at?at[n]:at[n]=gl.getUniformLocation(p,n)}
  }
  const own=cat.shapes,head=own?shaped:plainly,hairP=program(head+hairVertex,plainly+hairFragment),skinP=program(head+skinVertex,plainly+skinFragment),stageP=program(plainly+stageVertex,plainly+stageFragment)
  const buffer=(data,use=gl.DYNAMIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,use);return b}
  const vao=f=>{const a=gl.createVertexArray();gl.bindVertexArray(a);f();gl.bindVertexArray(null);return a}
  const attr=(i,n,type,norm,stride,at,each)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type,norm,stride,at);if(each)gl.vertexAttribDivisor(i,1)}
  // hair
  const rows=5,strip=[];for(let i=0;i<rows;i++)strip.push(-1,i/(rows-1),1,i/(rows-1))
  const ribbon=buffer(new Float32Array(strip),gl.STATIC_DRAW),lines=buffer(cat.stations),traits=buffer(cat.traits)
  const hairA=vao(()=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,ribbon);attr(0,2,gl.FLOAT,false,0,0)
    gl.bindBuffer(gl.ARRAY_BUFFER,lines);for(let i=0;i<3;i++)attr(1+i,3,gl.FLOAT,false,36,12*i,1)
    gl.bindBuffer(gl.ARRAY_BUFFER,traits);for(let i=0;i<4;i++)attr(4+i,4,gl.UNSIGNED_BYTE,true,24,8+4*i,1);attr(8,4,gl.UNSIGNED_BYTE,true,24,0,1);attr(9,4,gl.UNSIGNED_BYTE,true,24,4,1)
    if(own)for(const [k,at] of [['hairFold',10],['hairRise',13]]){buffer(own[k],gl.STATIC_DRAW);for(let i=0;i<3;i++)attr(at+i,4,gl.SHORT,true,24,8*i,1)}
  })
  // skin, scarf and eyes share one format: place, normal, colour, kind
  const mesh=()=>{const b=gl.createBuffer(),e=gl.createBuffer();return {b,e,n:0,a:vao(()=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);attr(0,3,gl.FLOAT,false,76,0);attr(1,3,gl.FLOAT,false,76,12);attr(2,3,gl.FLOAT,false,76,24);attr(3,2,gl.FLOAT,false,76,36);attr(4,4,gl.FLOAT,false,76,44);attr(5,4,gl.FLOAT,false,76,60);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e)})}}
  const fillMesh=(m,data,index)=>{gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);if(index){gl.bindVertexArray(m.a);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);gl.bindVertexArray(null);m.n=index.length}}
  const split=q=>{const o=new Uint32Array(q.length/4*6);for(let i=0,k=0;i<q.length;i+=4){o[k++]=q[i];o[k++]=q[i+1];o[k++]=q[i+2];o[k++]=q[i];o[k++]=q[i+2];o[k++]=q[i+3]}return o}
  const skin=mesh(),cloth=mesh(),eyes=mesh(),skinData=new Float32Array(cat.points*19);let skinIndex=split(cat.quad)
  if(own){
    const d=new Float32Array(12*cat.points);for(let i=0;i<cat.points;i++)for(let h=0;h<3;h++){const j=3*i+h,k=12*i+h;d[k]=own.fold[j];d[k+3]=own.foldNrm[j]-cat.nrm[j];d[k+6]=own.rise[j];d[k+9]=own.riseNrm[j]-cat.nrm[j]}
    gl.bindVertexArray(skin.a);buffer(d,gl.STATIC_DRAW);for(let i=0;i<4;i++)attr(6+i,3,gl.FLOAT,false,48,12*i);gl.bindVertexArray(null)
  }
  const square=buffer(new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW),stageA=vao(()=>{gl.bindBuffer(gl.ARRAY_BUFFER,square);attr(0,2,gl.FLOAT,false,0,0)})
  const picture=(unit,file,mips,name)=>{const t=gl.createTexture(),im=new Image();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([20,26,48,255]))
    return new Promise(ok=>{im.onload=()=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);if(mips)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(name!=='paving')gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);ok()};im.onerror=ok;im.src='data/'+file})}
  gl.useProgram(stageP.p);['soft','street','paving'].forEach((n,i)=>gl.uniform1i(stageP.u(n),i))
  if(!streets.has(canvas))streets.set(canvas,Promise.all([picture(0,'lane-soft.jpg',true,'soft'),picture(1,'lane.jpg',false,'street'),picture(2,'paving.jpg',true,'paving')]));const ready=streets.get(canvas)
  let clothData,wearing=true;const rows4=new Float32Array(12*(poses.joints+1))
  const sendEyes=index=>{
    const n=cat.eyes.reduce((t,e)=>t+e.pos.length/3,0),d=new Float32Array(n*19),q=[];let k=0,b=0
    for(const e of cat.eyes){for(const i of e.quad)q.push(b+i);for(let i=0;i<e.pos.length/3;i++,k+=19){d.set(e.pos.slice(3*i,3*i+3),k);d.set(e.nrm.slice(3*i,3*i+3),k+3);d.set(e.col.slice(3*i,3*i+3),k+6);d[k+9]=e.shade[i];d[k+10]=0;d[k+11]=poses.head;d[k+15]=1}b+=e.pos.length/3}
    fillMesh(eyes,d,index?split(q):null)
  }
  const send={
    hair(){gl.bindBuffer(gl.ARRAY_BUFFER,lines);gl.bufferSubData(gl.ARRAY_BUFFER,0,cat.stations,0,9*cat.ready);if(own){gl.bindBuffer(gl.ARRAY_BUFFER,traits);gl.bufferSubData(gl.ARRAY_BUFFER,0,cat.traits,0,24*cat.ready)}},
    paint(){gl.bindBuffer(gl.ARRAY_BUFFER,traits);gl.bufferSubData(gl.ARRAY_BUFFER,0,cat.traits,0,24*cat.tinted)},
    skin(under=1.35){
      for(let i=0,k=0;i<cat.points;i++,k+=19){const j=3*i,wet=(cat.wet??cat.leather)[i]>128;for(let h=0;h<3;h++){skinData[k+h]=cat.pos[j+h];skinData[k+3+h]=cat.nrm[j+h];skinData[k+6+h]=(cat.skinTint??cat.col)[j+h]}
        const pale=wet?0:Math.min(1,Math.max(0,(cat.col[j+1]**2-.02)/.30));skinData[k+9]=cat.shade[i]*(1+(under-1)*pale);skinData[k+10]=wet?1:0;for(let h=0;h<4;h++){skinData[k+11+h]=cat.pj[4*i+h];skinData[k+15+h]=cat.pw[4*i+h]}}
      fillMesh(skin,skinData,skinIndex);skinIndex=null
    },
    // The scarf comes from the clip already hanging, so it rides no joint.
    cloth(on){
      wearing=on&&cat.cloth.length>0;if(!wearing)return;const n=cat.cloth.length/11,C=cat.cloth,R=poses.out,k=12*poses.neck;clothData??=new Float32Array(n*19)
      for(let i=0;i<n;i++){const a=11*i,o=19*i,N=[C[a+3],C[a+4],C[a+5]];for(let h=0;h<3;h++){clothData[o+h]=poses.cloth[3*i+h]+cat.clothMove[3*i+h];clothData[o+3+h]=R[k+h]*N[0]+R[k+3+h]*N[1]+R[k+6+h]*N[2];clothData[o+6+h]=C[a+6+h]}clothData[o+1]+=poses.sink??0;clothData[o+9]=C[a+9];clothData[o+10]=2;clothData[o+11]=poses.joints;clothData[o+15]=1}
      fillMesh(cloth,clothData,cloth.n?null:split(Uint32Array.from({length:n},(_,i)=>i)))
    },
    eyes:sendEyes
  }
  return {
    gl,send,ready,
    eyeOf:cam=>camera(cam,1),
    clothNow(){const n=cat.cloth.length/11,at=new Float32Array(3*n),nrm=new Float32Array(3*n),col=new Float32Array(3*n);for(let i=0;i<n;i++)for(let h=0;h<3;h++){at[3*i+h]=clothData[19*i+h];nrm[3*i+h]=clothData[19*i+3+h];col[3*i+h]=clothData[19*i+6+h]}return {at,nrm,col}},
    resize(ratio){const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}},
    draw({cam,light,fur,look,size,time,share,shadow,travel=0,walking=0,hang=0,tuck=0,brown=1,shapes=[0,0,0],alone=false}){
      for(let j=0;j<=poses.joints;j++)for(let h=0;h<3;h++)for(let c=0;c<4;c++)rows4[12*j+4*h+c]=poses.out[12*j+3*c+h]
      const {eye,view}=camera(cam,canvas.width/canvas.height),near=2*Math.tan(cam.fov/2)/canvas.height
      gl.viewport(0,0,canvas.width,canvas.height);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      const use=p=>{
        gl.useProgram(p.p);gl.uniformMatrix4fv(p.u('view'),false,view);gl.uniform3fv(p.u('eye'),eye);gl.uniform1f(p.u('size'),size);gl.uniform1f(p.u('brown'),brown);gl.uniform1f(p.u('time'),time);gl.uniform1f(p.u('pixel'),near);const [,ey,ez]=cat.bones.foreL[0];gl.uniform3f(p.u('elbow'),ey,107.36/ey-1,ez-73.68)
        gl.uniform4fv(p.u('bones'),rows4);gl.uniform3fv(p.u('ambient'),light.ambient);gl.uniform1i(p.u('lampCount'),light.lamps.length);gl.uniform4fv(p.u('lamps'),light.lamps.flatMap(l=>[...l.at,l.reach]));gl.uniform3fv(p.u('lampTint'),light.lamps.flatMap(l=>l.tint));gl.uniform1f(p.u('gain'),light.gain);gl.uniform1f(p.u('exposure'),light.exposure)
      }
      use(stageP);gl.uniform1f(stageP.u('lane'),light.lane);gl.uniform3fv(stageP.u('far'),light.far);gl.uniform3fv(stageP.u('near'),light.near);gl.uniform4fv(stageP.u('shadow'),shadow);gl.uniform1f(stageP.u('travel'),travel);gl.uniform1f(stageP.u('walking'),walking);gl.uniformMatrix4fv(stageP.u('inverseView'),false,invert(view))
      gl.bindVertexArray(stageA);gl.depthMask(false);gl.uniform1f(stageP.u('floorMode'),0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true);gl.uniform1f(stageP.u('floorMode'),1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
      if(alone)return 0
      use(skinP);gl.uniform1f(skinP.u('tuck'),tuck);gl.uniform3fv(skinP.u('shapes'),shapes);for(const m of [skin,wearing&&cloth,eyes])if(m){gl.bindVertexArray(m.a);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)}
      use(hairP);const n=Math.ceil(cat.count*Math.min(share,cat.ready/cat.count,cat.tinted/cat.count))
      const now={seal:.02,fur:.32,cool:.5,vary:.12,veil:1,dark:.95,fade:.45,bounce:.45,fill:1,rim:.5,droop:1,...look,hang,tuck,root:fur.root,tip:fur.tip,shine:fur.shine,spread:fur.thick*(n/cat.count)**-.8}
      for(const k of ['seal','fur','spread','root','tip','shine','cool','vary','veil','dark','fade','bounce','fill','rim','droop','hang','tuck'])gl.uniform1f(hairP.u(k),now[k])
      gl.uniform3fv(hairP.u('shapes'),shapes);gl.uniform4fv(hairP.u('nape'),poses.nape??[1,0,0,0]);gl.uniform3fv(hairP.u('napeShift'),cat.napeShift??[0,0,0]);if(own)gl.uniform2f(hairP.u('limits'),own.limit,own.riseLimit)
      gl.bindVertexArray(hairA);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,2*rows,n);gl.bindVertexArray(null)
      return n
    }
  }
}
