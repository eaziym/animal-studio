// How a dog moves: his body, the order of his feet and the gallop. Bundled from
// the game this studio grew out of, so names like "the story" refer to it. The
// code from math.js, terrain.js, humanMesh.js, humanRig.js, animalMesh.js,
// animalRig.js and pugGait.js is Shibati's (MIT, see LICENSE-SHIBATI.txt).

const PI=Math.PI, TAU=2*PI, {min,max,floor,abs,sin,cos,sqrt,hypot,exp}=Math;
const clamp=(v,lo=0,hi=1)=>max(lo,min(hi,v)), mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,v){let t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
function rng(seed){
  let i=seed|0;
  return function(a=0,b=1){i=(Math.imul(i,1664525)+1013904223)|0;return a+(b-a)*(i>>>0)/4294967296}
}
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const times=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>times(a,1/(sqrt(dot(a,a))||1));
const blend$1=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
function tint(c,t){return (min(255,(c>>16)*t)<<16)|(min(255,((c>>8)&255)*t)<<8)|min(255,(c&255)*t)}
const M={plain:0,skin:27,hair:28,fur:32};
const stride=16;

function rgb(r,g,b){
  return (clamp(r,0,255)<<16)|(clamp(g,0,255)<<8)|floor(clamp(b,0,255))
}
function colorMix(a,b,t){
  return rgb(mix(a>>16,b>>16,t),mix((a>>8)&255,(b>>8)&255,t),mix(a&255,b&255,t))
}

// Generate surfaces from a parametric grid. Each sample contains a position,
// occlusion, pigment, optional smooth normal and optional texture coordinates.
// The grid includes a matched seam on closed contours.
function grid$1(f,width,height,material,color,point,wrap=false,outward=null,solid=false){
  const verts=[],world=f.w;
  const start=solid?world.cell(0,0).n:0;
  const columns=wrap?width:width+1;
  for(let j=0;j<=height;j++){
    const row=[];
    for(let i=0;i<columns;i++){
      const p=point(i/width,j/height,i,j);
      row.push({
        pos:f.at(...p),normal:p[5]?f.dir(p[5]):null,
        shade:p[3]??1,color:p[4]??color,u:p[6]??i/width,v:p[7]??j/height
      });
    }
    verts.push(row);
  }
  for(let j=0;j<=height;j++){
    const row=verts[j];
    for(let i=0;i<columns;i++){
      const item=row[i];
      if(item.normal)continue
      const left=wrap?(i+columns-1)%columns:max(0,i-1);
      const right=wrap?(i+1)%columns:min(columns-1,i+1);
      const du=sub(row[right].pos,row[left].pos);
      const dv=sub(verts[min(height,j+1)][i].pos,verts[max(j-1,0)][i].pos);
      let n=unit(wrap?cross(dv,du):cross(du,dv));
      if(outward&&dot(n,outward)<0)n=times(n,-1);
      if(!dot(n,n))n=outward||[0,0,1];
      item.normal=n;
    }
    if(wrap)row.push({...row[0],u:1});
  }
  for(let j=1;j<=height;j++){
    const previous=verts[j-1],row=verts[j];
    for(let i=1;i<=width;i++){
      const a=previous[i-1],b=previous[i],c=row[i],d=row[i-1];
      if(world.emit(a.pos,b.pos,c.pos,d.pos,material,a.color,
        [a.shade,b.shade,c.shade,d.shade],[a.u,a.v,b.u-a.u,d.v-a.v],
        [a.normal,b.normal,c.normal,d.normal])===false)continue
      // The ordinary street builder uses flat pigment and rectangular UVs.
      // Skin and hair need a gradual colour change and freely flowing grain.
      const cell=world.cell((a.pos[0]+c.pos[0])*.5,(a.pos[2]+c.pos[2])*.5);
      const data=cell.buffer;
      let k=cell.n-4*stride;
      for(const sample of [a,b,c,d]){
        const col=sample.color;
        data[k+6]=sample.u;data[k+7]=sample.v;
        data[k+9]=(col>>16)/255;
        data[k+10]=((col>>8)&255)/255;
        data[k+11]=(col&255)/255;
        k+=stride;
      }
    }
  }
  if(!solid)return
  // Close the actual sampled contours, including the folds in a sleeve
  // and the underside of a shoe. Flat seams and paint remain overlays.
  if(wrap){
    for(const j of [0,height]){
      const row=verts[j];
      const centre=[0,1,2].map(k=>row.slice(0,width).reduce((v,q)=>v+q.pos[k],0)/width);
      for(let i=0;i<width;i++){
        const a=row[i],b=row[i+1];
        const first=j?a:b,last=j?b:a;
        world.emit(centre,first.pos,last.pos,last.pos,material,a.color,.68*a.shade);
      }
    }
  }else {
    // An apron needs a back as well as an edge. Keep its full 2.4 mm
    // return under the binding. Both sides take the same leg weights.
    const inside=verts.map(row=>row.map(v=>sub(v.pos,times(v.normal,.0024))));
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      const row=inside[j],next=inside[j+1];
      world.emit(row[i],next[i],next[i+1],row[i+1],material,color,.74);
    }
    function hem(x,y,u,v){
      world.emit(verts[y][x].pos,verts[v][u].pos,inside[v][u],inside[y][x],material,color,.82);
    }
    for(let i=0;i<width;i++){
      hem(i+1,0,i,0);
      hem(i,height,i+1,height);
    }
    for(let j=0;j<height;j++){
      hem(0,j,0,j+1);
      hem(width,j+1,width,j);
    }
  }
  f.volumes?.push([start,world.cell(0,0).n]);
}

// A tapered, curved ribbon, useful for eyebrow hairs and fine creases.
function filament(f,samples,normal,material,color){
  const pairs=[];
  for(let j=0;j<samples.length;j++){
    const p=samples[j];
    const along=sub(samples[min(j+1,samples.length-1)],samples[max(0,j-1)]);
    const wing=times(unit(cross(along,normal)),p[3]);
    pairs.push([sub(p,wing),plus(p,wing)]);
  }
  grid$1(f,1,samples.length-1,material,color,(_,t,i,j)=>[
    ...pairs[j][i],samples[j][4]??1,undefined,normal,i,t
  ]);
}

// The rest models use millimetres. The final pose converts to scene metres.
// Reuse the street portrait builder for smoothly shaded, vertex-coloured grids.

// Set the texture period from the actual length and circumference of each
// body part. The last UV matches the first on every closed contour.
function grid(f,width,height,material,color,point,wrap=false,outward=null) {
  if(material!==M.hair)return grid$1(f,width,height,material,color,point,wrap,outward)
  const g=f.w.cell(0,0),start=g.n;
  grid$1(f,width,height,M.fur,color,point,wrap,outward);
  const b=g.buffer;
  function span(k,j) {
    const dx=b[k]-b[j],dy=b[k+1]-b[j+1],dz=b[k+2]-b[j+2];
    return sqrt(dx*dx+dy*dy+dz*dz)
  }
  let uLen=0,vLen=0;
  for(let k=start;k<g.n;k+=4*stride){
    uLen+=span(k,k+stride);
    vLen+=span(k,k+3*stride);
  }
  const uScale=max(1,Math.round(uLen/height/77));
  const vScale=max(.4,vLen/width/85);
  for(let k=start;k<g.n;k+=stride){
    const x=b[k],y=b[k+1],z=b[k+2];
    b[k+6]=b[k+6]*uScale+.026*sin(y*.087+.04*x+.047*z)+.009*cos(x*.103+z*.117);
    b[k+7]=b[k+7]*vScale+.03*sin(.071*x+.052*y-.059*z);
  }
  if(f.w.groom)guardHairs(f.w,b,start,g.n,uLen*vLen/(width*height)**2);
}

// Short overlapping tufts interrupt the smooth outline of the coat. Project
// the direction of growth onto each local tangent plane, using separate fields
// around the muzzle, neck ruff and flanks. No billboard faces the viewer.
function guardHairs(world,b,start,end,area) {
  const {cat,head}=world.groom;
  const density=clamp(area/(head?29:86),.11,1.19);
  const r=rng(2191+start);
  for(let k=start;k<end;k+=4*stride){
    const n=floor(density+r());
    for(let i=0;i<n;i++){
      const u=r(.013,.987),v=r(.013,.987);
      const blend=j=>mix(mix(b[k+j],b[k+j+stride],u),mix(b[k+j+3*stride],b[k+j+2*stride],u),v);
      const x=blend(0),y=blend(1),z=blend(2);
      const sx=clamp(x*.087,-1,1),front=z>(cat?21:40);
      const normal=unit([blend(3),blend(4),blend(5)]);
      const [nx,ny]=normal;
      const side=Math.abs(x)>(cat?32:52);
      if(head&&front&&!side&&y<16&&y>-33||!head&&y<10)continue
      const width=r(.24,.87),length=r(4.1,11.7)*(head?.64:1);
      const dir=head?[sx*r(.46,.98),y>5?.56:-0.61,-0.8]:
        [sx*(cat?.171:.134)+r(-0.12,.12),cat?-1:ny*.24-.51,cat?-0.4:-0.84];
      const lateral=unit(cross(dir,normal));
      const tangent=cross(normal,lateral);
      const wing=times(lateral,width);
      const p=plus([x,y,z],times(normal,-0.23));
      const q=plus(plus(p,times(tangent,length)),times(normal,r(.83,2.81)));
      const shade=blend(12),shine=r(1.035,1.24);
      const color=(floor(255*blend(9))<<16)|(floor(255*blend(10))<<8)|floor(255*blend(11));
      const uv=[blend(6),blend(7),.01,.125];
      const n1=unit(plus(normal,times(tangent,.125)));
      world.emit(sub(p,wing),plus(p,wing),plus(q,times(wing,.084)),sub(q,times(wing,.084)),M.fur,
        tint(color,r(.86,1.134)),[shade*.87,shade*.87,shade*shine,shade*shine],uv,[normal,normal,n1,n1]);
    }
  }
}

const both = [-1,1];
const front = [0,0,1];
const bell = (x,w)=>exp(-x*x/(w*w));
const spot = (x,y,w,h)=>bell(x,w)*bell(y,h);
const tone = (a,b,t)=>colorMix(a,b,clamp(t));

// Hermite interpolation with shorter tangents at tight, irregularly spaced knots.
function section(rows,t) {
  const last=rows.length-1;
  const k=min(last-1,floor(clamp(t)*last));
  const u=clamp(t*last-k);
  const [a,b,c,d]=[rows[max(0,k-1)],rows[k],rows[k+1],rows[min(last,k+2)]];
  return b.map((B,i)=>{
    const C=c[i];
    const edge0=B-a[i],edge1=C-B,edge2=d[i]-C;
    const m=edge0*edge1<=0?0:2*edge0*edge1/(edge0+edge1);
    const n=edge1*edge2<=0?0:2*edge1*edge2/(edge1+edge2);
    return B+u*(m+u*(3*edge1-2*m-n+u*(m+n-2*edge1)))
  })
}

function profile(f,rows,segments,slices,coat,warp=null,material=M.hair) {
  const bands=Array.from({length:slices+1},(_,j)=>section(rows,j/slices));
  grid(f,segments,slices,material,0xffffff,(u,v,i,j)=>{
    const [y,z,w,d,ao=1,x0=0]=bands[j],angle=u*TAU;
    const x=x0-w*sin(angle),k=cos(angle);
    const p=[x,y,z+d*k];
    if(warp)warp(p,k,v);
    const c=typeof coat==='function'?coat(...p,k,v):coat;
    return [...p,ao,c,null,u,v]
  },true);
}

function oval(f,origin,radii,color,segments=12,material=M.hair,shade=1) {
  const [cx,cy,cz]=origin,[w,h,d]=radii;
  grid(f,segments,Math.ceil(segments*.5),material,color,(u,v)=>{
    const a=u*TAU,b=PI*(v-.5),r=max(.001,cos(b));
    const nx=-r*sin(a),ny=sin(b),nz=r*cos(a);
    const x=cx+w*nx,y=cy+h*ny,z=cz+d*nz;
    return [x,y,z,shade*(.925+.075*ny),typeof color==='function'?color(x,y,z,nz,v):color,
      unit([nx/w,ny/h,nz/d]),u,v]
  },true);
}

function thread(f,path,r0,r1,color,n=front,material=M.plain) {
  const count=path.length-1;
  filament(f,path.map((p,i)=>[...p,mix(r0,r1,i/count),1]),n,material,color);
}

// Horizontal geometry uses (x,z) metres. A patch can be rectangular, or a
// convex block in either winding. Shared planes give the walker, rain, fallen
// leaves and the map the same edges on diagonal lanes.

// The maximum plane distance is negative inside, zero along a wall. For
// rounded body clearance use the distance to the closest edge at a corner.
function outside(a,x,z){
  if(!a.planes)return max(a.x1-x,x-a.x2,a.z1-z,z-a.z2)
  let d=-Infinity;
  for(let i=0;i<a.planes.length;i++){
    const p=a.planes[i];
    d=max(d,p[0]*x+p[1]*z+p[2]);
  }
  return d
}
function inside(a,x,z,eps=.0001){
  if(x<a.x1-eps||x>a.x2+eps||z<a.z1-eps||z>a.z2+eps)return false
  return !a.planes||outside(a,x,z)<=eps
}

function station(a,x,z){
  const g=a.grade;
  return clamp(g?x*g[0]+z*g[1]+g[2]:(z-a.z1)/(a.z2-a.z1))
}

function surfaceHeight(a,x,z,raw=false){
  if(!a)return NaN
  if(!a.dy)return a.y
  const v=station(a,x,z);
  if(!a.steps)return a.y-v*a.dy
  const u=v*a.steps,j=floor(u+1e-9);
  return a.y-a.dy*min(a.steps,j+(raw?0:smooth(.28,1,u-j)))/a.steps
}

const tables=new WeakMap(),EMPTY=[];
const key=(i,j)=>i+j*65536;
const tile=x=>floor(x/5);
// Immutable after each build phase. Keep the serialised world free of map
// caches when its data is transferred to the lighting worker.
function near(records,x,z,pad=0){
  if(records.length<21)return records
  let entry=tables.get(records);
  if(!entry||entry.length!==records.length||entry.pad<pad){
    const map=new Map();
    entry={map,length:records.length,pad:Math.max(.55,pad)};
    tables.set(records,entry);
    for(const a of records){
      for(let j=tile(a.z1-entry.pad);j<=tile(a.z2+entry.pad);j++){
        for(let i=tile(a.x1-entry.pad);i<=tile(a.x2+entry.pad);i++){
          const k=key(i,j),items=map.get(k);
          if(items)items.push(a);
          else map.set(k,[a]);
        }
      }
    }
  }
  return entry.map.get(key(tile(x),tile(z)))??EMPTY
}
function topHeight(top,x,z){
  if(top.fold){
    const f=top.fold,u=((x-f.x)*f.c-(z-f.z)*f.s)/f.width+.5;
    if(u>=0&&u<=1&&Math.abs((x-f.x)*f.s+(z-f.z)*f.c)<=f.depth*.5){
      const t=u*(f.heights.length-1),i=min(floor(t),f.heights.length-2);
      return top.y+f.heights[i]+(f.heights[i+1]-f.heights[i])*(t-i)
    }
  }
  return top.y+(x-top.x)*top.dx+(z-top.z)*top.dz
}
function supportAt(world,x,z,ceiling=Infinity,floor=-Infinity){
  let hit;
  for(const patch of near(world.patches,x,z)){
    if(!inside(patch,x,z))continue
    const y=surfaceHeight(patch,x,z,true);
    if(y>=floor&&y<=ceiling&&(!hit||y>hit.y))hit={y,kind:patch.steps?'step':'ground',top:patch};
  }
  for(const top of near(world.tops??EMPTY,x,z)){
    if(!inside(top,x,z))continue
    const y=topHeight(top,x,z);
    if(y>=floor&&y<=ceiling&&(!hit||y>=hit.y))hit={y,kind:top.kind,top};
  }
  return hit
}

const length=a=>Math.hypot(a[0],a[1],a[2]);
const axes=[[1,0,0],[0,1,0],[0,0,1]];

// Rotate the whole cross-section around the shortest arc from the resting
// bone to the moving bone. Preserve its diameter through flexion. Any
// remaining change in length is applied along the bone alone.
function bone(a,b,start,end){
  const line=sub(b,a),axis=sub(end,start);
  const from=unit(line),to=unit(axis);
  const swivel=cross(from,to),arc=1/(1+dot(from,to));
  const change=length(axis)/length(line)-1;
  const rotate=p=>{
    const q=cross(swivel,p);
    return plus(plus(plus(p,q),times(cross(swivel,q),arc)),times(to,dot(p,from)*change))
  };
  const [x,y,z]=axes.map(rotate);
  return {x,y,z,p:sub(start,rotate(a))}
}

// Local axes form an orthonormal frame. Gaze and tail movements follow their
// own irregular schedule, never the viewer's direction or input.
function basis(p,yaw=0,pitch=0,roll=0){
  const x=[cos(yaw),0,-sin(yaw)],y=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)];
  return {p,x:plus(times(x,cos(roll)),times(y,sin(roll))),
    y:sub(times(y,cos(roll)),times(x,sin(roll))),z:cross(x,y)}
}
function rotate$1(b,p){
  return plus(times(b.x,p[0]),plus(times(b.y,p[1]),times(b.z,p[2])))
}
function attach(b,l) {
  return {p:plus(b.p,rotate$1(b,l.p)),x:rotate$1(b,l.x),y:rotate$1(b,l.y),z:rotate$1(b,l.z)}
}
function pivot(frame,axis){
  frame.p=plus(frame.p,sub(axis,rotate$1(frame,axis)));
  return frame
}

// Anatomical skinning in metres. All limb profiles use the same rest pose,
// shoulders/hips at y=0 and the cuff or trouser hem at decreasing y.
function rotate(b,[x,y,z]) {
  return [
    x*b.x[0]+y*b.y[0]+z*b.z[0],
    x*b.x[1]+y*b.y[1]+z*b.z[1],
    x*b.x[2]+y*b.y[2]+z*b.z[2]
  ]
}
function at$1(b,v) { return plus(b.p, rotate(b,v)) }

// Two-link inverse kinematics. Project the bend vector onto the plane
// perpendicular to the segment, then solve the triangle with the cosine rule.
function solve(a,b,upper,lower,dir) {
  const span=sub(b,a),axis=unit(span);
  const d=max(.001,sqrt(dot(span,span)));
  const p=(upper*upper-lower*lower+d*d)/(2*d);
  const normal=unit(sub(dir,times(axis,dot(dir,axis))));
  return plus(plus(a,times(axis,p)),times(normal,sqrt(max(.00009,upper*upper-p*p))))
}

// Close the terminal rows of a loft after sampling its normals, so the
// neighbours still light a pole smoothly. Keep the existing ring indices
// for weight and morph tables. A terminal quad becomes a triangle.

function pole(b,start,width,last=false,point){
  const q=4*stride;
  const first=start+(last?2*stride:0);
  if(!point){
    point=[0,0,0];
    for(let i=first;i<first+width*q;i+=q)
      for(let j=0;j<3;j++)point[j]+=b[i+j]/width;
  }
  for(let i=first;i<first+width*q;i+=q){
    b.set(point,i);
    b.set(point,i+stride);
  }
}

function closeGrid(f,width,height,base=true,tip=true){
  const g=f.w.cell(0,0),row=width*4*stride;
  if(base)pole(g.buffer,g.n-height*row,width);
  if(tip)pole(g.buffer,g.n-row,width,true);
}

// The surface of the loaded instep overlaps the roots of all four
// toes. Its pad and the four smaller digital pads share the support plane.

function toes(f,centre,size,colour,leather,nails=false){
  const [x,,z]=centre;
  function pad(offset,forward,w,d,height){
    const middle=offset===0,outer=Math.abs(offset)>8;
    const width=middle?8:6;
    grid(f,width,4,M.fur,colour,(u,v)=>{
      // Lift each toe back into the arch of the instep. Keep the broad
      // lower surface horizontal down to the front lip of the pad.
      const digit=!middle&&!nails;
      const a=u*TAU,r=(digit?[0,.73,1,.83,0]:[0,.84,1,.91,0])[v*4];
      const h=(digit?[0,.069,.38,.76,1]:[0,.032,.39,.74,1])[v*4];
      const X=-sin(a)*r,Z=cos(a)*r;
      const p=x+size*(offset*(1-.21*h)+w*X),q=z+size*(forward+d*Z-(middle?0:10)*h*h);
      const n=unit([.87*X/w,(h-.42)*1.48/height,Z/d]);
      const coat=tone(colour,leather,middle||v<=.25?1:0);
      const crease=digit?.42+.69*Math.sin(h*2.2)+.11*Z:middle?.18:.38+.74*h+.077*Z;
      return [p,h*size*height,q,crease,coat,n,p*.015,-h*.21]
    },true);
    closeGrid(f,width,4);
    if(nails&&!middle){
      // Narrow horn on the forward edge, sheathed at the base.
      grid(f,5,2,M.plain,0x53433a,(u,v)=>{
        const a=u*TAU,t=sin(v*Math.PI);
        return [x+size*(offset+2.33*t*cos(a)),size*(8.4-4.5*v+2.1*t*sin(a)),
          z+size*(forward+d-3.5+v*(outer?6:7.5)),.84]
      },true);
      closeGrid(f,5,2);
    }
  }
  for(const s of [-1,1]){
    if(nails){
      pad(s*13.4,9,6.3,13.8,14.2);
      pad(s*4.8,13.9,7.03,14.4,17.2);
    }else {
      pad(s*12.3,9.7,6.9,11.2,20.2);
      pad(s*4.5,14.2,7.8,12.3,23.5);
    }
  }
  pad(0,-4.6,13.6,13.2,5.6);
}

// Dahuang. Eye line at y = 0. A short plane breaks below the
// forehead, then runs forward into a much narrower nose and free chin.

const gold=0xd39a50, pale=0xfff1d7, tobacco=0x89421e, ink=0x211b19;
const skull=[
  [-82,5,.4,.7],[-78,10,24,25],[-69,8,42,42],[-55,3,54,56],
  [-41,1,63,63],[-29,-1,69,68],[-15,-1,73,72],[-8,-2,72,73],
  [0,-3,70,70],[9,-6,68,65],[18,-9,65,60],[29,-12,61,55],
  [39,-16,53,46],[46,-20,42,36],[51,-22,26,21],[53,-22,1,1]
];
const eye=31.5;
function plane(x,y,z){
  const d=abs(x);
  return z-7.2*spot(d-eye,y,17,9)+3.7*spot(d-32,y-12,20,9)
    +5.5*spot(x,y+8,20,21)+8*spot(d-43,y+24,24,17)
}
// Sample the same socket for the lashes, lids and iris.
function faceAt(x,y,rise){
  let k=0;
  while(y>skull[k+1][0])k++;
  const a=skull[k],b=skull[k+1],f=(y-a[0])/(b[0]-a[0]);
  const z=mix(a[1],b[1],f)+mix(a[3],b[3],f)*sqrt(max(0,1-(x/mix(a[2],b[2],f))**2));
  return [x,y,plane(x,y,z)+rise]
}
function faceCoat(x,y,z){
  const d=abs(x),cheek=y+.12*d+2.3*sin(.26*x+.11*y);
  const facing=smooth(-20,35,z);
  let c=tone(gold,tobacco,.51*spot(d-48,y-26,23,23)+.19*smooth(-29,42,y));
  c=tone(c,pale,smooth(-2,-27,cheek)*(.43+.57*facing));
  c=tone(c,pale,.91*spot(d-27,y-16,16,9)*facing);
  c=tone(c,0x8b502f,facing*(.63*spot(d-eye,y,20,9)+.73*spot(d-24,y+7,6,12)));
  return tone(c,ink,.48*spot(d-eye,y,13,4)*facing)
}

function eyes(f,closed){
  for(const s of both){
    function lid(u,v,lift=0){
      const a=2*u-1,arc=max(.0001,1-a*a)**.86;
      const x=s*(eye+11.3*a),y=1.36*a+arc*mix(mix(-4.6,6.1-.7*a,v),-1.4,closed);
      const radius=16.5;
      const crown=faceAt(s*eye,0,8)[2]-5.7*a+sqrt(max(0,radius*radius-(11.8*a)**2-y*y))-radius;
      const rise=1.4+arc*(1.19+(1-closed)*max(0,crown-faceAt(x,y,2.59)[2]));
      return faceAt(x,y,rise+lift)
    }
    grid(f,14,8,M.plain,ink,(u,v)=>{
      const p=lid(u,v);
      const x=(u-.49)*21.8,y=p[1]-.15,r=Math.hypot(x,y);
      const fibre=.11*cos(26*Math.atan2(y,x))+.07*sin(3*x+y*4);
      let c=tone(0x825428,0x301d14,.71*v+fibre);
      c=tone(c,0xd39c58,.46*spot(x,y+4,5,2));
      c=tone(c,0x241710,smooth(6.8,8.1,r));
      c=tone(c,0x35221c,.09*spot(x,y,6,5));
      c=tone(c,0x180e0d,.69*smooth(.7,.98,v)+smooth(.39,.5,abs(v-.5)));
      const n=unit([s*(x+3.2),y,sqrt(max(1,16.5**2-x*x-y*y))]);
      return [...p,1.34-.54*v,tone(c,0x201512,closed),n,55.5+x/39.3,-73.5+y/39.3]
    },false,front);
    for(const side of both){
      grid(f,14,3,M.hair,ink,(u,v)=>{
        const [x,y,z]=lid(u,side>0?1:0);
        const h=y+side*(v<.5?v*2.17:(v-.26)*9.2)*sin(PI*u)**.81;
        const p=faceAt(x,h,(z-faceAt(x,y,0)[2]+.5)*(1-v*v));
        return [...p,.95,tone(0x231711,faceCoat(...p),smooth(0,.41,v))]
      },false,front);
    }
  }
}

// Two different swept cartilages. The right helix folds outward at the
// crease and presents its dark, furred back to a low camera.
function ear(f,s){
  const rows=s<0?[
    [45,19,-9,30],[51,34,-9,33],[57,50,-8,31],[62,68,-6,25],
    [67,86,-3,17],[70,98,1,9],[71,103,3,1]
  ]:[
    [45,19,-9,30],[51,31,-8,33],[57,43,-4,33],[61,49,4,31],
    [65,51,12,30],[70,44,20,28],[74,31,26,24],[77,16,29,15],[78,9,31,1]
  ];
  function pinna(u,v,back){
    if((v===0||v===1)&&back)return pinna(u,v,false)
    const [x,y,z,w]=section(rows,v);
    const fold=s===1?smooth(.25,.8,v):0;
    const hollow=sin(PI*v)**.8*(1-u*u),rim=smooth(.68,1,abs(u));
    const thick=(1-v)*5.2+.24;
    const curve=(back?-thick-18*hollow:thick-6*hollow+4*rim);
    const a=fold*2.51;
    return [s*(x+w*u*(1-.25*fold)),y-11*u*(1-v)-curve*sin(a),
      z-w*u*(.51+.34*fold)+curve*cos(a)]
  }
  for(const back of [false,true]){
    grid(f,7,10,M.hair,gold,(t,v)=>{
      const u=2*t-1,p=pinna(u,v,back);
      const shade=sin(PI*v)**.82*smooth(1,.37,abs(u));
      const outer=tone(gold,0x784127,.77*smooth(0,.81,v));
      const inner=tone(outer,tone(0x4f3029,0xca8971,.81*v),shade);
      return [...p,back?.96:1-.38*shade,back?outer:inner]
    },false,[0,0,back?-1:1]);
  }
  for(const side of both){
    grid(f,1,10,M.hair,gold,(u,v)=>{
      const p=pinna(side,v,!!u);
      return [...p,1,tone(gold,0x693c2a,smooth(.14,.92,v))]
    });
  }
}

function nose(f){
  // The rhinarium is 38 mm wide. Cut the paired nares into its forward
  // plane and carry a shallow groove down the centre to the split lip.
  profile(f,[
    [-47,135,3,3,.75],[-43,135,11,7,.82],[-38,135,17,10,.9],
    [-32,134,19,11,1],[-26,132,19,11,1],[-22,131,14,8,1],[-21,128,3,1,.89]
  ],20,10,(x,y,z)=>tone(0x443934,0x110e11,.66*bell(x,1.6)+.58*smooth(-29,-44,y)
    +.75*spot(abs(x)-10,y+32,6,4)),(p,k)=>{
    if(k>0)p[2]-=4*spot(abs(p[0])-9,p[1]+32,4,3)+1.4*bell(p[0],1.8);
  },M.skin);
  closeGrid(f,20,10);
  for(const s of both){
    oval(f,[s*9,-32,141.2],[4.4,3.2,1.6],0x100d0d,8,M.plain,.7);
    closeGrid(f,8,4);
    thread(f,[[s*6,-35,144],[s*9,-35,144.5],[s*14,-34,142.8],[s*18,-33,137]],.42,.19,0x3e342d);
  }
}

// [z,top,bottom,half breadth]. The lip overlaps the dark upper edge of
// the jaw. Only the warning lifts it clear of a small sliver of canine.
const snout=[
  [27,16,-63,49],[48,9,-63,47],[62,4,-65,44],[74,-5,-66,42],
  [86,-12,-66,39],[98,-16,-66,37],[111,-20,-65,35],[123,-23,-62,31],
  [132,-27,-60,22],[136,-35,-55,13],[137,-46,-47,.5]
];
function lip(f,curl){
  grid(f,16,12,M.hair,gold,(u,v)=>{
    const [z,top,bottom,w]=section(snout,v),a=u*TAU;
    const side=cos(a),under=sin(a),x=w*side;
    const lift=curl*bell(z-105,29)*smooth(-0.34,.71,under);
    const y=mix(top,bottom,.5+.5*under)+13*lift;
    const speckle=sin(.71*x+.33*z)*cos(.6*y-.14*z);
    const bridge=smooth(52,134,z+5*speckle);
    const pad=spot(abs(x)-21,y+41,22,17);
    const split=bell(x,3.5)*smooth(-35,-54,y)*smooth(116,136,z);
    let c=tone(faceCoat(x,y,z),pale,pad);
    c=tone(c,0x433029,bridge*(.62+.105*speckle)*(1-.36*pad));
    c=tone(c,ink,.54*split+.6*smooth(.87,.99,under)*smooth(59,81,z));
    return [x,y,z,1-.14*under,c]
  },true);
  closeGrid(f,16,12);
  for(const s of both){
    // A raised, tapered margin follows each whisker pad. Both rise
    // with the same curl key as the snout in the warning.
    grid(f,5,10,M.skin,ink,(u,v)=>{
      const [z,top,bottom,w]=section(snout,mix(.16,.81,v));
      const a=TAU*u,r=.16+1.19*sin(PI*v)**.68;
      const y=mix(top,bottom,.916)+curl*13*bell(z-105,29);
      return [s*(.552*w+r*cos(a)),y+r*sin(a),z,.82,tone(0x30201a,0x6c4330,.41+.26*sin(a))]
    },true);
    closeGrid(f,5,10);
    profile(f,[[-55-8*curl,108,1,.8,1,24*s],[-52,108,3.4,4,1,23*s],
      [-45,109,3,3,.9,21*s]],6,3,0xf2dfb3,null,M.plain);
    closeGrid(f,6,3);
  }
}
const mandible=[
  [11,-28,-79,41],[40,-30,-81,43],[60,-36,-80,39],[78,-40,-77,34],
  [94,-42,-75,30],[110,-45,-72,25],[120,-46,-70,20],[126,-48,-66,14],[129,-53,-58,.28]
];
function jaw(f){
  grid(f,14,8,M.hair,pale,(u,v)=>{
    const [z,top,bottom,w]=section(mandible,v),a=u*TAU;
    const c=tone(pale,0xa47352,.44*smooth(84,133,z));
    return [w*cos(a),mix(top,bottom,.5+.5*sin(a)),z,.94,tone(c,ink,smooth(-0.06,-0.5,sin(a)))]
  },true);
  closeGrid(f,14,8);
  oval(f,[0,-48,91],[18,5,34],0xbf7467,10,M.skin);
  closeGrid(f,10,5);
}

function buildFace(part){
  part('head',f=>{
    profile(f,skull,28,20,faceCoat,(p,k)=>{
      if(k>0)p[2]=plane(...p);
    });
    closeGrid(f,28,20);
    nose(f);
  });
  for(const s of both)part(s<0?'left':'right',f=>ear(f,s));
  part('eyes',eyes,{morph:true,fur:false});
  part('lip',lip,{morph:true,fur:false});
  part('jaw',jaw,{fur:false});
}

// Dahuang. Measurements from the nine photographs in C1. Millimetres,
// +Z towards the nose. The withers are 480 mm above the loaded forepaw.

// Stations [x,y,z,half breadth,half depth]. From rib to loin, draw in
// the waist and lift the flank while keeping the topline almost level.
const trunk=[
  [0,377,-263,1,1],[0,374,-254,35,44],[0,373,-234,63,70],
  [0,374,-196,75,91],[0,375,-164,74,94],[0,383,-132,65,84],
  [0,391,-87,55,70],[0,382,-42,61,77],[0,369,2,74,88],
  [0,356,53,82,104],[0,353,89,83,114],[0,362,132,81,118],
  [0,365,164,78,114],[0,360,195,73,102],[0,354,225,62,83],
  [0,354,251,43,59],[0,353,266,25,34],[0,353,272,1,1]
];
const straw=0xd99c4d, cream=0xfff7e6, ochre=0x894320;
function coat(x,y,z){
  const grain=7*sin(x*.17+z*.09)+5.6*cos(y*.083-z*.034)+3.1*sin(y*.24-x*.16);
  const bib=smooth(144,229,z+grain-.69*(y-353))*smooth(84,38,abs(x));
  const ventral=smooth(355,289,y+grain-41*bell(z+93,89))*smooth(194,137,z);
  const nape=.47*smooth(348,489,y+grain)+.18*spot(y-405,z+161,54,98);
  const collar=.75*smooth(178,240,z)*smooth(532,412,y);
  const streak=.16*sin(z*.031+y*.024+.037*abs(x))+.053*sin(.317*y+.065*z-.13*abs(x));
  const flank=tone(straw,ochre,nape*(1-collar)+streak+.23*bell(x,30));
  const underside=smooth(366,268,y)*smooth(74,12,abs(x));
  return tone(tone(flank,cream,max(bib,ventral*smooth(80,43,abs(x)))),0x714735,.45*underside)
}

// Remove four squares of hide. The 16 samples around each opening also
// form the last ring of its leg. The same positions, pigment, normals
// and rib or hip transform meet on both sides of each seam.
const sections=[0,1,2,3,4,5,5.7,6,7,8,8.5,9,10,11,12,13.6];
const stations=sections.map(j=>section(trunk,j/17));
const socket=front=>front?13:4;
const depth=20;
function flank(i,j){
  const a=TAU*i/depth,[,h,along,w,d]=stations[j];
  // Raise the dorsal contour into the nape while the brisket turns
  // forward. Leave the underside and the first rib station unchanged.
  const rise=smooth(12,15,j)*smooth(0,-1,sin(a));
  const x=w*cos(a),y=h-d*sin(a)+2*rise+31*smooth(13.9,15,j)*smooth(0,-1,sin(a));
  const z=along-smooth(9,15,j)*40*smooth(0,-1,sin(a));
  const n=unit([cos(a),-sin(a),-smooth(-234,-263,z)]);
  return [x,y,z,1,coat(x,y,z),n]
}

// Continue the last chest ring around the brisket and over the withers.
// Each section gives the dorsal and ventral endpoints (y,z), then width.
const ruff=[
  [486,182,278,242,73],[493,194,315,263,74],[502,206,352,279,75],
  [514,217,393,295,71],[527,229,427,309,67],[542,244,455,327,65],
  [554,263,469,338,58],[562,281,485,344,45],[539,309,518,332,15],
  [532,321,530,322,1]
];
function neck(f){
  grid(f,depth,ruff.length,M.hair,straw,(u,v,i,j)=>{
    if(!j)return flank(i,15)
    const [y,z,h,d,w]=ruff[j-1],a=TAU*u,k=(1+sin(a))*.5;
    const p=[w*cos(a),mix(y,h,k),mix(z,d,k)];
    const slope=Math.atan2(d-z,y-h);
    const n=unit([cos(a),-sin(a)*cos(slope),sin(a)*sin(slope)]);
    return [...p,1,coat(...p),n]
  },true);
  closeGrid(f,depth,ruff.length,false);
}
function edge(front,s,u){
  const a=u*TAU,k=2/max(abs(sin(a)),abs(cos(a)));
  const i=1+Math.round(s*k*sin(a)),j=socket(front)+Math.round(k*cos(a));
  return flank(((s>0?i:10-i)+depth)%depth,j)
}
function torso(f){
  const g=f.w.cell(0,0),start=g.n,quad=4*stride;
  grid(f,depth,stations.length-1,M.hair,straw,(u,v,i,j)=>flank(i,j),true);
  closeGrid(f,depth,stations.length-1,true,false);
  let at=start;
  for(let k=start;k<g.n;k+=quad){
    const q=(k-start)/quad,i=q%depth,j=Math.floor(q/depth);
    if((i===19||i<3||i>=7&&i<11)&&(j>=2&&j<6||j>=11&&j<15))continue
    g.buffer.copyWithin(at,k,k+quad);
    at+=quad;
  }
  g.n=at;
}

// The sole stays level while the carpus and metatarsus roll over it.
// Elbows sit back under the ribs. Stifles lie forward of the hocks.
const pads$1={};
const legs=['LF','RF','LH','RH'].map((name,i)=>{
  const s=i%2?1:-1,front=i<2;
  const pad=pads$1[name]=[s*(front?59:56),0,front?180:-180];
  const heel=[pad[0],23,pad[2]-9];
  const wrist=front?[60*s,76,154]:[59*s,112,-218];
  const knee=front?[69*s,237,122]:[71*s,237,-96];
  const top=front?[61*s,346,187]:[60*s,365,-174];
  return {name,s,front,pad,heel,wrist,knee,top,upper:hypot(...sub(top,knee)),lower:hypot(...sub(knee,wrist))}
});

// Section order below is [height, forward, half breadth, half depth, lateral].
// Sample the same profile either side of a binding boundary so the rings
// meet, including the normals, as the ankle and the elbow flex.
function leg(part,{name,s,front,pad}){
  const x=abs(pad[0]),z=pad[2];
  const rows=[
    [0,z+3,21,27,x],[3,z+5,27,35,x],[11,z+6,30,39,x],
    [20,z+4,29,37,x],[28,z-2,25,31,x],[35,z-9,21,24,x],
    [49,z-16,22,25,x],
    ...front?[
      [62,157,20,21,60],[76,154,22,24,60],[94,151,19,21,61],[129,144,20,24,63],
      [172,130,24,33,66],[206,116,29,42,68],[237,111,33,49,69],
      [265,126,33,51,69],[293,149,34,59,66]
    ]:[
      [66,-198,18,21,57],[89,-202,17,20,58],[112,-207,19,22,59],
      [139,-214,21,26,61],[172,-188,23,34,63],[203,-151,28,46,67],
      [237,-119,37,57,71],[271,-134,43,70,70],[309,-159,44,83,65],
    ]
  ];
  const point=(u,j)=>{
    const [h,d,w,r,l]=section(rows,j/15),angle=u*TAU;
    const a=sin(angle),b=cos(angle);
    // Four knuckles share the instep. The two central toes project.
    const tip=smooth(36,17,h)*smooth(.32,.96,b);
    const ridge=-cos(a*PI*3.6)*tip;
    const inside=smooth(.04,1,a*s)*smooth(187,293,h);
    return [l*s-w*a,h+2*ridge*smooth(6,18,h)-inside*(front?64:41),d+r*b-13*tip]
  };
  const names=[name,name+'Ankle',name+'Low',name+'High',name+'Blade'];
  const cuts=[0,6,11,15];
  const bands=[[17,43],front?[54,103]:[79,146]];
  for(let j=0;j<3;j++){
    const start=cuts[j],end=cuts[j+1];
    part(names[j],f=>{
      grid(f,16,end-start,M.hair,straw,(u,v)=>{
      const r=mix(start,end,v),p=point(u,r),[x,y,z]=p;
      const du=sub(point(u+.015,r),point(u-.015,r));
      const dv=sub(point(u,min(r+.56,15)),point(u,max(0,r-.56)));
      const blendAmt=smooth(254,378,y);
      const n=unit(blend$1(unit(cross(dv,du)),[s,(y-370)/96,(z-(front?131:-169))/135],.81*blendAmt));
      const inside=smooth(60,29,abs(x)+6*sin(z*.12+y*.05));
      const toe=smooth(84,23,y+8*sin(.12*x)+3*cos(.106*z));
      const feather=front?0:smooth(-183,-255,z)*smooth(402,296,y);
      const gold=tone(straw,ochre,.42*smooth(148,349,y));
      const c=tone(tone(gold,coat(x,y,z),blendAmt),cream,
        max(inside*.74,feather*.42,toe*.89)*(1-.91*blendAmt));
      const cleft=smooth(.55,1,cos(sin(u*TAU)*PI*3.6))*smooth(.4,.95,cos(u*TAU));
      const ao=(.96+.07*n[1]-.29*inside*smooth(137,249,y)-.21*cleft*smooth(34,17,y))*
        (.19+.81*smooth(0,31,y));
      const join=smooth(13,15,r);
      return [...p,mix(ao,1,join),tone(c,coat(x,y,z),join),unit(blend$1(n,proximal(u),join)),u,v]
    },true);
    if(j===0)closeGrid(f,16,end-start,true,false);
    },{second:names[j+1],weight:j===2?ringWeight(16,4):(x,y)=>smooth(...bands[j],y),fur:j>=1});
  }
  function proximal(u){return unit([s*(smooth(-0.4,.88,-s*sin(u*TAU))+.16),-0.13,cos(u*TAU)])}
  part(names[3],f=>grid(f,16,5,M.hair,straw,(u,v)=>{
    const p=point(u,15),[x,y,z,,c,n]=edge(front,s,u),t=sin(v*PI);
    const outside=smooth(-0.4,.88,-s*sin(u*TAU));
    const q=blend$1(p,[x,y,z],v);
    q[0]+=s*t*outside*(front?8:13);
    q[2]+=t*cos(u*TAU)*(front?9:7);
    const normal=unit(blend$1(proximal(u),n,v));
    return [...q,1,tone(coat(...q),c,smooth(.28,1,v)),normal]
  },true),{second:names[4],weight:ringWeight(16,5)});
}

// Tail carried forward over the spine. Share each boundary ring across
// consecutive bends so the brush stays continuous when the curl drops.
const brush=[
  [0,417,-214,24],[0,435,-247,20],[1,471,-267,22],[3,501,-269,26],
  [6,534,-255,31],[9,552,-224,33],[15,557,-189,32],[21,549,-153,26],
  [26,533,-122,20],[32,513,-99,16],[41,500,-83,10],[49,495,-69,1]
];
const rings=18,sides=10;
const tailRows=Array.from({length:rings+1},(_,i)=>section(brush,i/rings));
const ringWeight=(sides,count)=>(x,y,z,i)=>{
  const row=Math.floor(i/(4*sides))+(i%4>1?1:0);
  return row/count
};
const tailNames=['tailRoot','tail','tip','tailEnd'];
function tail(part){
  for(let i=0;i<3;i++)part(tailNames[i],f=>{
    grid(f,sides,6,M.hair,straw,(u,v,j,k)=>{
    const row=6*i+k,[x,y,z,r]=tailRows[row];
    const dir=unit(sub(tailRows[min(row+1,rings)],tailRows[max(0,row-1)]));
    const side=unit(cross([1,0,0],dir)),along=cross(dir,side);
    const a=TAU*u,n=plus(times(side,sin(a)),times(along,cos(a)));
    const p=plus([x,y,z],times(n,r));
    const tip=smooth(13,18,row),under=smooth(.09,-0.68,sin(a));
    return [...p,.94+.06*n[1],tone(0xb26d31,cream,under+.52*tip),unit(plus(n,times(dir,tip))),u,v]
  },true);
    closeGrid(f,sides,6,i===0,i===2);
  },{second:tailNames[i+1],weight:ringWeight(sides,6)});
}

// Ease the tail's outline round its articulated bend as it comes down.
// Both ends and their movement still come from the wag animation. Blend
// the seated brush onto the curve in posed space so tight rotations do
// not shorten the section or pinch its thickness at the two joints.
function brushSkin(rig){
  const {rest}=rig;
  const patches=tailNames.slice(0,3).map((name,i)=>{
    const p=rig.parts.find(q=>q.name===name),points=[];
    for(let k=p.start;k<p.end;k+=stride){
      const w=rest[k+13],t=(i+w)/3;
      const row=section(brush,t);
      const v=rest.slice(k,k+6);
      const center=v.slice(0,3).map((x,d)=>x-row[d]);
      const tangent=unit(sub(section(brush,t+.028),section(brush,t-.028)));
      const side=unit(cross([1,0,0],tangent));
      const offset=center[1]*side[1]+center[2]*side[2];
      points.push({k,w,t,v,offset,x:center[0]});
      rest[k+13]=0;
    }
    p.name='limb';
    delete p.second;
    p.drape=true;
    return points
  });
  return (frames,fold)=>{
    const root=at$1(frames.tailRoot,tailRows[0]),end=at$1(frames.tailEnd,tailRows[rings]);
    for(const [i,points] of patches.entries()){
      const a=frames[tailNames[i]],b=frames[tailNames[i+1]];
      for(const {k,v,w,t,offset,x} of points){
        for(let j=0;j<3;j++){
          const p=a.p[j]+a.x[j]*v[0]+a.y[j]*v[1]+a.z[j]*v[2];
          const q=b.p[j]+b.x[j]*v[0]+b.y[j]*v[1]+b.z[j]*v[2];
          const u=mix(a.x[j],b.x[j],w),h=mix(a.y[j],b.y[j],w),r=mix(a.z[j],b.z[j],w);
          const arc=j===0?mix(root[0],end[0],t)+x+13*sin(PI*t):
            j===1?mix(root[1],end[1],smooth(0,.81,t))+offset:mix(root[2],end[2],t);
          rest[k+j]=mix(mix(p,q,w),arc,fold);
          rest[k+j+3]=u*v[3]+h*v[4]+r*v[5];
        }
      }
    }
  }
}

function build(part){
  part('body',torso,{second:'chest',weight:(x,y,z)=>smooth(-100,48,z)});
  part('neck',neck,{second:'chest',weight:(x,y,z,i)=>1-smooth(.17,.86,ringWeight(depth,ruff.length)(x,y,z,i))});
  for(const limb of legs)leg(part,limb);
  for(const l of legs)part(l.name+'Toes',f=>toes(f,l.pad,1.53,0xf5dfba,0x4d3632,true),{fur:false});
  tail(part);
  buildFace(part);
}

// Character acting follows the existing stand-off clock. The first pose
// loads backwards, the second lifts the brisket, the third drops the forehand.
const span=(f,a,b,c,d)=>smooth(a,b,f)*(1-smooth(c,d,f));
const zero=[0,0,0];
function acting({action,frame=1,duration,nerve=1,rise=0,flinch=0},t){
  const cue=(name,...keys)=>action===name?span(frame,...keys):0;
  const growl=cue('lunge',1,24,36,43);
  const lunge=cue('lunge',36,42,47,79);
  const bark=action==='bark'||action==='allyBark';
  const swell=bark?span(frame,1,16,20,26):0;
  const burst=bark?span(frame,20,24,31,49):0;
  const bow=cue('charge',1,14,24,31);
  const run=cue('charge',24,31,56,70);
  const skid=cue('charge',63,73,82,102);
  const sit=action==='sit'?smooth(1,26,frame):rise?1-smooth(1,18,rise):0;
  const lie=action==='lie'?smooth(1,34,frame):0;
  const retreat=action==='retreat'?smooth(0,11,frame):0;
  const glance=cue('retreat',12,31,60,88);
  const huff=cue('retreat',1,8,11,21);
  const recoil=max(flinch,cue('stagger',0,5,8,max(14,duration||24)));
  const unsure=max(retreat,.7*recoil,smooth(.6,.03,nerve));
  const breath=sin(t*2.2+.18*cos(.83*t));
  const blink=span((t+.27*sin(.79*t))%4.7,1.72,1.81,1.88,2.01);
  return {
    growl,lunge,bow,skid,sit,lie,retreat,glance,swell,burst,recoil,unsure,breath,
    lean:-34*growl+43*lunge-33*bow-46*skid-29*recoil+18*run,
    chest:-32*growl-57*lunge+24*swell+13*burst-184*bow-74*skid-19*run,
    hind:-48*growl-9*lunge-24*swell-12*burst+4*bow-68*skid-21*recoil,
    neck:-0.87*growl-.49*lunge+.44*swell+.16*burst-.72*bow-.23*run-.36*skid+.31*recoil,
    nod:-0.25*growl-.15*lunge+.24*swell+.67*burst-.19*bow+.32*recoil+.1*huff+.08*glance,
    look:1.74*glance-.33*recoil+.072*sin(t*1.19),
    ears:clamp(.42*growl+.88*unsure+.28*lie+.17*sit),
    bark:burst,
    mouth:.12*growl+.32*lunge+burst+.4*huff+.19*run,
    blink:max(blink,.54*huff,.74*recoil,.33*burst)
  }
}

function anchored(anchor,target,yaw,pitch,roll){
  const frame=basis(zero,yaw,pitch,roll);
  frame.p=sub(target,at$1(frame,anchor));
  return frame
}

function limb(frames,leg,feet,e){
  const {s,name,front,pad,heel,wrist,knee,top,upper,lower}=leg;
  const rest=e.sit+e.lie;
  // In the seated turn, rotate the folded hind pair with the haunches.
  // A standing step would swing the hock under the loaded thigh.
  const target=blend$1(feet[name],pad,front?e.lie:rest);
  const plant=front?clamp(e.bow+e.skid*.53):0;
  target[0]+=s*(plant*22+e.lie*(front?13:52)+e.sit*(front?0:34));
  target[2]+=plant*119+(front?120*e.lie:155*rest);
  // When shifting the base of support, pick up the paw before replacing it.
  target[1]+=38*sin(PI*plant)+34*sin(PI*(front?e.lie:rest));
  feet.place?.(name,target);
  const travel=target[2]-pad[2];
  const foot=frames[name]=basis(sub(target,pad));
  const t=front?e.lie:rest;
  const base=at$1(foot,heel);
  const joint=at$1(foot,wrist);
  const flex=front?.15:.28;
  joint[2]-=travel*flex*(1-t);
  joint[1]-=min(22,abs(travel)*.105)*(1-t);
  joint[2]=mix(joint[2],base[2]-(front?54:91),t);
  joint[1]=mix(joint[1],base[1]+(front?18:11),t);
  const root=at$1(front?frames.chest:frames.body,top);
  root[2]+=travel*(front?.34:.16)*(1-rest);
  root[0]+=s*(e.lie*(front?17:33)+(front?0:16)*e.sit);
  // Keep the heel under the pelvis as the grounded foot twists. A short
  // hip-to-hock span otherwise amplifies a small pivot into a knee flip.
  if(!front){
    const fold=smooth(.52,.94,rest);
    joint[2]=mix(joint[2],root[2]-4,fold);
    joint[0]=mix(joint[0],root[0]+s*8,fold);
  }
  // Roll the scapula and pelvis towards a long plant instead of stretching
  // the forearm. The elbow folds back, the stifle points toward the chest.
  const d=hypot(...sub(root,joint));
  if(d>upper+lower-2)root.splice(0,3,...blend$1(joint,root,(upper+lower-2)/d));
  const mid=solve(root,joint,upper,lower,[s*(.06+.15*t),0,front?-1:1]);
  frames[name+'Ankle']=bone(heel,wrist,base,joint);
  frames[name+'Low']=bone(wrist,knee,joint,mid);
  frames[name+'High']=bone(knee,top,mid,root);
  frames[name+'Blade']=front?frames.chest:frames.body;
}

function wag(frames,e,t){
  const rest=e.sit+e.lie,low=max(e.unsure,rest);
  const wag=(.12+.11*e.bow+.1*e.bark)*sin(6.6*t+.61*sin(2.1*t));
  let base=at$1(frames.body,tailRows[0]);
  let prior;
  for(let i=0;i<=3;i++){
    const anchor=tailRows[i*6],tilt=low*[.91,2.32,3.65,3.64][i];
    const yaw=wag*(.64+.19*i)+.49*rest;
    const pitch=tilt+.09*e.sit+.36*e.lie+.09*sin(4.2*t-.54*i)*(1-rest);
    const axis=basis(zero,yaw,pitch,-0.61*wag);
    if(i){
      const step=sub(anchor,tailRows[(i-1)*6]);
      base=plus(base,blend$1(at$1(prior,step),at$1(axis,step),.5));
    }
    frames[tailNames[i]]=anchored(anchor,base,yaw,pitch,-0.61*wag);
    prior=axis;
  }
}

function pose(a,t,feet){
  const e=acting(a,t),{sit,lie,breath}=e;
  const motion=feet.move*(1-sit-lie);
  const cycle=TAU*feet.cycle,sway=sin(cycle)*motion;
  const bounce=(cos(cycle*2)-1)*motion*(5+7*feet.quick);
  const hip=[-5*sway,365+e.hind+bounce-265*sit-244*lie,-174+e.lean+49*sit+39*lie];
  const ribs=[6*sway,361+e.chest+2.4*breath+bounce+8*sit-235*lie,156+e.lean-41*sit-15*lie];
  const slope=Math.atan2(ribs[1]-hip[1],ribs[2]-hip[2]);
  const body=anchored([0,365,-174],hip,-0.043*sway,.73*slope+.32*sit,.025*sway);
  const chest=anchored([0,361,156],ribs,.04*sway,slope-.22*sit,-0.029*sway);
  chest.x=times(chest.x,1+.014*breath+.16*e.swell+.034*e.growl);
  chest.y=times(chest.y,1+.048*e.swell+.04*e.growl);
  const shoulder=at$1(chest,[0,380,172]);
  const neck=anchored([0,380,172],shoulder,e.look*.53,e.neck+.24*sit-.51*lie,.02*sway);
  const eye=at$1(neck,[0,531,312]);
  eye[1]-=bounce*.61;
  const head=basis(eye,e.look,-0.048+e.nod+.022*breath-.16*sit-.08*lie,-0.12*e.look+.052*cos(.92*t));
  const ear=s=>{
    const twitch=span((t+2.1*s+8)%6,3.2,3.29,3.33,3.64);
    const turn=basis(zero,s*(.18*twitch+.41*e.ears),.13*twitch+.79*e.ears,
      -s*(.12*twitch+.46*e.ears+.04*cos(3*t+s)));
    return attach(head,pivot(turn,[s*45,24,-8]))
  };
  const jaw=attach(head,pivot(basis(zero,0,-0.51*e.mouth),[0,-39,21]));
  const frames={body,chest,neck,head,jaw,left:ear(-1),right:ear(1),lip:{...head,amount:e.growl},
    eyes:{...head,amount:e.blink}};
  wag(frames,e,t);
  frames.tail0=frames.tailRoot; // C1 pose landmark for the seated tail check
  for(const leg of legs)limb(frames,leg,feet,e);
  return frames
}

// Contacts in LH, LF, RH, RF order, after the 704 and 705 gait studies.
// Dahuang holds the diagonal trot through his fastest travel.
const steps={walk:[0,.25,.5,.75],diagonal:[0,.5,.5,1],rotary:[0,.5,.5,1],stance:[.60,.43],trot:[1.75,2.9]};
const dahuang={build,pose,brushSkin,pads: pads$1,legs,cuts:[[3,6,11,15,20],[3,6,11,15,20]],stride:545,lift:64,steps};

// How the rabbit builder's Dandan carries himself. src/game/dandan still
// owns every foothold, hop and pause; this file only hangs a bending spine,
// jointed legs and a level head on them. Lengths are millimetres of the
// builder's body, 300 long. One unit is .92 mm in the game. Axes: x, up, forward.
const rad$1=PI/180;
const at=(f,q)=>[0,1,2].map(i=>f.x[i]*q[0]+f.y[i]*q[1]+f.z[i]*q[2]+f.p[i]);
const turned=(f,q)=>[0,1,2].map(i=>f.x[i]*q[0]+f.y[i]*q[1]+f.z[i]*q[2]);
const into=(a,b)=>({x:turned(a,b.x),y:turned(a,b.y),z:turned(a,b.z),p:at(a,b.p)});
// Degrees. pitch lifts the front, yaw turns to +x, roll drops the +x side.
function spin(pitch=0,yaw=0,roll=0){
  const [a,b,c]=[pitch,yaw,roll].map(v=>v*rad$1),[ca,sa,cb,sb,cc,sc]=[cos(a),sin(a),cos(b),sin(b),cos(c),sin(c)];
  const P={x:[1,0,0],y:[0,ca,-sa],z:[0,sa,ca],p:[0,0,0]},Y={x:[cb,0,-sb],y:[0,1,0],z:[sb,0,cb],p:[0,0,0]},R={x:[cc,-sc,0],y:[sc,cc,0],z:[0,0,1],p:[0,0,0]};
  return into(Y,into(P,R))
}
// The rest point q goes to the place to, turned by r.
const hang=(r,q,to)=>{const v=turned(r,q);return {...r,p:to.map((n,i)=>n-v[i])}};

// What the dog builder's dogs do that the story does not ask for: a true
// gallop, and the things a dog does for himself. dog.js hangs the body on these
// numbers. None of them is on in the game unless an action below is asked for.

// ---- the gallop, read from Muybridge's plate 707 of the dog Dread (1887,
// public domain). Hind, hind, a short stretched flight, then the forefeet
// and a long flight with all four feet gathered under him. The back is round in
// that one and flat when the forefeet reach.
const gallop={stride:1.5,rate:2.7,duty:{F:.25,H:.27},starts:{LH:0,RH:.10,RF:.40,LF:.53}};
// Values at given places along a swing, joined without corners.
function through(keys,u){
  let i=0;while(i+2<keys.length&&u>keys[i+1][0])i++;
  const slope=k=>k<=0||k>=keys.length-1?0:(keys[k+1][1]-keys[k-1][1])/(keys[k+1][0]-keys[k-1][0]);
  const [a,A]=keys[i],[b,B]=keys[i+1],w=b-a,t=clamp((u-a)/w),q=t*t,c=q*t;
  return (2*c-3*q+1)*A+(c-2*q+t)*w*slope(i)+(3*q-2*c)*B+(c-q)*w*slope(i+1)
}
// How high a paw is carried, in millimetres, and how its pastern is turned.
const high={F:[[0,0],[.16,58],[.40,118],[.62,104],[.84,42],[1,0]],H:[[0,0],[.14,46],[.38,104],[.62,86],[.84,48],[1,0]]};
const hand={F:[[0,-26],[.18,-74],[.42,-88],[.66,-34],[.86,8],[1,14]],H:[[0,-34],[.16,-58],[.40,-50],[.66,-8],[.86,16],[1,20]]};
// k is his leg length against Dahuang's. The paws are given as footfalls.js
// gives them, in millimetres of the dog, and nothing here touches the street.
function gallopFeet(pads,k,phase){
  const feet={cycle:phase,move:0,quick:0,planted:{},gallop:phase-Math.floor(phase),turn:{}},length=1000*gallop.stride*k;
  for(const [name,[x,,z]] of Object.entries(pads)){
    const end=name[1],since=phase-gallop.starts[name],q=since-Math.floor(since),duty=gallop.duty[end],far=length*duty/2,on=q<duty,u=on?0:(q-duty)/(1-duty),v=(end==='F'?.40:.50)*length*(1-duty);
    const along=on?far*(1-2*q/duty):(2*u**3-3*u*u+1)*-far-(u**3-2*u*u+u)*v+(3*u*u-2*u**3)*far-(u**3-u*u)*v;
    feet[name]=[x*(end==='F'?.70:.96),on?0:k*through(high[end],u),z+along+(end==='H'?-6*k:-38*k)];
    feet.planted[name]=on;if(!on)feet.turn[name]=through(hand[end],u);
  }
  return feet
}
// How far the trunk is from standing: hip height, hip ahead, shoulder height,
// how much the back rounds, neck, head.
function gallopBody(p){
  const at=x=>cos(2*PI*(p-x)),shoulder=-17+5*at(.20)+7*at(.90);
  return [-7+17*at(.86),-3+12*at(.92),shoulder,20+19*at(.92),-8-.4*(shoulder+17),-5]
}

// The same for a spring backwards: he sinks on his haunches to push, and the back
// rounds while he is off the ground. p is the place in the spring.
function springBody(p){
  const over=x=>Math.max(0,cos(2*PI*(p-x))),up=over(.74),push=over(.42)+.8*over(.08);
  return [24*up-12*push,-6*push,21*up-9*push,14*up,-7*up,6*up]
}

// ---- the rest. frame counts 60 to the second from the start of the action.
const during=(f,a,b,c,d)=>smooth(a,b,f)*(1-smooth(c,d,f)),again=(f,n)=>f<0?-1:f%n;
const sits=32;   // how long he takes to sit down
function trick({action,frame=1,down,glad},t){
  const q={sit:0,down:down??0,paw:0,pat:0,howl:0,voice:0,shaking:0,shake:null,nose:0,glad:glad??0};
  if(action==='lie'){q.sit=smooth(1,sits,frame);q.down=down??smooth(18,62,frame);}
  else if(action==='paw'){
    const f=again(frame-sits,200);q.sit=smooth(1,sits,frame);q.paw=during(f,6,34,142,172);q.pat=q.paw*(during(f,52,62,64,76)+during(f,80,90,92,104));
  }else if(action==='howl'){
    const f=again(frame-sits,270);q.sit=smooth(1,sits,frame);q.howl=during(f,6,54,176,222);q.voice=during(f,38,60,164,190)*(.9+.1*sin(11*t));
  }else if(action==='shake'){
    // It starts at the head, runs back to the tail and ends in the same order.
    // u is where along him: 2 the head, 1 the chest, 0 the hips, -1 the tail.
    const f=again(frame-10,210),wave=u=>{const g=f-7*(2-u);return during(g,0,13,72,98)*sin(2*PI*4.4*f/60-.62*(2-u))};
    q.shaking=during(f,-6,8,92,116);q.shake=wave;
  }else if(action==='sniff')q.nose=smooth(1,34,frame);
  else if(action==='glad')q.glad=smooth(1,20,frame);
  return q
}

// How the dog builder's Dahuang carries himself. The story still owns
// where he stands, every footprint and the clock of each warning; src/game/slice
// /dahuang.js still says how far he growls, bows or loses his nerve. This file
// only hangs a bending spine, jointed legs, a tail and a jaw on them.
// One unit is 2 mm of the dog, 240 at the withers. Axes: x, up, forward. The
// builder's L is the side of +x, which the game calls R.

const size=2;
const rad=PI/180,angle=(a,b)=>Math.atan2(b[1]-a[1],b[2]-a[2])/rad;
const dist=(a,b)=>Math.hypot(a[1]-b[1],a[2]-b[2]),blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// Where the middle of each paw rests, in millimetres. His stride, the order of
// his feet and their lift are the ones the stand-off was tuned with.
const pads={LF:[-68,0,248],RF:[68,0,248],LH:[-95,0,-198],RH:[95,0,-198]};
const body={...dahuang,pads};
// Another dog of the same builder may stand higher or lower than he does. His
// hip and shoulder joints say how much, and his stride shortens with his legs.
const his={hip:[192,-100],blade:178,jaw:[71.4,17.85]};
const height=bones=>bones.thighL[0][1]/his.hip[0];
// At a trot the stride grows with the speed. He does not patter.
const gaitOf=bones=>{const k=height(bones);return {...body,stride:body.stride*k,lift:body.lift*k,reach:v=>mix(1,1.6,smooth(1.1,2.1,v/Math.sqrt(k)))}};

// hip height, hip ahead, shoulder height, how much the back rounds, neck, head
const stand=[192,-100,178,0,0,4],sit=[39,-33.5,171,40,17,3];
// How far the tail has turned by its root, quarter, half, three quarters, tip.
const curled=[58,95,150,205,255],level=[14,22,30,38,44],laid=[26,66,76,78,82],lowered=[-46,-64,-66,-52,-34];
const deepest=-94;   // how far his neck comes down to sniff
// Lying, elbows and chest are on the ground and the haunches stay folded.
const lying=[42,-33.5,53,10,8,2];
// The paw he offers is the one on the side of +x.
const offered=1;
// Seated, each heel lies this far ahead of the hip and the leg turns out.
const heel=17,splay=17;
const about=(v,c,a)=>{const s=sin(a*rad),k=cos(a*rad),x=v[0]-c[0],z=v[2]-c[2];return [c[0]+x*k+z*s,v[1],c[2]+z*k-x*s]};
const chain=[['lumbar',.26],['back',.58],['ribs',.855],['chest',1]];
const none=()=>0;
// A charge ends where the fight stops him, not on a fixed frame. The skid that
// slice/dahuang.js plays late in the charge starts at that moment instead.
const braked=(a,since)=>since>0?{...a,frame:Math.max(a.frame,mix(a.frame,Math.min(79,63+1.3*since),smooth(0,5,since)))}:a;
const fall=k=>{const u=(k+.5)/5*4,i=Math.min(3,Math.floor(u));return q=>mix(q[i],q[i+1],u-i)};

// mood holds what a story or the studio adds to any pose, 0 for nothing: open
// and tongue for the mouth, snarl for the lip, back and turn for the ears, nod,
// lean and look for the head in degrees, and tail from -1, low, to 1, curled.
function dogBody(bones,mood={}){
  const J=Object.fromEntries(Object.entries(bones).map(([n,[h,t]])=>[n,{h,t}]));
  const hip=[0,J.thighL.h[1],J.thighL.h[2]],blade=[0,J.armL.h[1],J.armL.h[2]];
  const long=(J.jaw.t[2]-J.jaw.h[2])/his.jaw[0],deep=(J.jaw.h[1]-J.jaw.t[1])/his.jaw[1];   // the jaw, for the tongue
  const k0=height(bones),tall=hip[1]-his.hip[0],along=hip[2]-his.hip[1],high=blade[1]-his.blade;

  // How high his nose is for a neck base at this height: chest, neck and face in degrees.
  const n1=[dist(J.neck1.h,J.neck2.h),angle(J.neck1.h,J.neck2.h)],n2=[dist(J.neck2.h,J.head.h),angle(J.neck2.h,J.head.h)],tip=[J.jaw.t[1]+12-J.head.h[1],J.jaw.t[2]+8-J.head.h[2]];
  const sniffing=(base,chest,neck,face)=>base+n1[0]*sin((n1[1]+mix(chest,neck,.75))*rad)+n2[0]*sin((n2[1]+neck)*rad)+tip[0]*cos(face*rad)+tip[1]*sin(face*rad);

  // The trunk keeps its length. The pelvis turns until the shoulders stand at
  // the height asked for, and the back shares out the bend between them.
  function trunk([hy,hz,sy,arch],sway,roll,lean,shake=none){
    const hung=hp=>{
      const M={pelvis:hang(spin(hp,-sway,roll+shake(0)),hip,[lean,hy,hz])};
      let parent='pelvis';
      for(const [n,share] of chain){
        M[n]=hang(spin(hp-arch*share,mix(-sway,sway,share),roll*(1-2*share)+shake(share)),J[n].h,at(M[parent],J[n].h));
        parent=n;
      }
      return M
    };
    let a=-70,b=85;
    for(let i=0;i<22;i++){const m=(a+b)/2;if(at(hung(m).chest,blade)[1]<sy)a=m;else b=m;}
    return {M:hung((a+b)/2),pitch:(a+b)/2}
  }

  function limb(M,parent,upper,lower,goal,bend,shift,a=at(M[parent],J[upper].h)){
    const h=J[upper].h,k=J[lower].h,e=J[lower].t,l1=dist(h,k),l2=dist(k,e);
    const v=[goal[1]-a[1],goal[2]-a[2]],far=Math.hypot(...v)||1,L=clamp(far,Math.abs(l1-l2)+5,l1+l2-.5),n=v.map(q=>q/far);
    const x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(0,l1*l1-x*x));
    const knee=[0,a[1]+n[0]*x+n[1]*y*bend,a[2]+n[1]*x-n[0]*y*bend],end=[0,a[1]+n[0]*L,a[2]+n[1]*L];
    M[upper]=hang(spin(angle(a,knee)-angle(h,k)),h,a);
    M[lower]=hang(spin(angle(knee,end)-angle(k,e)),k,[mix(a[0]+k[0]-h[0],k[0]+shift,.6),knee[1],knee[2]]);
    return end
  }

  return function pose(a,t,feet,ground){
    const e=acting(braked(a,feet.halt),t),q=trick(a,t),s=a.seat??Math.max(e.sit,q.sit),d=q.down,cycle=2*PI*feet.cycle;
    // fly: how much of him gallops, 0 to 1. back: how much of him springs back.
    const run=feet.gallop??0,fly=feet.gallop===undefined?0:feet.fly??1,back=feet.spring===undefined?0:feet.fly??1,on=feet.move*(1-s)*(1-fly)*(1-back);
    // He pants on a long run. When he only bluffs, his tongue stays in.
    const pants=fly*(a.action==='charge'||a.action==='lunge'?0:1);
    const sway=sin(cycle)*on,bounce=k0*(cos(2*cycle)-1)*on*(2.5+3.5*feet.quick);
    const {open:parted=0,tongue:panting=0,snarl=0,back:pinned=0,turn:aside=0,nod=0,lean=0,look:glance=0,tail:carried=1}=mood,lip=Math.max(e.growl,snarl),busy=1-Math.max(q.nose,q.howl,q.shaking),open=parted*busy,tongue=panting*busy,tongued=Math.max(tongue,.8*q.glad,.45*pants),gape=Math.max(e.mouth,open,.42*tongued,.62*q.voice,.62*q.glad,.42*pants);
    let P=[stand[0]+tall+k0*e.hind*.5+bounce,stand[1]+along+e.lean*.5,stand[2]+high+k0*(e.chest*.5-15*e.growl)+1.2*e.breath+bounce,
      13*e.growl-7*e.swell-15*e.bow+17*e.skid+14*e.recoil+6*e.retreat,
      e.neck/rad-19*e.growl*(1-.8*e.lunge)+2*sway*feet.quick,stand[5]+e.nod/rad*(1-.35*e.burst)-3*(1-e.growl)*e.unsure];
    P=blend(P,[sit[0],sit[1]+along,sit[2]+high+1.2*e.breath,sit[3],sit[4],sit[5]+e.nod/rad],s);
    if(d)P=blend(P,[lying[0],lying[1]+along,lying[2]+.8*e.breath,...lying.slice(3)],d);
    if(fly){const g=gallopBody(run);P=P.map((v,i)=>v+fly*g[i]*(i<3?k0:1));}
    if(back){const g=springBody(feet.spring);P=P.map((v,i)=>v+back*g[i]*(i<3?k0:1));}
    // On a flight his haunches and his shoulders each ride over their own tread.
    const climb=a.slope??0;
    if(climb){const steep=Math.min(1,Math.abs(climb)/.45);P[0]+=climb*pads.LH[2]/size-(climb<0?14:mix(17,8,fly))*steep;P[2]+=climb*pads.LF[2]/size-9*steep;P[4]+=.35*Math.atan(climb)/rad;}
    if(q.howl){P[2]+=2*q.howl;P[4]+=33*q.howl;P[5]+=(54+2*q.voice)*q.howl;}
    if(q.shaking){P[0]-=7*k0*q.shaking;P[2]-=9*k0*q.shaking;P[4]-=16*q.shaking;P[5]-=8*q.shaking;}
    if(q.glad){P[0]-=3*q.glad;P[4]+=4*q.glad;P[5]+=6*q.glad;}
    if(q.nose){const sink=clamp(sniffing(J.neck1.h[1],-8,deepest,-60)-13,26*k0,74*k0)*q.nose;P[2]-=sink;P[0]-=.22*sink;}
    // A bark throws his forehand up and forward and lets it drop again.
    if(a.gaze)P[5]+=a.gaze[1];
    const barks=a.action==='bark'||a.action==='allyBark',f0=a.frame??1,pop=barks?smooth(18,23,f0)*(1-smooth(24,31,f0)):0,land=barks?smooth(27,32,f0)*(1-smooth(33,44,f0)):0;
    if(barks){P[0]-=3*k0*pop;P[1]+=9*pop;P[2]+=k0*(13*pop-9*land);P[4]+=5*land-9*pop;P[5]+=9*pop-4*land;}
    const wiggle=q.glad*sin(5.2*PI*t),reach=q.paw*(1+.10*q.pat);

    // ---- footholds. The hind pair steps in under him to sit; the forefeet
    // reach out ahead for the bow and to stop a charge.
    const mark={};
    for(const [name,home] of Object.entries(pads)){
      const side=name[0]==='L'?-1:1,front=name[1]==='F',plant=front&&!feet.own?.[name]?clamp(e.bow+.53*e.skid):0;
      const p=[...feet[name]];
      // He steps in with one hind foot, then with the other.
      const step=side<0?smooth(0,.62,s):smooth(.36,1,s);
      if(!front){
        const q=J.htoeL.h,joint=J.thighL.h,seat=about([side*q[0],0,sit[1]+along+heel+J.footL.h[1]-q[1]],[side*joint[0],0,sit[1]+along],side*splay);
        // A mark is the middle of the paw, a little ahead of its ball.
        p[0]=mix(p[0],seat[0]*size-side*q[0]*size+home[0],step);p[1]=mix(p[1],0,step);p[2]=mix(p[2],(seat[2]-q[2])*size+home[2],step);
      }
      p[0]+=side*22*plant;p[2]+=119*k0*plant;
      p[1]+=k0*(38*sin(PI*plant)+(front?0:26*sin(PI*step)));
      if(q.glad&&front)p[1]+=30*k0*q.glad*Math.max(0,sin(5.2*PI*t+(side<0?PI:0)));
      if(pop&&front)p[1]+=30*k0*pop*(side>0?1:.72);
      feet.place?.(name,p);
      if(ground&&(feet.planted?.[name]||p[1]<(feet.floor?.[name]??0)+10))p[1]+=ground(p);
      mark[name]={name,side,front,plant,home,step:front?0:step,at:p.map(v=>v/size)};
    }
    // The body goes to its feet before a planted foot leaves its print.
    const mid=k=>(mark['L'+k].at[2]+mark['R'+k].at[2])/2;
    if(!s)P[1]+=.18*(1-fly)*(1-back)*clamp(mid('H')-pads.LH[2]/size,-40,40);
    const {M,pitch:hp}=trunk(P,2.6*sway+11*wiggle,1.6*sway-2.2*reach,-2.5*sway-5*reach,q.shake?u=>(17-3*u)*q.shake(u):none),cp=hp-P[3];
    if(e.swell||e.growl)for(const n of ['chest','ribs']){
      const w=1+.05*e.swell+.03*e.growl,f=M[n],q=J.chest.h,to=at(f,q);
      M[n]=hang({...f,x:f.x.map(v=>v*w),y:f.y.map(v=>v*w)},q,to);
    }

    // ---- neck and head. Looking back is shared all along the neck.
    const calm=1-Math.max(q.nose,q.howl,q.shaking),look=e.look/rad*calm+glance+(a.gaze?.[0]??0)*calm+q.nose*13*sin(1.1*t+.7*sin(.63*t))-4*reach,tilt=-0.12*look+3*cos(.92*t)*(1-e.growl)*calm+lean+5*reach+5*wiggle;
    const rolls=u=>q.shake?(2+18*u)*q.shake(u):0;
    // Nose to the ground: the neck comes down until the nose is a finger above it.
    let np=P[4],face=P[5];
    if(q.nose){
      const base=at(M.chest,J.neck1.h)[1],high=(n,f)=>sniffing(base,cp,n,f),want=13+2.5*sin(2.1*t);
      let lo=deepest,hi=0,f=-46;while(high(deepest,f)>want&&f>-74)f-=2;
      for(let i=0;i<18;i++){const m=(lo+hi)/2;if(high(m,f)>want)hi=m;else lo=m;}
      np=mix(np,(lo+hi)/2,q.nose);face=mix(face,f+1.1*sin(27*t),q.nose);
    }
    M.neck1=hang(spin(mix(cp,np,.5+.25*q.nose),.30*look,rolls(1.3)),J.neck1.h,at(M.chest,J.neck1.h));
    M.neck2=hang(spin(np,.66*look,rolls(1.65)),J.neck2.h,at(M.neck1,J.neck2.h));
    M.head=hang(spin(face+1.2*e.breath+nod,look,tilt+rolls(2)),J.head.h,at(M.neck2,J.head.h));
    M.jaw=into(M.head,hang(spin(-17*clamp(gape,0,1.2)),J.jaw.h,J.jaw.h));
    // As the mouth opens, the lower lip and the tongue settle down in the jaw.
    M.chin=into(M.jaw,{x:[1,0,0],y:[0,1,0],z:[0,0,1],p:[0,-5.8*smooth(0,.7,gape),0]});
    // The tongue rides in the jaw. Panting, its front slides out over the lower
    // lip, longer than it lies there, and bends down in front of it.
    const root=[0,J.jaw.h[1]-15*deep,J.jaw.h[2]+52*long],droop=spin(-46*tongued),far=1+.45*tongued;
    M.tongue=into(M.jaw,hang({...droop,z:droop.z.map(v=>v*far)},root,[0,root[1]-deep*mix(7*smooth(0,.7,gape),2.6,tongued),root[2]+11*long*tongued]));
    // In the growl alone the lip lifts and the two long teeth come down.
    M.fang=into(M.head,{x:[1,0,0],y:[0,1,0],z:[0,0,1],p:[0,-8*smooth(.1,.8,lip),0]});
    for(const k of ['L','R'])M['lip'+k]=into(M.head,{x:[1,0,0],y:[0,1,0],z:[0,0,1],p:[(k==='L'?.6:-0.6)*lip,4.4*lip,-1.2*lip]});

    // ---- ears. One stands and one is folded; both lie back when he is unsure.
    // A folded or hanging ear trails behind the head: out as he drops, back as he
    // rises. mood.loose says how freely each one swings; his own tipped ear, a bit.
    const loose=mood.loose??[.4,0],beat2=2*cycle-1.1;
    const out=on*(4+12*feet.quick)*(.5+.5*cos(beat2))+fly*40*(.5+.5*cos(2*PI*(run-.52)))+back*22*Math.max(0,cos(2*PI*((feet.spring??0)-.98)))+14*land+8*pop,trail=on*(3+6*feet.quick)*sin(beat2)-fly*17*cos(2*PI*(run-.30))-9*pop+7*land;
    for(const [k,o] of [['L',1],['R',-1]]){
      const free=loose[o>0?0:1],beat=(t+2.1*o+8)%6,flick=smooth(3.2,3.29,beat)*(1-smooth(3.33,3.64,beat)),back=clamp(Math.max(e.ears,pinned,.62*q.howl,.45*q.shaking,.30*q.glad,fly*(1-.7*free)*(.42+.22*cos(2*PI*(run-.55))))),flap=q.shake?46*q.shake(1.75):0;
      M['ear1'+k]=into(M.head,hang(spin(58*back+7*flick+free*trail,-o*(10*flick+24*back+34*aside),o*(26*back+2.2*cos(3*t+o)-free*out)-flap),J['ear1'+k].h,J['ear1'+k].h));
    }

    // ---- tail. Curled over his back, laid beside him in a sit, low in doubt.
    const wag=(mood.wag??1)*(.12+.11*e.bow+.10*e.bark)*sin(6.6*t+.61*sin(2.1*t))/rad*(1-q.glad);
    let parent='pelvis';
    for(let k=0;k<5;k++){
      const n='tail'+(k+1),take=fall(k),held=carried<0?mix(take(level),take(lowered),-carried):mix(take(level),take(curled),carried),turn=mix(mix(held,take(lowered),e.unsure*(1-s)),take(laid),s)+5*(sin(4.2*t-.54*k)+sin(.54*k))*(1-s)-54*d+fly*9*cos(2*PI*(run-.30-.09*k))-.34*fly*Math.max(0,take(curled)*carried);
      const aside=66*smooth(.05,.7,(k+.5)/5)*s;
      const f=into({...M.pelvis,p:[0,0,0]},spin(-turn,wag*(.64+.19*k)*(1-.6*s)-aside+(q.glad?(30+7*k)*q.glad*sin(5.2*PI*t-.34*k):0)+(q.shake?24*q.shake(-0.3*k):0)));
      M[n]=hang(f,J[n].h,at(M[parent],J[n].h));parent=n;
    }

    // ---- legs
    const bones=(k)=>n=>n+k;
    // How a paw hangs in the air: the gallop has its own, and blends with the walk's.
    const turned=(name,own)=>feet.turn?.[name]===undefined?own:mix(own,feet.turn[name],feet.turned??1);
    for(const m of Object.values(mark)){
      const n=bones(m.side>0?'L':'R'),turn=m.side*splay*m.step,socket=turn&&at(M.pelvis,J[n('thigh')].h);
      const away=turn?[J[n('htoe')].h[0]-m.home[0]/size,0,J.htoeL.h[2]-m.home[2]/size]:null;
      let [px,py,pz]=turn?about(m.at.map((v,i)=>v+away[i]),socket,-turn).map((v,i)=>v-away[i]):m.at,rest=m.home[2]/size,off=pz-rest;
      const lift=smooth(3,26,py-(feet.floor?.[m.name]??0)/size)*(1-s),behind=smooth(24,-34,off);
      const ball=J[n(m.front?'ftoe':'htoe')].h,joint=J[n(m.front?'hand':'foot')].h;
      const dx=px-m.home[0]/size;
      // The wrist or the hock, for this lean of the foot.
      const above=d=>{const v=at(spin(d),[0,joint[1]-ball[1],joint[2]-ball[2]]);return [joint[0]+dx,py+ball[1]+v[1],pz+ball[2]-rest+v[2]]};
      if(m.front){
        const roll=turned(m.name,clamp(off*.22,-26,14)*(1-lift)-(16+46*behind)*lift)+48*m.plant;
        let paw=roll,goal=above(paw),toe;
        const top=at(M.chest,J[n('arm')].h),want=clamp((goal[2]-top[2]+21)*.30,-20,24);
        M[n('scap')]=into(M.chest,hang(spin(want),J[n('scap')].h,J[n('scap')].h));
        const h=J[n('arm')].h,span=dist(h,J[n('fore')].h)+dist(J[n('fore')].h,J[n('fore')].t);
        if(d){
          // The elbow comes to rest behind the shoulder, the forearm ahead of it along the ground.
          const a=at(M[n('scap')],h),l1=dist(h,J[n('fore')].h),l2=dist(J[n('fore')].h,J[n('fore')].t),flat=86,over=at(spin(flat),[0,joint[1]-ball[1],joint[2]-ball[2]])[2];
          const elbow=a[2]-Math.sqrt(l1*l1-clamp(a[1]-13,0,l1-1)**2);
          pz=mix(pz,elbow+.99*l2-over-ball[2]+rest,d);py+=9*sin(PI*d);goal=above(paw=mix(paw,flat,d));toe=0;
        }
        if(reach&&m.side===offered){
          const a=at(M[n('scap')],h),l=span;
          goal=blend(goal,[.82*joint[0],a[1]-.13*l+9*q.pat,a[2]+.46*l],q.paw);paw=mix(paw,48+12*q.pat,q.paw);toe=14*q.paw;
        }
        const far=()=>{const q=at(M[n('scap')],h);return [q,Math.hypot(goal[1]-q[1],goal[2]-q[2])]};
        // The heel of the hand peels up, then the blade slides down the ribs.
        for(let i=0;i<12&&far()[1]>span*.985&&off<0;i++)goal=above(paw-=4);
        const [from,gap]=far(),slide=Math.max(0,gap-span*.985);
        if(slide){const f=M[n('scap')].p;f[1]+=(goal[1]-from[1])/gap*slide;f[2]+=(goal[2]-from[2])/gap*slide;}
        const end=limb(M,n('scap'),n('arm'),n('fore'),goal,-1,dx);
        M[n('hand')]=hang(spin(paw),joint,[goal[0],end[1],end[2]]);
        M[n('ftoe')]=hang(spin(toe??paw*.6*lift),ball,at(M[n('hand')],ball));
      }else {
        let paw=mix(turned(m.name,clamp(off*.30,-34,20)*(1-lift)-(8+30*behind)*lift)+.16*(stand[0]+tall-P[0]),92,m.step),goal=above(paw);
        if(m.step>.5)goal[1]=Math.max(goal[1],9);
        const H=at(M.pelvis,J[n('thigh')].h),span=dist(J[n('thigh')].h,J[n('shin')].h)+dist(J[n('shin')].h,J[n('shin')].t);
        const far=()=>Math.hypot(goal[1]-H[1],goal[2]-H[2]);
        // On a flight a paw in the air keeps clear of his haunch, or the knee
        // would come up past his back.
        const least=.46*span;
        if(a.slope&&!feet.planted?.[m.name]&&far()<least){
          const low=(feet.floor?.[m.name]??0)/size+goal[1]-py,y=Math.max(low,H[1]-Math.sqrt(Math.max(0,least**2-(goal[2]-H[2])**2)));
          goal[1]=Math.min(goal[1],y);
        }
        // At the end of a step the heel peels up while that brings the hock
        // nearer. The rest of the reach comes from the haunch.
        for(let i=0;i<16&&s<.3&&far()>span*.97;i++){const old=[far(),goal];goal=above(paw-4);if(far()>=old[0]){goal=old[1];break}paw-=4;}
        const d=far(),slide=Math.max(0,d-span*.985);
        if(slide){const w=slide/d;for(const i of [1,2])H[i]+=(goal[i]-H[i])*w;}
        const end=limb(M,'pelvis',n('thigh'),n('shin'),goal,1,dx,H);
        M[n('foot')]=hang(spin(paw),joint,[goal[0],end[1],end[2]]);
        M[n('htoe')]=hang(spin(paw*.6*lift),ball,at(M[n('foot')],ball));
        // The bent leg was solved in its own plane. Now the knee turns out.
        if(turn){
          const swing=hang(spin(0,turn),socket,socket);
          for(const q of ['thigh','shin','foot','htoe'])M[n(q)]=into(swing,M[n(q)]);
        }
      }
    }
    return {joints:M,sit:s,blink:clamp(e.blink),marks:mark,cues:e,tricks:q}
  }
}

// Joints shared by the four-footed rigs. The keys used by the cloth,
// coat and expression targets are extra skin anchors, not anatomical bones.
// Leg order is also the order in the contact charts in ANIMATION.md.

function contactPhase(gait,i,pair,run){
  return mix(mix(gait.walk[i],gait.diagonal[i],pair),gait.rotary[i],run)
}

// The stance marks are in metres, including through turns. Rig coordinates
// are in millimetres. Keep both transforms paired so the projection of a
// previously planted paw cannot change as the body turns around it.
function streetFrame(p){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const mark=(v,yaw=0)=>({x:p.x+.001*(c*v[0]+s*v[2]),z:p.z+.001*(c*v[2]-s*v[0]),y:p.y+.001*v[1],yaw:p.yaw+yaw});
  const place=(q,mark)=>{
    const dx=(mark.x-p.x)*1000,dz=(mark.z-p.z)*1000;
    q.x=c*dx-s*dz;
    q.z=c*dz+s*dx;
    q.y=1000*(mark.y-p.y);
    const d=mark.yaw-p.yaw;
    q.yaw=Math.atan2(Math.sin(d),Math.cos(d));
  };
  return {s,c,mark,place}
}

// Four independent supports. A footprint is in street metres and survives
// changes of direction, gait and speed. The rig solves to it in local mm.

const phase=q=>q-Math.floor(q);

// The kitten bounds over the risers. Keep the leading toes clear of a
// riser until the sole fits, including on the diagonal part of the run.
function tread(world,a,x,z,r=.024){
  if(!world?.runs)return a.y
  const ceiling=z>=world.runs[0].z2?world.landings[1].y+.17:.17;
  const sample=(dx,dz)=>supportAt(world,x+dx,z+dz,ceiling)?.y??a.y;
  const y=sample(0,0);
  return Math.max(y,sample(-r,-r),sample(r,-r),sample(-r,r),sample(r,r))
}

function footfalls(id,body){
  let prior;
  const steps={},prints={},standard=body.stride/1000;
  return (a,t,world)=>{
    const {x,y,z,yaw}=a,c=cos(yaw),s=sin(yaw);
    const dt=t-prior?.t;
    const dx=x-prior?.x,dz=z-prior?.z,d=Math.hypot(dx,dz);
    if(!dt&&d===0&&prior.yaw===yaw&&prior.y===y&&prior.action===a.action&&prior.frame===a.frame)return prior.feet
    const next=dt>0&&dt<.19&&d<standard*.8;
    // Watching Bao from a sit turns the haunches about a fixed centre.
    // Only actual travel advances the stride. During a pivot replant
    // each loaded paw in turn when the joint runs out of lateral reach.
    const travel=next?d:0;
    const seated=a.action==='sit'||a.action==='lie';
    const speed=next?travel/dt:Math.abs(a.speed||0);
    // body.reach says how much longer his stride grows with speed, if it does.
    const length=standard*(body.reach?.(speed)??1);
    const move=+(speed>.0001);
    const cycle=next?prior.feet.cycle+travel/length:(a.distance||0)/length;
    const [walk,trot]=body.steps?.trot??[1.75,2.9];
    const quick=body.steps?smooth(standard*walk,standard*trot,speed):smooth(walk,trot,speed);
    const stance=body.steps&&mix(...body.steps.stance,quick);
    const turn=next?yaw-prior.yaw:0;
    const feet={cycle,move,quick,speed,forward:next&&travel>.0001?[dx/d,dz/d]:[s,c],yawRate:next?Math.atan2(sin(turn),cos(turn))/dt:0,planted:{}};
    if(body.gait)feet.replant=dt>0&&(!next||d>=length*.5);
    const projection=streetFrame(a);
    // Set the print after posing the bow, lifted forepaw or folded hock.
    // If a turn or a change of gait calls for a new support without an
    // intervening swing, take a short step from the loaded print first.
    feet.place=(name,p,{floor=0,hold=false}={})=>{
      const old=next&&!feet.replant&&prints[name];
      const {x:goalX,z:goalZ}=projection.mark(p);
      let px=goalX,pz=goalZ,transfer;
      if(old&&old.t===t){
        for(let i=0;i<3;i++)p[i]=old.pad[i];
        return
      }
      if(old){
        const error=Math.hypot(px-old.x,pz-old.z);
        transfer=!hold&&old.transfer;
        const fore=name[1]==='F';
        const radius=length*(seated&&!fore?.024:.048)*(name[0]==='R'?1:.74);
        if(!hold&&!transfer&&old.loaded&&p[1]<floor+5&&error>radius)
          transfer={x:old.x,z:old.z,start:t-dt,duration:Math.min(.13,.075+error*.39)};
        // A sparse draw can skip the entire swing. In that case the
        // loaded pad is already on its new mark, not the old support.
        const skipped=transfer&&dt>=transfer.duration;
        if(transfer){
          const u=(t-transfer.start)/transfer.duration;
          if(u<1){
            px=mix(transfer.x,px,smooth(.12,.88,u));
            pz=mix(transfer.z,pz,smooth(.12,.88,u));
            const rise=seated?(fore?16:9):body.lift*.67;
            p[1]=Math.max(p[1],floor+sin(PI*u)*rise);
          }else transfer=null;
        }
        if(!skipped&&old.loaded&&p[1]<floor+5){px=old.x;pz=old.z;}
      }
      p[0]=1000*((px-x)*c-(pz-z)*s);
      p[2]=1000*((px-x)*s+(pz-z)*c);
      if(body.gait?.treads&&world?.runs){
        floor=1000*(tread(world,a,px,pz)-y);
        p[1]=Math.max(p[1],floor);
      }
      const loaded=p[1]<floor+5;
      feet.planted[name]=loaded;
      prints[name]={x:px,z:pz,loaded,transfer,t,pad:p.slice()};
    };
    if(!body.gait)for(const [name,[u,,v]] of Object.entries(body.pads)){
      const front=name[1]==='F';
      const delay=(name[0]==='R'?.5:0)+(front?contactPhase(body.steps,1,quick,0):0);
      const q=phase(cycle-delay);
      let swing=Math.max(0,(q-stance)/(1-stance));
      const offset=move*length*(stance*.5-q+smooth(.045,.955,swing));
      const rx=x+(u*c+v*s)*.001,rz=z+(v*c-u*s)*.001;
      // Dahuang steps sideways to line up and backs away facing Wick.
      const fx=next&&d>1e-6?dx/d:s,fz=next&&d>1e-6?dz/d:c;
      const old=next&&steps[name];
      let px=rx+offset*fx,pz=rz+offset*fz;
      let lift=move*body.lift*sin(PI*swing);
      let settle;
      // The bark starts with a sideways shuffle. The full forward
      // stride would leave the outside forepaw stranded across the
      // width of the chest. Land each paw a half step ahead, then
      // keep that mark while the chest crosses it. Measure by travel,
      // so two draws of the same warning tick cannot restart a step.
      let shuffle;
      const across=dx*c-dz*s;
      if(id==='dog'&&front&&a.action==='bark'&&old&&
        (abs(across)>.0001||old.shuffle&&a.speed)){
        shuffle=old.shuffle??{start:cycle-travel/length,side:Math.sign(across),from:prints[name]?.pad??body.pads[name]};
        const side=shuffle.side,lead=side*u>0;
        const step=length*.54,distance=(cycle-shuffle.start)*length;
        const beat=phase(distance/step+(lead?.61:.11));
        swing=Math.max(0,(beat-.28)/.72);
        const reach=step*(swing?-0.14*cos(PI*swing):.14-beat);
        const ease=smooth(0,.13,distance);
        const acrossStep=mix((shuffle.from[0]-u)*.001,side*reach+.019*Math.sign(u),ease);
        px=rx+c*acrossStep;
        pz=rz-s*acrossStep;
        lift=mix(shuffle.from[1],body.lift*.78*sin(PI*swing),ease);
        const along=(shuffle.from[2]-v)*.001*(1-ease);
        px+=s*along;pz+=c*along;
      }else if(old&&move&&!swing&&!old.swing&&Math.hypot(rx-old.x,rz-old.z)<length*.39){
        px=old.x;pz=old.z;
      }else if(old&&!move&&(old.moving||old.settle)){
        // A short last step, as opposed to dragging back to neutral.
        const from=old.settle||{...old,t:t-dt};
        const u=smooth(0,.13,t-from.t);
        if(u<1){
          settle=from;
          px=mix(from.x,rx,u);pz=mix(from.z,rz,u);
          lift=mix(from.lift,0,u)+sin(PI*u)*body.lift*.49;
        }
      }
      feet[name]=[1000*((px-x)*c-(pz-z)*s),lift,
        1000*((px-x)*s+(pz-z)*c)];
      feet.planted[name]=!swing&&!settle;
      steps[name]={x:px,z:pz,swing,moving:move||!!shuffle,lift,settle,shuffle};
    }
    prior={t,x,y,z,yaw,feet,action:a.action,frame:a.frame};
    return feet
  }
}

export { dogBody, footfalls, gaitOf, gallop, gallopFeet, sits };
