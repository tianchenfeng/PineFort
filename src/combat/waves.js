import {actor,lane} from '../scene/world.js'
import {index} from '../campaign/catalog.js'
export function spawn(wave,remaining,plan,difficulty,override){
  const side=index===1?(remaining%2?1:-1):remaining%3-1,boss=remaining<=plan.bosses
  const kind=override??(boss?7:wave>=4&&remaining%(difficulty>=3?5:9)===0?6:wave>=3&&remaining%4===0?5:4)
  const offset=(Math.random()-.5)*2.1
  const a=actor(kind,lane(23,side)+offset,23,[.7,.65,.98,1.45][kind-4])
  a.hp=(17+wave*2.1+Math.max(0,wave-20)*3)*[1,.78,2.4,12+wave*.7][kind-4]*(.85+difficulty*.15+index*.035)
  if(index===4)a.hp*=1.28
  a.speed=[1.94,2.72,1.52,1.22][kind-4]+Math.min(.85,.04*wave)+Math.max(0,difficulty-3)*.17
  if(index===2&&kind===5)a.speed*=1.4
  return Object.assign(a,{side,offset,max:a.hp})
}
export function nearest(a,list,range){
  let target
  for(const b of list){
    if(b.hp<=0)continue
    const d=dist(a,b)
    if(d<range){target=b;range=d}
  }
  return target
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function walk(a,b,step){
  const k=Math.min(1,step/(dist(a,b)||1))
  a.x+=(b.x-a.x)*k
  a.z+=(b.z-a.z)*k
}
