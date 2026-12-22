const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1440,height:840}})
p.on('pageerror',e=>console.log(e.message));p.setDefaultTimeout(4500)
await p.goto('file://'+process.cwd()+'/TEM_Lab.html')
await p.waitForTimeout(500)
for(let i of [0,1]){
 await p.evaluate(i=>TEMLab.set({model:i,view:1}),i)
 await p.selectOption('#op','dep');await p.selectOption('#target','SiO2');await p.click('#apply')
 console.log(await p.evaluate(()=>[TEMLab.step('dep','TiN',15),TEMLab.step('etch','SiO2',5)]))
 await p.screenshot({path:'Films'+i+'.png'})
 console.log(await p.evaluate(()=>[TEMLab.step('etch','TiN',6),TEMLab.step('strip','TiN'),TEMLab.step('etch','SiO2',4)]))
 await p.click('#undo')
 console.log(await p.evaluate(()=>[TEMLab.step('strip','SiO2'),TEMLab.step('etch','Shell',8)]))
 await p.evaluate(()=>{TEMLab.step("dep","HfO2",5);TEMLab.step("dep","TiN",8);TEMLab.step("etch","TiN",3)})
 let d=p.waitForEvent('download');await p.click('#save');await (await d).saveAs('/tmp/films'+i+'.glb')
}
}finally{await b.close()}
})()
