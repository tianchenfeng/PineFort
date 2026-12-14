import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>console.log(e))
p.setDefaultTimeout(5000)
await p.addInitScript(()=>{
  localStorage.setItem('pine-fort-v1',JSON.stringify({cash:100}))
  let frame,now
  window.requestAnimationFrame=fn=>{if(fn.name!=='frame')return setTimeout(()=>fn(performance.now()),16);frame=fn}
  window.step=(n=1,ms=150)=>{now??=performance.now();for(let i=0;i<n;i++)frame(now+=ms)}
})
await p.goto('http://127.0.0.1:5173/#run')
await p.waitForSelector('#smith')
const step=(n,ms)=>p.evaluate(([n,ms])=>window.step(n,ms),[n,ms])
const text=id=>p.locator(id).innerText()
await step()
await p.screenshot({path:'camp.png'})
await p.tap('#smith')
await p.tap('.row:first-child .buy')
await p.tap('.row:first-child .buy')
assert.equal(await text('#money'),'10')
await p.tap('.row:first-child .sell')
assert.equal(await text('#money'),'55')
await p.tap('#close')
await p.tap('#camp')
await p.tap('.row:nth-child(2) .buy')
assert.equal(await text('#money'),'10')
await p.tap('#close')
const touch=await p.context().newCDPSession(p)
const drag=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
await drag('touchStart',83,737)
await drag('touchMove',87,738)
const before=(await p.locator('#hp').boundingBox()).x
await step(3)
const drift=(await p.locator('#hp').boundingBox()).x-before
await drag('touchMove',132,737)
await p.dispatchEvent('#thumb','lostpointercapture',{pointerId:999,bubbles:true})
await step(6)
await drag('touchEnd')
const after=(await p.locator('#hp').boundingBox()).x
assert.ok(Math.abs(drift)<.1 && after>230,`joystick drift=${drift}, end x=${after}`)
await p.tap('#next')
assert.equal(await p.locator('#next').isVisible(),false)
await step(45)
await p.screenshot({path:'battle.png'})
await step(205)
console.log(await text('#wave'),await text('#clock'),await text('#money'))
assert.equal(await text('#wave'),'第 2 波')
await p.tap('#smith')
await step(1,60000)
assert.equal(await p.locator('#mask').isVisible(),false)
assert.equal(await p.locator('#next').isVisible(),false)
console.log('OK')
}finally{await browser.close()}
