import { MeshBasicMaterial } from 'three'

const flash=new MeshBasicMaterial({color:0xfff4df})
export function turn(current,goal,dt){
  const delta=Math.atan2(Math.sin(goal-current),Math.cos(goal-current))
  const step=delta*(1-Math.exp(-16*dt))
  return current+Math.max(-15*dt,Math.min(15*dt,step))
}
export function pose(a,t,moving,target,dt){
  const {g,body,x,z,y}=a
  const [torso,arm,l,r]=body.children
  g.position.set(x,y,z)
  if(target)a.facing=Math.atan2(target.x-x,target.z-z)
  body.rotation.y=turn(body.rotation.y,a.facing??body.rotation.y,dt)
  a.pace+=((moving?1:0)-a.pace)*(1-Math.exp(-14*dt))
  a.stride+=dt*(a.kind>=4?10:14)
  a.strike=Math.max(0,a.strike-dt)
  const step=Math.sin(a.stride)*a.pace
  const p=1-a.strike/.34
  const swing=Math.sin(Math.PI*p),recoil=Math.sin(Math.PI*2*p)*swing
  body.position.y=step*step*.13+Math.sin(t*3+x)*.026+swing*.065
  body.rotation.z=.085*step+.19*recoil+.22*Math.max(0,a.hit/.14)
  body.rotation.x=.1*a.pace-.25*recoil
  l.rotation.x=step*.85;r.rotation.x=-l.rotation.x
  arm.rotation.z=.14*step+.75*swing
  arm.rotation.x=.26*step-.66*recoil
  arm.position.z=.42*swing
  a.normal??=torso.material
  torso.material=a.hit>.058?flash:a.normal
}
