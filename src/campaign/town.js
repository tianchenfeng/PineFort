import * as T from 'three'
import {actor,scene,screen,render,resize,openGate} from '../scene/world.js'
import {pose} from '../animation/motion.js'
import {profile,chapters,levels,heroes,unlocked,persist,saved,embark,go,testing} from './catalog.js'
import {installTools,switchMode} from '../dev/tools.js'

const $=s=>document.querySelector(s)
document.body.classList.add('town')
$('#top').hidden=true
const title=document.createElement('div')
title.className='townTitle'
title.innerHTML=`松风王城 · Lv.${1+profile.cleared.length}<small>${heroes[profile.hero][0]}　◆　已征服 ${profile.cleared.length} / 10</small>`
$('main').append(title)
let taps=0,lastTap=0
title.onclick=()=>{
  const now=performance.now()
  taps=now-lastTap<800?taps+1:1
  lastTap=now
  if(taps===7)switchMode()
}
if(testing)title.querySelector('small').textContent='测试档 · 全章开放'
$('#next').textContent=saved?'继续战役':'选择章节'
$('#clock').textContent=saved?`${chapters[saved.chapter??0].name} · 第 ${saved.wave??1} 波`:'前往远征门'
$('#next').onclick=()=>saved?go('run'):menu(2)
const facilities=[['英雄酒馆',-4.65,-9],['远征史册',4.65,-9],['远征门',0,9],['无尽竞技场',-5.6,6],['秘宝馆',5.6,6],['试炼场',0,-3]]
const hero=actor(0,0,2.6,1.1)
function mesh(geo,color,x,y,z){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,flatShading:true}))
  scene.add(m);m.position.set(x,y,z);return m
}
const portal=mesh(new T.TorusGeometry(1.85,.32,6,20),0xffbc3b,0,2,9)
const mist=mesh(new T.CircleGeometry(1.72,20),0x3ccdc2,0,2,9)
for(const side of [-1,1]){
  const x=side*5.6
  mesh(new T.CylinderGeometry(1.7,1.95,2.5,8),0xe1be84,x,1.25,6)
  mesh(new T.ConeGeometry(2.2,2,8),side<0?0xbe4549:0x7459ae,x,3.35,6)
  for(let i=0;i<profile.cleared.length;i++)mesh(new T.OctahedronGeometry(.42),0xffc823,side*7.65,1,11-i*1.7)
}
for(const [id,[name]] of facilities.entries()){
  const button=document.createElement('button')
  button.className='label';button.textContent=name;button.onclick=()=>menu(id)
  $('#labels').append(button)
}
function layout(){
  resize()
  facilities.forEach(([,x,z],i)=>{
    const [u,v]=screen(x,i===5?1.4:4,z)
    const tag=$('#labels').children[i]
    tag.style.left=u+'%';tag.style.top=v+'%'
  })
}
layout();window.onresize=layout
function close(){$('#mask').hidden=true}
window.gameBack=close
if(testing)installTools()
$('#close').onclick=close
$('#mask').onclick=e=>{if(e.target===$('#mask'))close()}
function menu(id){
  stop()
  $('#mask').hidden=false
  $('h2').textContent=facilities[id][0]
  $('#info').textContent=[`当前：${heroes[profile.hero][0]}`,`累计交付 ${profile.delivered} 枚金币`,`${heroes[profile.hero][0]} · ${levels[profile.difficulty]} · 20 波`,'通关对应章节后开放 · 从首波持续挑战','靠近地图上的小动物寻找秘密','选择战役难度 · 新局生效'][id]
  $('#items').replaceChildren()
  function row(name,desc,action,onTap){
    const el=document.createElement('div');el.className='row'
    el.innerHTML=`<div>${name}<small>${desc}</small></div><button class="buy">${action}</button>`
    el.lastChild.disabled=!onTap;el.lastChild.onclick=onTap
    $('#items').append(el)
  }
  if(id===0)heroes.forEach(([name,weapon,trait],i)=>row(`${name} · ${weapon}`,trait,i===profile.hero?'出战中':'选择',()=>{profile.hero=i;persist();location.reload()}))
  if(id===5)levels.forEach((name,i)=>row(name,['怪潮减量，敌人更脆','标准怪潮','更高密度','精英增多','高压突袭','密集强敌'][i],i===profile.difficulty?'当前':'选择',()=>{profile.difficulty=i;persist();menu(5)}))
  if(id===2)row('试炼难度',levels[profile.difficulty],'更改',()=>menu(5))
  if(id>0&&id<5)chapters.forEach((c,i)=>{
    const won=profile.cleared.includes(i)
    if(id===1)return row(c.name,`最高 ${profile.records[i]||0} 波 · ${c.boss}`,won?'已通关':'未通关')
    if(id===4)return row(c.name,profile.secrets.includes(i)?`已发现：${c.relic}秘宝`:'尚未发现','◆')
    const ok=id===3?won||testing:unlocked(i)
    const why=id===3?'先完成该章':i===8?'累计交付 500 枚金币':i===9?'三个不同英雄通关':'通关上一章'
    row(`${i+1} · ${c.name} ${c.wide?'横屏':'竖屏'}`,ok?`${c.desc} · ${c.relic}`:why,ok?'出发':'锁定',ok?()=>embark(i,id===3):null)
  })
}
const stick=$('#stick')
let dx=0,dz=0,finger,near=-1
function stop(){dx=dz=0;finger=null;$('#thumb').style.transform=''}
stick.onpointerdown=e=>{finger=e.pointerId;stick.setPointerCapture(finger);stick.onpointermove(e)}
stick.onpointermove=e=>{
  if(e.pointerId!==finger)return
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
  const len=Math.max(.32*r.width,Math.hypot(x,z))
  dx=x/len;dz=z/len;$('#thumb').style.transform=`translate(${dx*r.width*.32}px,${dz*r.width*.32}px)`
}
stick.onlostpointercapture=window.onblur=stop
let last=performance.now()
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now
  hero.x=Math.min(8,Math.max(-8,hero.x+dx*dt*6))
  hero.z=Math.min(12,Math.max(-10,hero.z+dz*dt*6))
  pose(hero,now/1000,dx||dz,dx||dz?{x:hero.x+dx,z:hero.z+dz}:null,dt)
  openGate(true,dt)
  const i=facilities.findIndex(([,x,z])=>Math.hypot(x-hero.x,z-hero.z)<1.8)
  if(i!==near&&i>=0&&$('#mask').hidden)menu(i)
  near=i
  portal.rotation.z=now*.0004;mist.scale.setScalar(.94+.055*Math.sin(now*.003))
  render();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
