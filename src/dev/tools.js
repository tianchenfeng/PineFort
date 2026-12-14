import {testing,go,load,key,profile,chapters,heroes,embark} from '../campaign/catalog.js'
import {goods} from '../combat/builds.js'
import './tools.css'

export const dev=testing?{speed:1,stats:true,...load('pine-test-tools',{})}:{speed:1}
const store=()=>localStorage.setItem('pine-test-tools',JSON.stringify(dev))
export function switchMode(){
  if(testing)sessionStorage.removeItem('pine-testing')
  else sessionStorage.setItem('pine-testing','1')
  go('home')
}
export function installTools(game){
  if(!testing)return
  const root=document.createElement('div')
  root.id='tools'
  root.innerHTML=`<button id="devBall" aria-label="开发者工具">⚙<small>DEV</small></button>
    <output id="meter"></output>
    <dialog id="lab"><header>开发者 · 独立测试档<button aria-label="收起">×</button></header>
    <div class="labBody"></div></dialog>`
  document.body.append(root)
  const ball=root.querySelector('#devBall'),lab=root.querySelector('dialog'),body=lab.querySelector('.labBody')
  const meter=root.querySelector('output')
  const close=()=>lab.close()
  root.querySelector('header button').onclick=close
  lab.onclick=e=>{if(e.target===lab)close()}
  const back=window.gameBack
  window.gameBack=()=>lab.open?close():back?.()
  let frames=0,start=performance.now()
  function stats(now){
    frames++
    if(now-start>=500){
      meter.hidden=!dev.stats
      meter.textContent=`${Math.round(frames*1000/(now-start))} FPS`+(game?'  ·  '+game.status():'  ·  测试主城')
      frames=0;start=now
    }
    requestAnimationFrame(stats)
  }
  requestAnimationFrame(stats)
  function position(x=dev.x??.92,y=dev.y??.39){
    ball.style.left=Math.max(6,Math.min(innerWidth-ball.offsetWidth-6,x*innerWidth-ball.offsetWidth/2))+'px'
    ball.style.top=Math.max(10,Math.min(innerHeight-ball.offsetHeight-10,y*innerHeight-ball.offsetHeight/2))+'px'
  }
  position();window.addEventListener('resize',()=>position())
  let drag,ignoreClick=false
  ball.onpointerdown=e=>{
    if(drag)return
    ignoreClick=false
    ball.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  ball.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true
    if(drag.moved)position(dev.x=e.clientX/innerWidth,dev.y=e.clientY/innerHeight)
  }
  ball.onpointercancel=()=>drag=null
  ball.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    ignoreClick=!!drag.moved
    if(ignoreClick)store()
    drag=null
  }
  // Android WebView can dispatch a synthesized click after pointerup.
  // Keep the dialog out of its hit-test until that click reaches the ball.
  ball.onclick=e=>{
    if((e.detail&&ignoreClick)||lab.open)return
    game?.stop()
    lab.showModal()
  }
  function line(){
    const el=document.createElement('div');body.append(el);return el
  }
  function button(el,text,fn){
    const b=document.createElement('button')
    b.textContent=text;b.onclick=fn;el.append(b);return b
  }
  function select(el,values){
    const sel=document.createElement('select')
    for(const [k,v] of Object.entries(values))sel.add(new Option(v,k))
    el.append(sel);return sel
  }
  function toggle(el,k,text){
    const b=button(el,text,()=>{
      dev[k]=!dev[k];store();sync();game?.refresh()
    })
    const sync=()=>b.setAttribute('aria-pressed',!!dev[k])
    sync()
  }
  const options=line()
  for(const [k,name] of Object.entries({cash:'无限存金',hero:'英雄无敌',gate:'城门无敌',bag:'无限背负',stats:'性能统计',freeze:'冻结整备'}))toggle(options,k,name)
  const speeds=line()
  for(const speed of [.25,1,2,5]){
    const b=button(speeds,speed+'×',()=>{
      dev.speed=speed;store()
      for(const el of speeds.children)el.setAttribute('aria-pressed',el===b)
    })
    b.setAttribute('aria-pressed',speed===dev.speed)
  }
  if(game){
    const jump=line(),input=document.createElement('input')
    input.type='number';input.min=1;input.max=999;input.value=game.wave();input.inputMode='numeric'
    jump.append(input)
    button(jump,'跳到该波',()=>{if(input.reportValidity()&&input.value)game.jump(+input.value)})
    button(jump,'重开本波',game.restart)
    const spawn=line()
    const enemy=select(spawn,{4:'普通怪',5:'疾行怪',6:'重甲怪',7:'Boss'})
    for(const n of [1,10])button(spawn,'生成 '+n,()=>{game.spawn(+enemy.value,n);close()})
    const equipment=line()
    const item=select(equipment,Object.fromEntries(Object.entries(goods).map(([k,v])=>[k,v[0]])))
    button(equipment,'添加满级',()=>{game.equip(item.value);close()})
    button(equipment,'清空副装',()=>{game.equip(null);close()})
    const extra=line()
    button(extra,'建筑强化至 10 级',()=>{game.upgrade();close()})
    button(extra,'掉落 20 枚',()=>{game.coins();close()})
    button(extra,'测试主城',()=>{game.save();go('home')})
  }else{
    const row=line()
    const c=select(row,chapters.map(a=>a.name)),h=select(row,heroes.map(a=>a[0]))
    h.value=profile.hero
    button(row,'开始测试',()=>{profile.hero=+h.value;embark(+c.value)})
    button(line(),'清除测试战役',()=>{if(confirm('仅清除测试战役？')){localStorage.removeItem(key);location.reload()}})
  }
  button(line(),'退出测试 · 返回正式主城',()=>{game?.save();switchMode()})
  return lab
}
