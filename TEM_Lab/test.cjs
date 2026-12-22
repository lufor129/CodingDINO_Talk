const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1440,height:840}})
p.on('pageerror',e=>console.log(e.message));p.setDefaultTimeout(4500)
await p.goto('file://'+process.cwd()+'/TEM_Lab.html')
await p.waitForTimeout(500)
await p.screenshot({path:'Preview.png'})
console.log(await p.evaluate(()=>TEMLab.set({width:120,height:125,etchDepth:120,dep:12,view:2})));await p.screenshot({path:"Comparison.png"})
for(let i of [0,1]){
 if(i)await p.selectOption('#model',{index:i})
 await p.click('text=比較')
 for(let k of ['min','max']){
 await p.locator('#fields input').evaluateAll((els,k)=>els.forEach(e=>{e.value=e[k];e.dispatchEvent(new Event('input'))}),k)
 await p.waitForTimeout(400);console.log(await p.innerText('article'))
 await p.screenshot({path:'/tmp/tlab'+i+k+'.png'})
 }
 let d=p.waitForEvent('download');await p.click('#save');await (await d).saveAs('/tmp/temlab'+i+'.glb')
}
}finally{await b.close()}
})()
