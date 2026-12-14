import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {turn} from './src/animation/motion.js'
let heading=0
for(let i=0;i<20;i++){
  const next=turn(heading,Math.PI,1/60)
  assert.ok(Math.abs(next-heading)<=.251)
  heading=next
}
assert.ok(Math.abs(heading-Math.PI)<.05)
assert.ok(turn(3.13,-3.13,.016)>3.13)
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:385,height:770},isMobile:true,hasTouch:true})
 await page.addInitScript(()=>{
   const seed={wave:1,cash:0,team:[],wall:0,tower:0,gate:240,sound:false,time:60,equip:[0,0,0],loot:Array.from({length:12},()=>[0,2.7,4])}
   localStorage.setItem('pine-fort-v1',JSON.stringify(seed))
   let now,frame
   window.requestAnimationFrame=fn=>{if(fn.name==='frame')frame=fn;else return setTimeout(()=>fn(performance.now()),16)}
   window.advance=(ms)=>{now??=performance.now();while(ms>0){const delta=Math.min(100,ms);frame(now+=delta);ms-=delta}
     window.dispatchEvent(new Event('pagehide'))
     return JSON.parse(localStorage.getItem('pine-fort-v1'))
   }
 })
 await page.goto('http://127.0.0.1:5173/#run')
 await page.waitForSelector('#smith')
 const go=ms=>page.evaluate(d=>advance(d),ms)
 let s=await go(800)
 assert.deepEqual([s.bag.length,s.loot.length,s.cash],[10,2,0])
 await page.screenshot({path:'stack.png'})
 await page.keyboard.down('a');await go(610);await page.keyboard.up('a')
 await page.keyboard.down('w');await go(220);await page.keyboard.up('w')
 s=await go(1600)
 assert.deepEqual([s.bag.length,s.loot.length,s.cash,s.tower],[0,2,40,0])
 await page.tap('#fort')
 await page.tap('.row:first-child .buy')
 assert.equal(await page.locator('#money').innerText(),'0')
 assert.equal((await go(100)).wall,1)
 console.log('OK: turn, carry cap, overflow retained, deposit without purchase, manual upgrade')
}finally{await browser.close()}
