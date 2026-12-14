import * as T from 'three'
import {scene,screen} from '../scene/world.js'
import {profile,index,wide} from '../campaign/catalog.js'

const box=new T.BoxGeometry(),gem=new T.OctahedronGeometry(.48)
function label(css){
  const el=document.createElement('div');el.className=css
  document.querySelector('#labels').append(el);return el
}
function place(el,x,y,z){
  const [u,v]=screen(x,y,z)
  el.style.left=u+'%';el.style.top=v+'%'
}
export function projects(s,notify,towers){
  const pads=[[-3.3,-4.24],[3.3,-4.24],[-3.45,1.45],[3.45,1.45]].map(([x,z])=>{
    const pad=label('foundation');pad.textContent='＋ 存金'
    return {x,z,pad,lit:0}
  })
  const structures=towers.map(a=>{
    const tag=label('badge'),model=new T.Group()
    model.position.set(a.x,0,a.z);scene.add(model)
    const ring=new T.Mesh(new T.RingGeometry(.84,1,32),new T.MeshBasicMaterial({color:0xffed66,transparent:true,side:T.DoubleSide}))
    ring.rotation.x=-Math.PI/2;model.add(ring)
    const stone=new T.MeshStandardMaterial({color:0x736686})
    const gold=new T.MeshStandardMaterial({color:0xffbf22})
    const glow=new T.MeshBasicMaterial()
    function part(x,y,z,w,h,d,mat,tier,geo=box){
      const m=new T.Mesh(geo,mat)
      m.scale.set(w,h,d);m.position.set(x,y,z);m.userData.tier=tier;model.add(m)
      return m
    }
    part(0,1.24,0,2.35,2.5,2.15,stone,1)
    part(0,2.81,0,2.96,.28,2.78,gold,1)
    for(const i of [-1,1])for(const j of [-1,1]){
      part(i*1.14,2,j*1.08,.36,3.95,.36,gold,1)
      part(i*1.14,4.25,j*1.08,.72,1.1,.72,glow,2,gem)
    }
    part(0,5.1,0,1.96,1.4,1.96,stone,3,new T.ConeGeometry(1,1,4))
    const crystal=part(0,6,0,1.1,1.6,1.1,glow,4,gem)
    return {a,model,ring,tag,crystal,glow}
  })
  let last=s.tower,burst=0
  function layout(dt){
    if(last!==s.tower){last=s.tower;burst=1.65;notify(`双塔升至 Lv.${last+1} · 每塔攻击 +6`)}
    burst=Math.max(0,burst-dt)
    for(const a of pads){
      place(a.pad,a.x,.05,a.z)
      a.lit=Math.max(0,a.lit-dt)
      a.pad.style.background=a.lit?'#ffb121bf':''
    }
    for(const {a,model,ring,tag,crystal,glow} of structures){
      const rise=Math.min(1.5,s.tower*.3)
      const bounce=burst?Math.sin((1.65-burst)*9)*burst*.085:0
      model.scale.y=1+rise/3+bounce
      a.y=2.88+rise+3*bounce
      for(const part of model.children)if(part!==ring)part.visible=s.tower>=part.userData.tier
      glow.color.setHSL((.13+s.tower*.19)%1,.94,.67)
      crystal.rotation.y+=dt*2.5
      ring.visible=burst>0
      ring.position.y=.15+(1-burst/1.65)*4
      ring.scale.setScalar(1.35+(1.65-burst)*1.65)
      ring.material.opacity=Math.min(1,burst*1.7)
      tag.textContent=`Lv.${s.tower+1}`
      tag.style.background=burst?'#ab5102':''
      place(tag,a.x,wide?1:1.2,a.z+(wide?-1.98:1.55))
    }
  }
  function deposit(a,value){
    s.cash+=value*(index===8?2:1)*(s.items?.mint&&Math.random()<.2?2:1)
    profile.delivered++;a.lit=.32
  }
  return {layout,deposit,at:h=>pads.find(a=>Math.abs(h.x-a.x)<1.42&&Math.abs(h.z-a.z)<1.11)}
}
