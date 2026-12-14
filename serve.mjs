import {networkInterfaces} from 'node:os'
import {preview} from 'vite'
import QRCode from 'qrcode'
const server=await preview({preview:{host:'0.0.0.0',port:5173}})
server.printUrls()
const addresses=Object.values(networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))
for(const a of addresses){
  const url=`http://${a.address}:${server.httpServer.address().port}/`
  console.log(url,await QRCode.toString(url,{type:'terminal',small:true}))
}
