import './style.css'
import {actor,spark,screen,render,resize,lane,follow,openGate} from './src/scene/world.js'
import {pose} from './src/animation/motion.js'
import {spawn,nearest,dist,walk} from './src/combat/waves.js'
import {goods,market,roll,arsenal,pulse} from './src/combat/builds.js'
import {saved,key,chapter,wide,index,go,record,persist,wavePlan,heroes,levels} from './src/campaign/catalog.js'
import {secret} from './src/campaign/secret.js'
import {dev,installTools} from './src/dev/tools.js'
import {projects} from './src/camp/projects.js'
import {gold} from './src/economy/gold.js'

const $=s=>document.querySelector(s), labels=$('#labels')
$('main').insertAdjacentHTML('beforeend','<button id="command" hidden></button><div id="boss" hidden></div>')
const paths={
  flag:'<path fill="#ffc453" d="M7 3h3v26H7z"/><path fill="#fc6340" d="M10 5h18l-5 7 5 7H10z"/>',
  coin:'<circle fill="#ffab0b" cx="16" cy="16" r="14"/><circle fill="#e58b08" stroke="#ffea68" stroke-width="3" cx="16" cy="16" r="11"/><path fill="#ffec74" stroke="none" d="m16 8 6 8-6 8-6-8z"/>',
  smith:'<path fill="#ffa545" d="m5 25 15-17 5 5L10 30z"/><path fill="#fef3ce" d="m10 7 5-5 15 14-5 6z"/>',
  camp:'<path fill="#6bbffc" d="M3 5 16 2l13 3v11q-2 9-13 14Q5 25 3 16z"/><path fill="#fff2bc" d="m16 7 7 8-7 8-7-8z"/>',
  fort:'<path fill="#ffda8b" d="M3 4h6v5h4V4h6v5h4V4h6v10l-3 3v11h-7v-8h-6v8H6V17l-3-3z"/>'
}
function icon(name){return `<svg viewBox="0 0 32 32" stroke="#753f21" stroke-width="1.4" stroke-linejoin="round">${paths[name]}</svg>`}
document.querySelectorAll('i').forEach(el=>el.innerHTML=icon(el.dataset.icon))
function place(el,x,y,z){
  const [l,t]=screen(x,y,z);el.style.left=l+'%';el.style.top=t+'%'
}
const buildings=[['铁匠铺','smith',-4.65,-7.65,4.55],['兵营','camp',4.65,-7.65,4.55],['城防','fort',0,-1,3.44]]
for(const [name,id] of buildings)labels.insertAdjacentHTML('beforeend',`<button class="label" id="${id}">${icon(id)}${name}</button>`)
labels.insertAdjacentHTML('beforeend','<div class="bar" id="gate"><div></div></div><div class="bar" id="hp"><div></div></div>')
function layout(){
  resize()
  positionHUD()
}
function positionHUD(){
  for(const [i,[,id,x,z,y]] of buildings.entries()){
    const tag=$('#'+id)
    if(wide){tag.style.left=`${28+i*22}%`;tag.style.top='19%';continue}
    place(tag,x,y,z)
    if(screen(x,y,z)[1]<14)tag.style.top='14%'
  }
  place($('#gate'),0,1.94,-1)
}
window.addEventListener('resize',layout);layout()
let audio,toastID
document.addEventListener('pointerdown',()=>{
  if(!audio&&window.AudioContext)audio=new AudioContext()
  if(audio?.state==='suspended')audio.resume()
})
function ping(hz,d=.09){
  if(!audio||!s.sound)return
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
  o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*1.35,t+d)
  g.gain.setValueAtTime(.042,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(g).connect(audio.destination);o.start();o.stop(t+d)
}
function toast(text){
  clearTimeout(toastID);$('#toast').textContent=text
  toastID=setTimeout(()=>$('#toast').textContent='',1900)
}
function float(a,text,color){
  const el=document.createElement('div');el.className='float';el.textContent=text;el.style.color=color
  place(el,a.x,2,a.z);labels.append(el);setTimeout(()=>el.remove(),720)
}
const s={wave:1,cash:100,equip:[0,0,0],team:[],wall:0,tower:0,gate:240,sound:true,loot:[],time:60,
  role:0,difficulty:1,bag:[],items:{},offers:[],order:0,feeds:0,forge:0,drill:0,refresh:0,...saved}
if(s.work){
  s.forge=Math.floor(s.work.smith/8);s.drill=Math.floor(s.work.camp/8)
  s.tower+=Math.ceil(Math.floor(s.work.fort/8)/3)
  delete s.work
}
if(!s.offers.length)roll(s,true)
const role=s.role
const orders=['跟随','出击','驻守']
$('#command').onclick=()=>{s.order=(s.order+1)%3;hud();save()}
const hero=actor(0,s.x??0,s.z??2.7,1.03),towers=[-1,1].map(i=>actor(2,i*5.65,-1,.78,2.88))
const friends=[],enemies=[],fx=[]
const sites=projects(s,toast,towers),loot=gold(s,hero,sites,ping,dev)
const useGear=arsenal(s,hero,enemies,fx,hit),visit=secret(s,hero,toast,save)
const maxGate=()=>(role===8?190:240)+s.wall*120
const maxHP=()=>Math.round(((role===1?88:role===2?190:role===7?85:role===10?55:110)+s.equip[1]*45+(s.items.heart?60:0))*(s.items.curse?.7:1))
hero.hp=maxHP()
let phase='prep',panel='',left=s.time,t=0,remaining=0,spawnIn=0,dead=0,plan,vx=0,vz=0
function save(){
  if(phase!=='prep')return
  Object.assign(s,{time:left,x:hero.x,z:hero.z,loot:loot.save()})
  try{localStorage.setItem(key,JSON.stringify(s));persist()}catch{}
}
const slots=[heroes[role][1],'骑士铠甲','疾风靴'],bonus=['攻击 +9','生命 +45','移速 +12%'],roles=['盾卫','游侠','霜法师']
function formation(i){
  const spread=1.25+Math.floor(i/2)*.75
  const side=i%2?-1:1
  const edge=Math.abs(hero.x+side*spread)>8.25
  return {
    x:hero.x+(edge?-side:side)*spread,
    z:hero.z+(hero.z<4.2?1:-1)*((edge?2.3:.85)+Math.floor(i/2)*.86)
  }
}
function recruit(kind){
  const {x,z}=formation(friends.length)
  const a=actor(kind,x,z,.77)
  a.hp=kind===1?250:100;friends.push(a)
}
s.team.forEach(recruit)
function hud(){
  function text(selector,value){
    const el=$(selector)
    if(el&&el.textContent!==value)el.textContent=value
  }
  text('#wave',s.endless?`∞ ${s.wave}`:`第 ${s.wave} 波`)
  $('#command').hidden=!friends.length
  text('#command','军团 · '+orders[s.order])
  const boss=enemies.find(a=>a.kind===7&&a.hp>0)
  $('#boss').hidden=!boss
  if(boss){
    text('#boss',chapter.boss+' · '+Math.ceil(boss.hp)+' / '+Math.ceil(boss.max))
    $('#boss').style.setProperty('--life',100*boss.hp/boss.max+'%')
  }
  text('#money',dev.cash?'∞':String(s.cash))
  $('#next').hidden=phase!=='prep'
  for(const el of document.querySelectorAll('.label'))el.hidden=phase!=='prep'
  text('#clock',phase==='prep'?`整备  ${Math.floor(Math.ceil(left)/60)}:${String(Math.ceil(left)%60).padStart(2,'0')}`:`剩余敌人  ${remaining+enemies.length}`)
  text('#shopTime',' · '+Math.ceil(left)+' 秒')
  $('#gate div').style.width=100*s.gate/maxGate()+'%'
  $('#hp div').style.width=100*hero.hp/maxHP()+'%'
  $('#hp').hidden=!!dead
  place($('#hp'),hero.x,2.65,hero.z+(s.bag.length?3:0))
}
const stick=$('#stick'),move={x:0,z:0}
let finger
function drag(e){
  if(e.pointerId!==finger)return
  const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2
  const radius=r.width*.32,d=Math.hypot(dx,dz),deadZone=radius*.18
  const strength=Math.min(1,Math.max(0,(d-deadZone)/(radius-deadZone)))
  move.x=strength*dx/(d||1);move.z=strength*dz/(d||1)
  $('#thumb').style.transform=`translate(${move.x*radius}px,${move.z*radius}px)`
}
function stop(){
  move.x=move.z=0;finger=undefined;$('#thumb').style.transform=''
}
stick.onpointerdown=e=>{
  if(finger!==undefined)return
  finger=e.pointerId;stick.setPointerCapture(finger);drag(e)
}
stick.onpointermove=drag
stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId===finger)stop()}
const keys={}
window.onkeydown=e=>{keys[e.key.toLowerCase()]=1}
window.onkeyup=e=>{delete keys[e.key.toLowerCase()]}
window.onblur=()=>{stop();for(const k in keys)delete keys[k];save()}
function close(){panel='';$('#mask').hidden=true}
$('#close').onclick=close
$('#mask').onclick=e=>{if(e.target===$('#mask')&&phase!=='end'&&panel!=='win')close()}
function shop(id){
  stop();panel=id;$('#mask').hidden=false;$('#close').hidden=['end','win'].includes(id)
  const items=$('#items');items.replaceChildren()
  $('h2').textContent=buildings.find(b=>b[1]===id)?.[0]??({pause:'战斗暂停',win:'战役胜利',market:'秘宝商店',end:'城门失守'})[id]
  function row(name,desc){
    const r=document.createElement('div');r.className='row'
    r.innerHTML=`<div>${name}<small>${desc}</small></div>`;items.append(r)
    return (text,price,action,sell=false)=>{
      if(price>0)price=Math.ceil(price*(role===4?.8:1))
      if(price<0)price=Math.ceil(price)
      const btn=document.createElement('button');btn.className=sell?'sell':'buy'
      btn.textContent=text+(price?' '+Math.abs(price):'')
      btn.onclick=()=>{
        if(!dev.cash&&price>s.cash)return toast('还差 '+(price-s.cash)+' 金币')
        const prev=items.scrollTop,oldHP=maxHP()
        if(!dev.cash||price<0)s.cash-=price
        action();ping(630)
        if(phase==='prep'&&maxHP()!==oldHP)hero.hp=maxHP()
        save();hud()
        if(panel===id){shop(id);items.scrollTop=prev}
      }
      r.append(btn)
    }
  }
  if(['pause','end','win'].includes(id)){
    $('#info').textContent=`${chapter.name} · ${levels[s.difficulty]} · 已守住 ${s.wave-1} 波`
    if(id==='win'){
      row('无尽模式已解锁','保留装备、建筑和队伍')('继续挑战',0,()=>{s.endless=true;s.won=false;close()})
      row('凯旋','完成本次远征')('返回主城',0,()=>{phase='end';localStorage.removeItem(key);go('home')})
      return
    }
    if(id==='pause'){
      row('音效','左下摇杆移动，自动攻击') (s.sound?'开启中':'已关闭',0,()=>s.sound=!s.sound)
      row('继续游戏','进圈存金，整备时点击建筑消费')('返回',0,close)
      row('松风王城','保留最近整备存档')('回城',0,()=>{save();go('home')})
    }
    row('重新开始','重置本机进度')('新开局',0,()=>{
      if(id==='end'||confirm('结束当前战役并回城？')){phase='end';localStorage.removeItem(key);go('home')}
    },true)
    return
  }
  const maxTeam=s.items.army?7:6
  $('#info').textContent=`存金 ${dev.cash?'∞':s.cash}  ·  `+(id==='camp'?`随行 ${friends.length}/${maxTeam}  ·  每波恢复`:id==='fort'?`城门耐久 ${s.gate}/${maxGate()}`:'购买即装备，出售返还半价')
  $('#info').insertAdjacentHTML('beforeend',`<span id="shopTime"> · ${Math.ceil(left)} 秒</span>`)
  if(id==='market')market(s,row,toast)
  if(id==='smith')slots.forEach((name,i)=>{
    const n=s.equip[i],cost=[30,24,20][i]
    const add=row(name+(n?` Lv.${n}`:''),'每级'+bonus[i])
    if(n)add('出售',-cost*n*(n+1)/4,()=>{s.equip[i]=0;hero.hp=maxHP()},true)
    if(n<10)add(n?'强化':'购买',cost*(n+1),()=>{s.equip[i]++;hero.hp=maxHP()})
  })
  if(id==='smith'){
    row('秘宝商店','随机装备、合成与进化')('逛逛',0,()=>shop('market'))
    row('熔炉 Lv.'+(s.forge+1),'主攻 +5')('升级',35+s.forge*15,()=>s.forge++)
  }
  if(id==='camp')roles.forEach((name,i)=>{
    const add=row(name+' ×'+s.team.filter(n=>n===i+1).length,['群体嘲讽 3 秒 · 高生命','远程速射 · 单体','群体减速 · 易伤 25%'][i])
    if(friends.length<maxTeam)add('招募',[35,45,65][i],()=>{s.team.push(i+1);recruit(i+1)})
    if(s.team.includes(i+1))add('遣散',0,()=>{const j=s.team.indexOf(i+1);s.team.splice(j,1);friends.splice(j,1)[0].g.removeFromParent()},true)
  })
  if(id==='camp')row('练兵场 Lv.'+(s.drill+1),'全体随从攻击 +4')('升级',40+s.drill*15,()=>s.drill++)
  if(id==='fort'){
    row('加固城门 Lv.'+(s.wall+1),'耐久上限 +120')('升级',40+s.wall*20,()=>{s.wall++;s.gate+=120})
    row('双塔 Lv.'+(s.tower+1),'每座塔攻击 +6')('升级',45+s.tower*25,()=>s.tower++)
    if(s.gate<maxGate())row('修补城门','恢复最多 100 耐久')('修复',15,()=>s.gate=Math.min(maxGate(),s.gate+100))
  }
}
for(const [,id] of buildings)$('#'+id).onclick=()=>shop(id)
$('canvas').onclick=e=>{
  if(phase!=='prep'||panel)return
  const r=e.target.getBoundingClientRect()
  for(const [,id,x,z] of buildings){
    const [u,v]=screen(x,1.45,z)
    if(Math.hypot(e.clientX-r.left-r.width*u/100,e.clientY-r.top-r.height*v/100)<r.width*.135)return shop(id)
  }
}
$('#pause').onclick=()=>shop('pause')
window.gameBack=()=>{if(phase!=='end'&&panel!=='win')panel?close():shop('pause')}
function start(){
  if(phase!=='prep')return
  close();save();phase='fight';plan=wavePlan(s.wave,s.difficulty);remaining=plan.total;spawnIn=0;hud();ping(230,.36)
  toast(plan.bosses?chapter.boss+'来袭！':'第 '+s.wave+' 波 · 守住城门！')
}
$('#next').onclick=start
$('#next').onpointerup=e=>{
  if(e.pointerType==='touch'&&$('#next').contains(document.elementFromPoint(e.clientX,e.clientY)))start()
}
function finish(){
  record(s)
  s.won=s.wave===20&&!s.endless
  phase='prep';left=60;s.wave++;hero.hp=maxHP();dead=0;hero.g.visible=true
  roll(s,true)
  for(const a of friends){a.hp=a.kind===1?250:100;a.g.visible=true}
  save();ping(760,.4)
  if(s.won)shop('win')
  else toast('防守成功！进圈存金，点击建筑消费')
}
function hit(a,dmg){
  if(a.hp<=0||a===hero&&dev.hero)return
  dmg=Math.round(dmg*(a.chill>t?1.25:1))
  float(a,'−'+dmg,a.kind>=4?'#ffed90':'#ff8469')
  a.hp=Math.max(0,a.hp-dmg);a.hit=.14
  if(!a.hp&&a.kind<4){
    a.g.visible=false
    if(a===hero){dead=4;toast('英雄倒下，4 秒后在城门复活')}
  }
}
function shoot(a,b,dmg,delay){
  if(!b||a.cd>0)return
  a.cd=delay*(s.items.clock?.85:1);a.strike=.34
  const g=spark(a.x,a.y+1.28*a.k,a.z,a.kind===2?1:0,.14)
  fx.push({g,x:a.x,z:a.z,y:g.position.y,b,dur:dist(a,b)*.027+.13,age:0,
    dmg:a===hero?dmg+s.forge*5:a.y?dmg*(role===5?1.5:1):(dmg+s.drill*4)*(role===6?1.3:1),
    splash:a.kind===3||a.y&&s.items.coil||a===hero&&role===1,
    slow:a.kind===3||a===hero&&(role===1||s.items.frost),drain:a===hero&&role===7})
  if(a===hero)ping(330)
}
function tick(dt){
  t+=dt
  if(phase==='fight'&&remaining&&enemies.length<plan.cap&&(spawnIn-=dt)<=0){
    enemies.push(spawn(s.wave,remaining--,plan,s.difficulty))
    spawnIn=plan.interval
  }
  if(dead&&(dead-=dt)<=0){dead=0;hero.x=0;hero.z=.6;hero.g.visible=true;hero.hp=maxHP()}
  for(const a of [hero,...friends,...towers,...enemies]){a.cd-=dt;a.hit-=dt}
  const horizontal=move.x+Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft))
  const vertical=move.z+Number(!!(keys.s||keys.arrowdown))-Number(!!(keys.w||keys.arrowup))
  const inertia=index===2?1-Math.exp(-dt*6):1
  vx+=((wide?-vertical:horizontal)-vx)*inertia
  vz+=((wide?horizontal:vertical)-vz)*inertia
  const dx=vx,dz=vz
  if(!dead){
    hero.max=maxHP()
    if(s.items.root)hero.hp=Math.min(hero.max,hero.hp+dt*2)
    const v=dt*5.6*(1+s.equip[2]*.12)*(role===10?1.55:role===2?.88:1)*(s.bag.length===10&&s.items.spring?1.38:1)/Math.max(1,Math.hypot(dx,dz))
    const x=Math.min(8.25,Math.max(-8.25,hero.x+dx*v))
    const z=Math.min(23,Math.max(-4.85,hero.z+dz*v))
    if(Math.abs(hero.z+1)>.85||Math.abs(x)<1.2)hero.x=x
    if(Math.abs(z+1)>.85||Math.abs(hero.x)<1.2)hero.z=z
    const b=nearest(hero,enemies,(role===5?4.3:5.4)+(s.items.seal?1.5:0))
    pose(hero,t,dx||dz,b||(dx||dz?{x:hero.x+dx,z:hero.z+dz}:null),dt)
    let dmg=18+9*s.equip[0]+(s.items.ember?7:0)-(role===4?4:0)
    if(role===11)dmg*=1+s.bag.length*.09
    if(role===8&&Math.random()<.3)dmg*=2
    if(role===9)dmg*=.55+Math.random()*1.3
    if(role===3&&!dx&&!dz)dmg*=.85
    shoot(hero,b,dmg,.44/(role===3&&(dx||dz)?1.55:1)/(s.items.curse?1.7:1))
    useGear(dt,t)
  }
  friends.forEach((a,i)=>{
    if(!a.hp)return
    const melee=a.kind===1,b=nearest(a,enemies,s.order===1?40:melee?4:5.6)
    const guard={x:(i%2?1:-1)*(1+i*.37),z:1.45+i*.24}
    const pursue=b&&s.order!==2&&(melee||s.order===1)
    const dest=pursue?b:s.order===2?guard:formation(i)
    const moving=dist(a,dest)>(pursue?(melee?1:4.8):.22)
    if(moving)walk(a,dest,dt*5.9)
    pose(a,t,moving,b||(moving?dest:null),dt)
    if(melee&&a.z>=0&&(a.taunt??0)<=t&&nearest(a,enemies,4.6)){
      a.taunt=t+6
      pulse(a,4.6,0xffac34,fx)
      for(const e of enemies)if(dist(a,e)<4.6){e.forced=a;e.until=t+3}
    }
    if(b&&dist(a,b)<(melee?1.75:5.8))shoot(a,b,[0,17,12,21][a.kind],[0,.63,.56,1.24][a.kind])
  })
  for(const a of towers){
    const b=nearest(a,enemies,7.85);pose(a,t,false,b,dt);shoot(a,b,12+s.tower*6,.74)
  }
  const defenders=[hero,...friends].filter(f=>f.z>=-.25)
  for(let i=enemies.length-1;i>=0;i--){
    const a=enemies[i]
    if(a.burn>t&&(a.burnTick??0)<=t){hit(a,7);a.burnTick=t+.5}
    if(!a.hp){
      a.g.removeFromParent();enemies.splice(i,1);loot.scatter(a)
      if((index===3||index===9)&&!a.child&&a.kind===6){
        for(const side of [-1,1]){
          const child=spawn(s.wave,3,{bosses:0},s.difficulty)
          Object.assign(child,{child:true,x:a.x+side*.42,z:a.z,hp:a.max*.2,side})
          child.g.scale.multiplyScalar(.7);enemies.push(child)
        }
      }
      if(index===5){pulse(a,1.8,0xff4411,fx);if(dist(a,hero)<1.8)hit(hero,4)}
      for(let j=0;j<6;j++){
        const g=spark(a.x,.8,a.z,j%2+1,.135)
        fx.push({g,x:a.x,y:.8,z:a.z,b:{x:a.x+Math.cos(j)*1.15,z:a.z+Math.sin(j)*1.15},dur:.25,age:0})
      }
      continue
    }
    const b=a.until>t&&a.forced.hp>0&&a.forced.z>=0?a.forced:nearest(a,defenders,2.55)
    const dest=b||{x:lane(a.z-.6,a.side)+a.offset,z:Math.max(-.49,a.z-.6)}
    const moving=b?dist(a,b)>1.04:a.z>.04
    const rush=(index===1||index===6)&&Math.sin(t*.91)>.45
    if(index===7&&!a.warp&&a.z<13){a.z=Math.max(0,a.z-3);a.warp=true;pulse(a,1,0xcc88ff,fx)}
    if(a.frozen>t){pose(a,t,false,dest,dt);continue}
    if(moving)walk(a,dest,dt*a.speed*(a.chill>t?.5:1)*(rush?1.4:1))
    else if(a.cd<=0){
      const dmg=(6+s.wave)*[1,1,2,4][a.kind-4];a.cd=1.06;a.strike=.34
      if(b){hit(b,dmg);if(b===hero&&role===2)hit(a,dmg*2)}
      else if(!dev.gate){s.gate=Math.max(0,s.gate-dmg);float({x:0,z:-1},'-'+dmg,'#ff7851')}
    }
    pose(a,t,moving,dest,dt)
    if(!s.gate){phase='end';shop('end');return}
  }
  openGate(Math.abs(hero.x)<1.65&&Math.abs(hero.z+1)<2,dt)
  follow(hero.z,dt,hero.x)
  const cash=s.cash
  loot.update(dt,t)
  if(s.cash!==cash&&panel)shop(panel)
  for(let i=fx.length-1;i>=0;i--){
    const f=fx[i],p=(f.age+=dt)/f.dur
    if(p>=1){
      if(f.dmg){
        if(f.drain&&hero.hp&&f.b.hp)hero.hp=Math.min(maxHP(),hero.hp+4)
        if(f.splash)pulse(f.b,2.1,f.slow?0x81ecff:0xffde72,fx)
        for(const e of enemies)if(e===f.b||f.splash&&dist(f.b,e)<2.1){
          if(f.slow)e.chill=t+2.4
          hit(e,e===f.b?f.dmg:f.dmg*.7)
        }
      }
      f.g.removeFromParent();fx.splice(i,1)
    }
    else if(f.ring)f.g.scale.setScalar(f.ring*p)
    else f.g.position.set(f.x+(f.b.x-f.x)*p,f.y*(1-p)+p+.5*Math.sin(p*Math.PI),f.z+(f.b.z-f.z)*p)
  }
  if(phase==='fight'&&!remaining&&!enemies.length)finish()
}
const lab=installTools({
  stop,save,wave:()=>s.wave,
  status:()=>`敌 ${enemies.length} · 友 ${friends.length} · 背 ${s.bag.length} · ${dev.speed}×`,
  refresh(){
    if(dev.hero){hero.hp=maxHP();hero.g.visible=true;dead=0}
    if(dev.gate)s.gate=maxGate()
    if(panel)shop(panel)
    hud()
  },
  jump(wave){
    Object.assign(s,{wave,endless:wave>20,won:false,time:60,gate:maxGate(),x:0,z:2.7,loot:[],bag:[]})
    phase='prep';save();phase='end';location.reload()
  },
  restart(){phase='end';location.reload()},
  spawn(kind,n){
    if(phase==='end'||panel==='win')return toast('请先重开本波')
    close()
    if(phase==='prep'){
      save();phase='fight';remaining=0;plan=wavePlan(s.wave,s.difficulty)
    }
    for(let i=0;i<n&&enemies.length<100;i++){
      const a=spawn(s.wave,i+1,plan,s.difficulty,kind)
      a.z=Math.max(4,Math.min(23,hero.z+4+Math.random()*2))
      a.x=Math.max(-8,Math.min(8,hero.x+(Math.random()-.5)*4))
      enemies.push(a)
    }
  },
  equip(id){
    if(id)s.items[id]=goods[id][2]?5:1
    else s.items={}
    if(!dead)hero.hp=maxHP()
    if(panel)shop(panel)
    save()
  },
  upgrade(){
    for(const k of ['wall','tower','forge','drill'])s[k]=Math.max(s[k],9)
    s.gate=maxGate()
    if(panel)shop(panel)
    save()
  },
  coins(){for(let j=0;j<20;j++)loot.scatter(hero)}
})
let last=performance.now(),checkpoint=last
function frame(now){
  let dt=(now-last)/1000*dev.speed;last=now
  if(!lab?.open&&panel!=='pause'&&panel!=='win'&&phase!=='end'&&!document.hidden){
    if(phase==='prep'&&!dev.freeze&&(left-=dt)<=0)start()
    dt=Math.min(dt,.18*dev.speed)
    sites.layout(dt)
    while(dt>0&&phase!=='end'&&panel!=='win'){const step=Math.min(.033,dt);tick(step);dt-=step}
    visit(t)
    if(now-checkpoint>2000){save();checkpoint=now}
    positionHUD();hud();render()
  }
  requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{last=performance.now();stop();save()})
window.onpagehide=save
hud();render();if(s.won)shop('win')
requestAnimationFrame(frame)
