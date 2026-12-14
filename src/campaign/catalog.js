export const chapters=[
  ['松风森林','远古树王','林间小径 · 白兔商人','藤蔓',0x7ac568,0x246e50,0xd33e32],
  ['赤金沙海','黄金法老','横向双路 · 沙暴急行','日轮',0xe7b563,0x708742,0x9745a2],
  ['永冻山脉','冰川巨龙','冰原滑行 · 冰狼突袭','冰环',0xcce6f0,0x397898,0x337ed8],
  ['幽暗沼泽','千眼菌母','分裂菌群 · 蜿蜒水道','孢子',0x5b9982,0x634480,0x98c134],
  ['机械废都','零号主机','装甲集群 · 齿轮大道','磁暴',0x83949c,0xe08f45,0x334c68],
  ['熔岩裂谷','熔岩暴君','残火灼烧 · 幽红峡谷','陨火',0x81473c,0x3c3545,0xff6821],
  ['深海遗迹','深渊海皇','潮汐加速 · 珊瑚海床','潮音',0x44b8be,0xe67672,0x7549bb],
  ['虚空王座','吞星者','空间跃迁 · 星屑裂隙','黑洞',0x60558b,0x9355c4,0x241439],
  ['黄金国度','黄金巨像','财富加倍 · 黄金兽群','金雨',0xe4bd50,0xd48528,0x967017],
  ['镜像世界','镜中之王','镜像分身 · 扭曲古道','残影',0x8caeee,0xd78cb4,0x524ea4]
].map(([name,boss,desc,relic,grass,tree,tint],i)=>({name,boss,desc,relic,grass,tree,tint,wide:i%2===1}))
export const heroes=[
  ['小王子','星火','开局多 40 金币',0x2460ba],
  ['元素学徒','寒星','群体减速，生命 −20%',0x8636bf],
  ['铁壁骑士','盾震','近身反伤，生命 +80，移速 −12%',0x697083],
  ['风行者','疾风','移动攻速 +55%，站立伤害 −15%',0x009f89],
  ['黄金商人','钱镖','商店八折，基础攻击 −4',0xff9b1c],
  ['机械师','电弧','双塔伤害 +50%，射程较短',0xb94b30],
  ['驯兽师','兽鸣','自带游侠，随从更强，少一个副槽',0x708036],
  ['暗夜伯爵','血月','命中回复生命，生命上限 −25',0x992041],
  ['影舞者','影刺','三成暴击，城门初始耐久较低',0x503f82],
  ['幸运小丑','骰子','随机伤害，每波首次刷新免费',0xc940a3],
  ['幽灵','幽火','移速极快，生命减半',0x6ecee9],
  ['贪财哥布林','金牙','每枚背币伤害 +9%',0x559138]
]
export const levels=['休闲','普通','困难','噩梦','地狱','深渊']
const targets=[20,32,45,60,75,85,100,120,145,160,175,200,230,260,300,320,350,400,480,550]
const durations=[25,30,30,35,40,35,40,40,45,55,45,45,50,50,60,50,55,55,60,90]
export function wavePlan(w,d=1){
  const i=Math.min(w,20)-1,extra=Math.max(0,w-20)
  const total=Math.round((targets[i]+extra*18)*[.75,1,1.1,1.18,1.28,1.4][d])
  const bosses=w%5?0:1+Math.min(3,Math.floor(w/40))
  return {total,bosses,interval:(durations[i]-10)/total,cap:Math.min(85,32+w*3)}
}
export const testing=sessionStorage.getItem('pine-testing')==='1'
export const key=testing?'pine-test-run':'pine-fort-v1'
const townKey=testing?'pine-test-town':'pine-town'
export function load(k,initial){
  try{return JSON.parse(localStorage.getItem(k))??initial}catch{return initial}
}
export const profile={hero:0,difficulty:1,cleared:[],records:{},delivered:0,winners:[],secrets:[],...load(townKey,{})}
export const persist=()=>localStorage.setItem(townKey,JSON.stringify(profile))
export const saved=load(key,null)
export const home=location.hash!=='#run'||!saved
export const index=home?0:saved.chapter??0
export const chapter=chapters[index]
export const wide=!home&&chapter.wide
export function go(where){location.hash=where;location.reload()}
export function unlocked(i){
  if(testing)return true
  if(i===8)return profile.delivered>=500
  if(i===9)return profile.winners.length>=3
  return !i||profile.cleared.includes(i-1)
}
export function embark(i,endless=false){
  if(!unlocked(i)||endless&&!testing&&!profile.cleared.includes(i))return
  if(saved&&!confirm('另开一局将替换当前战役进度，永久解锁会保留。'))return
  const {hero,difficulty}=profile
  localStorage.setItem(key,JSON.stringify({chapter:i,role:hero,difficulty,endless,
    cash:hero===0?140:100,gate:hero===8?190:240,team:hero===6?[2]:[]}))
  go('run')
}
export function record(s){
  profile.records[index]=Math.max(s.wave,profile.records[index]||0)
  if(s.wave>=20){
    if(!profile.cleared.includes(index))profile.cleared.push(index)
    if(!profile.winners.includes(s.role))profile.winners.push(s.role)
  }
  persist()
}
