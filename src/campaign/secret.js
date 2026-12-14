import * as T from 'three'
import {scene} from '../scene/world.js'
import {index,chapter,profile,persist} from './catalog.js'
import {dist} from '../combat/waves.js'
import {dev} from '../dev/tools.js'

// A landmark belongs to the scene only. It is never in the combat target list.
export function secret(s,hero,toast,save){
  const at={x:index%2?-5:5,z:11+index%5}
  const npc=new T.Group();scene.add(npc)
  const cube=new T.BoxGeometry()
  function part(color,x,y,z,w,h,d){
    const m=new T.Mesh(cube,new T.MeshStandardMaterial({color}))
    m.position.set(x,y,z);m.scale.set(w,h,d);npc.add(m)
  }
  if(!index){
    part(0xfffafa,0,.45,0,1,.9,.9)
    for(const side of [-1,1]){
      part(0xffffff,side*.31,1.2,0,.26,.95,.27)
      part(0xff9daf,side*.31,1.23,.14,.14,.61,.04)
      part(0x302940,side*.24,.61,.48,.1,.14,.08)
    }
  }else{
    part(0x805234,0,.47,0,1.35,.88,1)
    part(0xffc637,0,.84,0,1.44,.18,1.08)
    part(chapter.tree,0,1.32,0,.48,.65,.48)
  }
  const btn=document.createElement('button');btn.id='secret';btn.hidden=true
  document.querySelector('main').append(btn)
  btn.onclick=()=>{
    if(hero.hp<=0||s.gift||dist(hero,at)>2.6)return
    if(!index){
      if(!dev.cash&&s.cash<4)return toast('投喂需要 4 存金')
      if(!dev.cash)s.cash-=4
      s.feeds++
      if(s.feeds<3){toast(`白兔开心地跳了起来 · ${s.feeds}/3`);save();return}
    }
    s.gift=true
    if(!profile.secrets.includes(index))profile.secrets.push(index)
    persist();s.items.seal=1
    s.cash+=25
    toast('发现秘密！遗迹印章 · 存金 +25');save()
  }
  return t=>{
    npc.position.set(at.x,.12+.16*Math.abs(Math.sin(t*3)),at.z)
    npc.visible=!s.gift
    btn.hidden=s.gift||hero.hp<=0||dist(hero,at)>2.6
    btn.textContent=index?'打开秘匣':`投喂白兔 ${s.feeds}/3 · 4 金`
  }
}
