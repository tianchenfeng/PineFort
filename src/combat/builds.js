import {chapter,index,heroes} from '../campaign/catalog.js'
import {dist,nearest} from './waves.js'
import {scene} from '../scene/world.js'
import * as T from 'three'

export const goods={
 fire:['火球法杖','灼烧并扩散','ember'],ice:['寒冰法杖','群体冻结','frost'],
 bolt:['雷鸣法球','连锁闪电','coil'],vine:['藤蔓之心','缠绕定身','root'],
 gear:['旋转齿轮','近身横扫','clock'],soul:['灵魂灯笼','抽取生命','heart'],
 void:['黑洞宝珠','聚拢敌人','star'],coin:['黄金算盘','存款增伤','mint'],
 relic:[chapter.relic,'本章秘宝 · '+['束缚','灼烧','冰封','毒雾','闪电','陨火','潮汐','聚拢','财富','连击'][index],'seal'],
 magnet:['大磁铁','扩大拾金范围'],mint:['双倍印章','20% 概率双倍入账'],
 clock:['旧怀表','所有攻击冷却 −15%'],heart:['巨人之心','生命上限 +60'],
 ember:['熔岩之心','主攻 +7'],frost:['冰霜戒指','主攻附带减速'],
 coil:['磁暴核心','双塔附带溅射'],root:['生命种子','每秒恢复 2 点生命'],
 star:['星尘','所有副装备伤害 +40%'],seal:['遗迹印章','主攻射程 +1.5'],
 curse:['疯狂面具','主攻加速 70% · 最大生命 −30%'],
 army:['军团徽章','随从上限 +1'],spring:['弹簧背包','满载时移速 +38%']
}
const evolved={fire:'微型太阳',ice:'永恒暴雪',bolt:'雷神领域',vine:'荆棘森林',gear:'机械蜂群',soul:'灵魂虹吸',void:'末日引力',coin:'黄金风暴',relic:'远古·'+chapter.relic}
const limit=s=>s.role===6?4:5
export function roll(s,free=false){
  const pool=Object.keys(goods).filter(k=>goods[k][2]?(s.items[k]||0)<5:!s.items[k])
  if(free)s.refresh=0
  else s.refresh++
  s.offers=Array.from({length:4},(_,i)=>{
    const old=s.offers[i]
    if(old?.lock)return old
    if(!pool.length)return null
    const id=pool.splice(Math.floor(Math.random()*pool.length),1)[0]
    const rank=goods[id][2]?Math.min(4,1+Math.floor(Math.random()*(1+s.wave/7))):1
    return {id,rank}
  })
}
export function market(s,row,toast){
  const owned=Object.keys(s.items).filter(k=>s.items[k]&&goods[k][2])
  const price=(id,n)=>goods[id][2]?20*n:30
  row(`主攻 · ${heroes[s.role][1]}`,`副装备 ${owned.length}/${limit(s)} · 重复购买合成，最高 V 级`)('刷新',s.role===9&&!s.refresh?0:5+s.refresh*4,()=>roll(s))
  s.offers.forEach((o,i)=>{
    if(!o)return
    const [name,desc,partner]=goods[o.id],n=s.items[o.id]||0
    const rank=Math.min(o.rank,5-n)
    const add=row(name+(partner?` +${rank}级`:''),desc)
    if(n<5&&(partner||!n)&&(!partner||n||owned.length<limit(s))){
      add('购买',price(o.id,rank),()=>{
        s.items[o.id]=n+rank;s.offers[i]=null
        if(partner&&n+rank===5&&s.items[partner])toast('进化 · '+evolved[o.id])
      })
    }
    add(o.lock?'解锁':'锁定',0,()=>o.lock=!o.lock,true)
  })
  for(const [id,n] of Object.entries(s.items)){
    const [name,desc,partner]=goods[id]
    const evo=partner&&n===5&&s.items[partner]
    const add=row('已持有 · '+(evo?evolved[id]:name)+(partner?' Lv.'+n:''),partner&&!evo?'满级搭配'+goods[partner][0]+'进化':desc)
    if(partner&&n<5)add('强化',20,()=>s.items[id]++)
    add('出售',-price(id,n)/2,()=>delete s.items[id],true)
  }
}
const ringGeo=new T.RingGeometry(.89,1,28)
const materials=new Map()
export function pulse(a,r,color,fx){
  if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.69,depthWrite:false}))
  const g=new T.Mesh(ringGeo,materials.get(color))
  g.rotation.x=-Math.PI/2;g.position.set(a.x,.13,a.z);scene.add(g)
  fx.push({g,ring:r,age:0,dur:.44})
}
export function arsenal(s,hero,enemies,fx,hit){
  const cooldown={}
  return (dt,t)=>{
    for(const [id,n] of Object.entries(s.items)){
      const partner=goods[id][2]
      if(!partner)continue
      cooldown[id]=(cooldown[id]||0)-dt
      if(cooldown[id]>0)continue
      const evo=n>=5&&s.items[partner],k=id==='relic'?['vine','fire','ice','fire','bolt','fire','ice','void','coin','bolt'][index]:id
      const target=nearest(hero,enemies,k==='gear'?3.8:7)
      if(!target)continue
      const center=k==='gear'?hero:target
      const radius=(k==='bolt'?5:k==='gear'?3.8:2.6)+(evo?1.6:0)
      cooldown[id]=(1.65-n*.13)*(evo?.6:1)*(s.items.clock?.85:1)
      const power=(12+n*6+(k==='coin'?Math.min(55,s.cash*.11):0))*(evo?2:1)*(s.items.star?1.4:1)
      pulse(center,radius,({ice:0x70edff,fire:0xff7135,void:0xba7cff,vine:0x7efa55})[k]||0xffdf51,fx)
      let hits=0
      for(const a of enemies){
        if(!a.hp||dist(a,center)>radius||hits>=(evo?24:k==='bolt'?5:10))continue
        hits++
        if(k==='ice'||k==='vine')a.frozen=t+(a.kind===7?.16:k==='vine'?.85:.56)
        if(k==='fire')a.burn=t+2
        if(k==='void'){a.x+=(center.x-a.x)*.7;a.z+=(center.z-a.z)*.7}
        hit(a,power)
      }
      if(k==='soul')hero.hp=Math.min(hero.max,hero.hp+hits*2)
    }
  }
}
