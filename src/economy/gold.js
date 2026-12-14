import {Group,Vector3} from 'three'
import {scene,coin,drop} from '../scene/world.js'
import {dist} from '../combat/waves.js'

export function gold(s,hero,sites,ping,dev){
  const pile=new Group()
  hero.body.add(pile)
  const drops=s.loot.map(a=>drop(...a)),delivery=[]
  let cooldown=0,combo=0
  function stack(){
    const visible=Math.min(18,s.bag.length)
    while(pile.children.length<visible){
      const m=coin.clone()
      m.position.y=pile.children.length*.235
      pile.add(m)
    }
    while(pile.children.length>visible)pile.children.at(-1).removeFromParent()
  }
  stack()
  function scatter(a){
    const n=a.kind===7?7:a.kind===6?2:1
    for(let j=0;j<n;j++){
      const angle=j*2*Math.PI/n+Math.random()*.6
      const value=(a.kind===7?8:4)+Math.floor(s.wave/3)
      if(drops.length>=110){
        let near=drops[0]
        for(const d of drops)if(dist(a,d)<dist(a,near))near=d
        near.value+=value
        continue
      }
      const c=drop(a.x,a.z,value)
      c.age=0;c.vx=Math.cos(angle)*2.8;c.vz=Math.sin(angle)*2.8
      drops.push(c)
    }
  }
  function update(dt,t){
    pile.position.set(.69+.06*Math.sin(t*6),.94,-.91)
    pile.rotation.z=-.08+.04*Math.sin(t*8)
    cooldown-=dt
    const site=hero.hp>0&&sites.at(hero)
    if(site&&cooldown<=0&&s.bag.length){
      const m=pile.children.at(-1)
      const from=m.getWorldPosition(new Vector3())
      scene.add(m)
      delivery.push({m,from,site,age:0})
      sites.deposit(site,s.bag.pop())
      stack()
      ping(550+45*(s.bag.length%18))
      cooldown=.115
    }
    for(let i=delivery.length-1;i>=0;i--){
      const {m,from,site:a}=delivery[i],p=(delivery[i].age+=dt)/.27
      m.position.set(from.x+(a.x-from.x)*p,from.y*(1-p)+Math.sin(p*Math.PI),from.z+(a.z-from.z)*p)
      if(p>=1){m.removeFromParent();delivery.splice(i,1)}
    }
    for(let i=drops.length-1;i>=0;i--){
      const c=drops[i],g=c.g
      let y=.49+.08*Math.sin(t*5+c.z)
      if(c.age<.38){
        c.age+=dt
        c.x=Math.max(-8,Math.min(8,c.x+c.vx*dt))
        c.z=Math.max(.1,Math.min(23,c.z+c.vz*dt))
        y+=Math.sin(Math.PI*c.age/.38)*1.15
      }else if(hero.hp>0&&(dev.bag||s.bag.length<10)&&dist(hero,c)<(s.items.magnet?3.6:2.45)){
        const d=dist(hero,c),k=Math.min(1,dt*13/(d||1))
        c.x+=(hero.x-c.x)*k;c.z+=(hero.z-c.z)*k
        y+=Math.max(0,1-d/2.45)*(1+Math.min(18,s.bag.length)*.18)
        if(d<.38){
          s.bag.push(c.value);stack()
          g.removeFromParent();drops.splice(i,1)
          ping(810+65*(combo++%8),.13)
          continue
        }
      }
      g.position.set(c.x,y,c.z);g.rotation.y=t*2+c.z
    }
  }
  return {scatter,update,save:()=>drops.map(c=>[c.x,c.z,c.value])}
}
