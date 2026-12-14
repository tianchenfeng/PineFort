import * as T from 'three'
import {chapter,index,wide,heroes,home,profile,saved} from '../campaign/catalog.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const scene=new T.Scene()
const camera=new T.OrthographicCamera(-9,9,18,-18,.1,120)
camera.position.set(0,39,31);camera.lookAt(0,0,0)
if(wide){
  document.body.classList.add('wide')
  camera.position.set(-31,39,4);camera.lookAt(0,0,4)
}
document.title=wide?'PineFort:Landscape':'PineFort:Portrait'
const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
document.querySelector('main').prepend(renderer.domElement)
export function resize(){
  const {clientWidth:w,clientHeight:h}=renderer.domElement
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.setSize(w,h,false)
  camera.right=wide?Math.max(12,8.1*w/h):9;camera.left=-camera.right
  camera.top=camera.right*h/w;camera.bottom=-camera.top
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
resize()
export function screen(x,y,z){
  const p=new T.Vector3(x,y,z).project(camera)
  return [(1+p.x)*50,(1-p.y)*50]
}
export const render=()=>renderer.render(scene,camera)
export function follow(z,dt,x=0){
  if(wide){
    camera.position.z+=(Math.max(3,z)-camera.position.z)*(1-Math.exp(-dt*6))
    camera.position.x+=(-31+x*.47-camera.position.x)*(1-Math.exp(-dt*7))
    camera.updateMatrixWorld()
    return
  }
  const target=31+Math.max(0,Math.min(12,z-7))
  camera.position.z+=(target-camera.position.z)*(1-Math.exp(-dt*6))
  camera.updateMatrixWorld()
}
scene.add(new T.HemisphereLight(0xfffaff,0xffe3c2,1.78))
const sun=new T.DirectionalLight(0xfff2d8,2.04)
sun.position.set(-6,10,4);scene.add(sun)
const mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})
const cube=new T.BoxGeometry(), shapes={}
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function part(g,geo,c,x,y,z,w,h,d,roll=0){
  const m=new T.Mesh(geo,mat);m.userData.tint=c;m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.z=roll;g.add(m);return m
}
function box(g,c,...args){return part(g,cube,c,...args)}
function round(g,c,x,y,z,r,h,top=1,n=8){
  const key=top+':'+n
  return part(g,shapes[key]??=new T.CylinderGeometry(top,1,1,n),c,x,y,z,r,h,r)
}
// Bake the tiny flat-shaded parts together so a whole character is one draw call.
function bake(g){
  g.updateMatrixWorld(true)
  const parts=[]
  g.traverse(m=>{
    if(!m.isMesh)return
    const geo=m.geometry.toNonIndexed().applyMatrix4(m.matrixWorld)
    const col=new T.Color(m.userData.tint), buff=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<buff.length;i+=3)col.toArray(buff,i)
    geo.setAttribute('color',new T.BufferAttribute(buff,3));parts.push(geo)
  })
  return new T.Mesh(mergeGeometries(parts),mat)
}
const ground=new T.Group(),wood=0x925033,oak=0xbc7540,dark=0x583630,gold=0xffb419,blue=0x2460ba,ivory=0xffdf9e
let seed=743
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const pick=a=>a[Math.floor(rand()*a.length)]
function patch(c,x,z,w,d,y=.008,n=10){
  const p=round(ground,c,x,y,z,w,.012,1,n);p.scale.z=d;return p
}
box(ground,chapter.grass,0,-.26,0,48,.5,104)
for(let i=0;i<145;i++)patch(index?new T.Color(chapter.grass).multiplyScalar(.88+rand()*.18):pick([0x80c86b,0x72bf64,0x85c96c]),rand()*20-10,rand()*48-24,rand()*2+.5,rand()+.4,.001+i*.00005)
export function lane(z,side){
  const spread=Math.min(index===1?5:6.6,Math.max(0,z-2)*.63)
  return side*spread+([3,6,9].includes(index)?Math.sin(z*.58)*.92:0)
}
for(let i=-22;i<76;i++){
  const z=i*.42
  for(const s of z>2?(index===1?[-1,1]:[-1,0,1]):[0]){
    const x=lane(z,s)
    patch(0xd6ae6e,x,z,1.68+rand()*.23,1.35,.02)
    patch(0xf6d797,x,z,1.51+rand()*.22,1.26,.036)
    patch(0xe8c688,x+rand()*2.9-1.45,z,.08+rand()*.18,.085,.05,6)
  }
}
for(const s of [-1,1]){
  patch(0xe9c587,4*s,-7,4.3,3,.024)
  patch(0xf6d797,3.6*s,-7,4,2.65,.033)
}
function pine(x,z,k){
  if(index&&index!==2){
    round(ground,chapter.tree,x,k,z,k*.53,k*2,index%3===1?.85:.18,6)
    if(index===3||index===6)round(ground,0xff9864,x,2*k,z,k,k*.8,.28,8)
    else round(ground,chapter.tint,x,k*2.24,z,k*.46,k*.65,.2,5)
    return
  }
  patch(0x509457,x+.22,z-.18,k,k*.82,.017)
  round(ground,wood,x,.62*k,z,.2*k,k*1.4)
  const c=pick([[0x166656,0x208560,0x42a45e],[0x246e50,0x419752,0x78b946],[0x155952,0x207568,0x36976c]])
  for(let i=0;i<3;i++)round(ground,index===2&&i===2?0xf1faff:c[i],x,k*(1.45+i*.78),z,k*(1.12-i*.19),k*2.05,0,7)
}
function rock(x,z,k){
  const p=round(ground,0x92958a,x,k*.36,z,k,k*.87,.69,6);p.rotation.y=rand()*3
  round(ground,0xb3b5a0,x+k*.5,k*.16,z+.3*k,k*.51,k*.44,.6,5)
}
for(let i=0;i<115;i++)pine(rand()*22-11,-12-rand()*17,.7+rand()*.92)
for(const s of [-1,1]){
  for(let i=0;i<26;i++){
    const z=-11+i*1.5
    if(z>10&&!index)continue
    pine(s*((wide?10.5:8.5)+rand()*1.7),z,.76+rand()*.68)
  }
  for(let i=0;i<16;i++)rock(s*(7.5+rand()*1.8),rand()*19-9,.36+rand()*.56)
  if(!home)for(let i=0;i<23;i++)pine(s*(3.45+rand()*.55),15+rand()*23,.52+rand()*.63)
}
for(let i=0;i<550;i++){
  const x=rand()*18-9,z=rand()*32-13
  if(Math.abs(x)<1.95||Math.abs(Math.abs(x)-lane(z,1))<2||Math.abs(z+7)<2.9)continue
  for(let j=-1;j<=1;j++)box(ground,pick([0x599d45,0xa8da48,0x479948]),x+j*.105,.1,z,.075,.17+rand()*.2,.07,-j*.46)
  if(i%5===0)round(ground,pick([0xffe636,0xfff6cc,0xff8547]),x,.3,z,.11,.12,1,6)
}
// Walled camp, two distinct workshops, crenellated lookouts.
for(const s of [-1,1]){
  const x=4.65*s,z=-7.65,c=s<0?0xc34b25:blue
  patch(0xb99760,x+.24,z-.25,2.65,2.29,.056)
  const h=group(ground,x,0,z);h.rotation.y=-s*.19
  box(h,ivory,0,1,0,3.6,2,3.3)
  box(h,0x827165,0,.27,0,3.95,.52,3.5)
  for(const a of [-1,1]){
    box(h,dark,a*1.72,1,1.66,.25,2.1,.25)
    box(h,wood,a*1.16,1.2,1.67,.66,.83,.12)
    box(h,s<0?0xff9e23:0x493734,a*1.16,1.22,1.76,.47,.57,.1)
    box(h,oak,a*1.16,1.22,1.83,.09,.61,.06)
    box(h,dark,a*1.13,2.56,0,2.75,.28,4.13,-a*.54)
    for(let j=0;j<4;j++)box(h,j%2?c:s<0?0xeb632b:0x3883da,a*(.29+j*.55),3.28-j*.33,0,.82,.22,4.21,-a*.42)
    box(h,oak,a*1.12,2.62,2.13,2.69,.2,.17,-a*.54)
  }
  box(h,dark,0,.95,1.71,1.27,1.9,.15)
  box(h,oak,0,.84,1.78,.94,1.6,.1)
  box(h,wood,0,2,1.76,3.7,.21,.2)
  box(h,gold,.29,.84,1.88,.13,.13,.12)
  box(h,oak,0,.13,2.12,1.52,.24,.59)
  box(h,dark,0,3.56,0,.34,.27,4.45)
  if(s<0){
    box(h,0x7a706b,-1.37,3.29,-.74,.82,2,.82)
    box(h,0x504648,-1.37,4.34,-.74,1,.25,1)
    box(h,0x292536,-1.37,4.47,-.74,.69,.04,.69)
    box(h,wood,1.7,.49,2.6,.79,.92,.75)
    box(h,0x454556,1.7,1.1,2.6,1.2,.35,.59)
  }else{
    box(h,wood,0,4,0,.1,2,.1)
    box(h,blue,.68,4.56,0,1.39,.8,.1)
    box(h,gold,.57,4.56,.06,.36,.36,.04,.78)
    for(let j=0;j<3;j++)round(h,[0xfcdfad,0xcc4030,0xffdfad][j],-1.84,.98,2.48+j*.09,.65-j*.19,.13,1,12).rotation.x=1.23
  }
  for(let j=0;j<17;j++){
    const a=s*(1.72+j*.46),y=1.39+rand()*.24
    round(ground,j%2?wood:oak,a,y/2,-1,.275,y,1,6)
    round(ground,0xe5a663,a,y+.2,-1,.276,.41,0,6)
  }
  for(const y of [.39,1.19])box(ground,dark,5.37*s,y,-.76,7.7,.16,.15)
  const t=group(ground,s*5.65,0,-1)
  for(const a of [-1,1])for(const b of [-1,1]){
    box(t,wood,a*.94,1.37,b*.88,.34,2.74,.34)
    box(t,gold,a*.94,2.38,b*.88,.38,.13,.38)
    box(t,oak,a*.99,3.06,b*.91,.45,.79,.51)
  }
  box(t,dark,0,2.53,0,2.65,.39,2.44)
  box(t,oak,0,2.77,0,2.59,.19,2.4)
  box(t,blue,0,2.14,1.27,.96,1.41,.1)
  box(t,gold,0,2.14,1.34,.47,.47,.09,.78)
  box(ground,dark,1.53*s,1,-1,.35,2.16,.61)
  box(ground,oak,1.53*s,2.17,-1,.5,.24,.7)
}
const gateParts=new T.Group()
for(let i=-3;i<=3;i++)box(gateParts,i%2?oak:wood,i*.39,.8,0,.37,1.6,.34)
for(const y of [.29,1.27])box(gateParts,dark,0,y,.24,2.9,.18,.16)
box(gateParts,gold,0,.81,.35,.51,.51,.13,.78)
const gate=bake(gateParts)
gate.position.z=-1;scene.add(gate)
export function openGate(open,dt){
  gate.position.y+=((open?-1.9:0)-gate.position.y)*(1-Math.exp(-dt*13))
}
scene.add(bake(ground))

function model(kind){
  const g=new T.Group(),enemy=kind>=4,hero=kind===0
  const hand=new T.Group(),foot=new T.Group()
  box(foot,dark,0,-.19,.05,.32,.42,.43)
  const c=[heroes[home?profile.hero:saved.role??0][3],0x16887b,0x4d73af,0x9654d5,chapter.tint,0x933397,0x693238,0x38285f][kind]
  const skin=enemy?0x83b936:0xffbb78
  for(const a of [-1,1]){
    box(a>0?hand:g,c,a*.45,.79,0,.31,.41,.5)
    box(a>0?hand:g,skin,a*.47,.59,.18,.26,.29,.31)
    box(g,0x271d24,a*.205,1.36,.438,.119,.19,.067,enemy?a*.22:0)
    if(enemy)box(g,skin,a*.55,1.41,0,.39,.25,.18,a*.55)
  }
  box(g,c,0,.73,0,.73,.78,.55)
  box(g,dark,0,.56,0,.78,.15,.59)
  box(g,gold,0,.57,.31,.19,.19,.06)
  box(g,skin,0,1.39,0,.91,.74,.85)
  box(g,c,0,1.71,-.06,1.06,.41,1)
  box(g,c,0,1.41,-.36,1,.65,.51)
  box(g,hero?gold:dark,0,1.62,.46,1.12,.15,.13)
  if(hero||kind===7){
    for(let i=-1;i<=1;i++)box(g,gold,i*.39,1.88,.39,.22,i?.42:.65,.23,i*-.19)
    box(g,0xf64031,0,1.78,.53,.19,.19,.08,.78)
    box(g,0xe43226,0,.91,-.46,.92,1.12,.14).rotation.x=.28
    box(g,0xe43226,0,1.03,0,.91,.18,.76)
  }
  if(kind===2||kind===3||hero){
    round(hand,wood,.62,1,.37,.069,1.48)
    round(hand,kind===2?0x64ec96:0x54dcff,.62,1.79,.37,.225,.46,0,5)
    round(hand,gold,.62,1.54,.37,.24,.16)
  }else{
    box(g,enemy?dark:blue,-.48,.69,.42,.68,.79,.17)
    box(g,gold,-.48,.69,.53,.29,.29,.07,.78)
  }
  const rig=new T.Group(),torso=bake(g),arm=bake(hand),boot=bake(foot)
  arm.geometry.translate(-.45,-.84,0);arm.position.set(.45,.84,0)
  boot.position.set(-.21,.4,0)
  const other=boot.clone();other.position.x=.21
  rig.add(torso,arm,boot,other)
  return rig
}
const models=Array.from({length:8},(_,i)=>model(i))
const shadow=new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x282332,transparent:true,opacity:.24,depthWrite:false}))
shadow.rotation.x=-Math.PI/2
export function actor(kind,x,z,k,y=0){
  const g=group(scene,x,y,z),body=models[kind].clone(),shade=shadow.clone()
  shade.position.set(.11,.078,-.06);shade.scale.set(.76,.56,1)
  g.add(body,shade);g.scale.setScalar(k)
  body.rotation.order='YXZ'
  body.rotation.y=kind>=4?Math.PI:0
  return {g,body,kind,x,z,k,y,cd:0,hit:0,strike:0,stride:0,pace:0}
}
const disc=new T.Group()
for(let j=0;j<3;j++)round(disc,[0xd2760e,0xffdc2e,0xffad04][j],0,j*.08,0,[.34,.34,.235][j],.09,1,12)
box(disc,0xffef6c,0,.23,0,.22,.06,.22,.78)
export const coin=bake(disc)
coin.scale.set(1.42,1,1.42)
export function drop(x,z,value){
  const g=coin.clone();scene.add(g);g.rotation.x=.65;return {g,x,z,value}
}
const ball=new T.SphereGeometry(1,6,5),lights=[0x84faff,0xfffb98,0xff6440].map(color=>new T.MeshBasicMaterial({color}))
export function spark(x,y,z,i,r){
  const g=new T.Mesh(ball,lights[i]);scene.add(g);g.position.set(x,y,z);g.scale.setScalar(r);return g
}
