import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import C from 'clipper-lib'
import profiles from './data.json'
const $=s=>document.querySelector(s),view=$('#view'),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,20000),renderer=new T.WebGLRenderer({alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio));view.append(renderer.domElement)
const orbit=new OrbitControls(cam,renderer.domElement)
const colors=['#274569','#e3eef7','#0b9c96','#93abc5','#e99043'],mats=colors.map(color=>new T.MeshStandardMaterial({color,roughness:.58}))
$('footer').innerHTML=['基板','填充／薄層','外覆層','橫片','內襯'].map((n,i)=>'<span><i style="background:'+colors[i]+'"></i>'+n+'</span>').join('')
scene.add(new T.HemisphereLight(0xffffff,0xdce6ff,1.55))
for(const [x,y,z,p] of [[-4,6,4,1.65],[2,4,-4,1.2]]){let l=new T.DirectionalLight(0xffffff,p);l.position.set(x,y,z);scene.add(l)}
const path=(pts)=>{let p=pts.map(([x,y])=>({X:Math.round(x*100),Y:Math.round(y*100)}));if(!C.Clipper.Orientation(p))p.reverse();return p}
function bool(a,b=[],op=1,tree=false){
 let c=new C.Clipper(),out=tree?new C.PolyTree():[]
 c.AddPaths(a,0,true);c.AddPaths(b,1,true);c.Execute(op,out,1,1);return out
}
function offset(a,d){if(!d)return a;let c=new C.ClipperOffset(2,10),out=[];c.AddPaths(a,1,4);c.Execute(out,d*100);return out}
let id,mode=0,group,lines,W,H,params,original,frame
const labels={Shell:'外覆層',Liner:'內襯',Rim:'薄層',Fill:'溝槽填充',Column:'中央柱',Base:'基板',Sheet:'橫片',SiO2:'SiO₂',SiN:'SiN',HfO2:'HfO₂',TiN:'TiN',W:'W 鎢',Cu:'Cu 銅'}
const films=['SiO2','SiN','HfO2','TiN','W','Cu']
films.forEach((f,i)=>{
 const m=new T.MeshStandardMaterial({color:['#49bdfa','#995dda','#efcc42','#e4557b','#595575','#cf632b'][i],roughness:.5})
 m.name=f;mats.push(m)
})
const steps=[],op=$('#op'),target=$('#target'),amount=$('#amount')
function choices(){
 const previous=target.value
 const available=op.value==='dep'?films:[...new Set([...steps.filter(s=>s.action==='dep').map(s=>s.material).reverse(),...Object.keys(labels).filter(k=>!films.includes(k)&&k!==(id?'Rim':'Column'))])]
 target.innerHTML=available.map(k=>'<option value="'+k+'">'+labels[k]+'</option>').join('')
 if(available.includes(previous))target.value=previous
 amount.disabled=op.value==='strip'
 $('#dose').style.display=amount.disabled?'none':'flex'
 $('#explain').textContent={dep:'在所有外露表面加膜。可重複堆疊不同材質。',etch:'只移除從上方空隙可達的指定材質。',strip:'直接刪除指定材料，包含被覆蓋的部分。'}[op.value]
}
function applyStep(action,material,px=10){
 if(!['dep','etch','strip'].includes(action)||!Object.hasOwn(labels,material)||(action==='dep'&&!films.includes(material))||!Number.isInteger(px)||px<1||px>100)throw Error('請指定有效材質及 1 至 100 的整數厚度')
 steps.push({action,material,px:action==='strip'?0:px});update();choices()
 return steps.at(-1)
}
function undo(){steps.pop();update();choices()}
op.onchange=choices
$('#apply').onclick=()=>{if(op.value==="strip"||amount.reportValidity())applyStep(op.value,target.value,op.value==="strip"?1:+amount.value)}
$('#undo').onclick=undo
function simulate(parts,crop){
 const domain=[path([[0,-5000],[W,-5000],[W,H],[0,H]])]
 const area=p=>Math.abs(C.JS.AreaOfPolygons(p))/10000
 function air(){
  const tree=bool(domain,bool(parts.flatMap(p=>p.paths)),2,true)
  const top=tree.Childs().find(n=>n.Contour().some(v=>v.Y===-500000))
  return top?[top.Contour(),...top.Childs().map(n=>n.Contour())]:[]
 }
 for(const [index,s] of steps.entries()){
  const {action,material,px}=s
  let changed=0
  if(action==='dep'){
   let a=air()
   // Erode the open region with extended edges so cut faces do not grow a film.
   let expanded=[...a]
   for(let p of a)for(let j=0;j<p.length;j++){
    let v=p[j],w=p[(j+1)%p.length]
    if(v.X===w.X&&(v.X===0||v.X===W*100)){
     let x=v.X?W+150:-150
     expanded.push(path([[v.X/100,v.Y/100],[x,v.Y/100],[x,w.Y/100],[v.X/100,w.Y/100]]))
    }
   }
   let film=bool(a,offset(bool(expanded),-px),2).filter(p=>p.some(v=>v.Y> -480000))
   changed=area(film)
   parts.push({name:material+'_'+(index+1),key:material,i:5+films.indexOf(material),paths:film})
  }else{
   let chosen=parts.filter(p=>p.key===material&&p.paths.length)
   if(action==='strip')for(let p of chosen){changed+=area(p.paths);p.paths=[]}
   else if(chosen.length){
    let a=air()
    for(let k=0;k<px;k++){
     let front=offset(a,1),removed=[]
     for(let p of chosen){
      let cut=bool(p.paths,front,0)
      if(area(cut)<.001)continue
      changed+=area(cut);removed.push(...cut);p.paths=bool(p.paths,front,2)
     }
     if(!removed.length)break
     a=bool([...a,...removed])
    }
   }
  }
  s.areaPx2=Math.round(changed*10)/10
 }
 $('#undo').disabled=!steps.length
 $('#history').innerHTML=steps.map(({action,material,px,areaPx2},i)=>{
  let m=films.indexOf(material)
  return '<div>'+(i+1)+'. '+(m>=0?'<i style="background:#'+mats[5+m].color.getHexString()+'"></i>':'')+labels[material]+' '+({dep:'沉積',strip:'移除',etch:'蝕刻'})[action]+(px?' '+px+' px':'')+'<small>'+(areaPx2?(action==='dep'?'+':'−')+areaPx2+' px²':action==='etch'?'未外露或不存在':'無變化')+'</small></div>'
 }).reverse().join('')
}

function build(v){
 const {bars,base,cuts,core}=profiles[id], [width,height,depth,etch,lateral,dep]=v
 let B=[path(base)],K=core.length?[path(core)]:[],Z=depth,root=new T.Group()
 const crop=[path([[0,-5000],[W,-5000],[W,H],[0,H]])]
 const scale=(p,w,h,x,y)=>path(p.map(([a,b])=>[x+(a-x)*w,y+(b-y)*h]))
 const mid=(p,d)=>{let a=p.map(t=>t[d]);return (Math.min(...a)+Math.max(...a))/2}
 const trenches=cuts.map((p,i)=>scale(p,lateral/100,etch/100,mid(p,0),id?[890,825,825][i]:230))
 let sheets=bars.map(p=>scale(p,width/100,height/100,mid(p,0),mid(p,1)))
 const parts=[]
 function add(name,i,paths){parts.push({name,i,key:name.split('_')[0],paths:bool(paths,crop,0)})}
 function draw({name,i,paths}){
  if(!paths.length)return
  let tree=bool(paths,crop,0,true),shapes=[]
  const vec=p=>p.map(({X,Y})=>new T.Vector2(X/100-W/2,H/2-Y/100))
  for(let n=tree.GetFirst();n;n=n.GetNext())if(!n.IsHole()){
   let s=new T.Shape(vec(n.Contour()))
   for(let h of n.Childs())s.holes.push(new T.Path(vec(h.Contour())))
   shapes.push(s)
  }
  if(!shapes.length)return
  let g=new T.ExtrudeGeometry(shapes,{depth:Z,bevelEnabled:false});g.translate(0,0,-Z/2)
  let mesh=new T.Mesh(g,mats[i]);mesh.name=name;root.add(mesh)
 }
 add('Base',0,bool(B,[...trenches,...K],2));add('Fill',1,bool(B,trenches,0));if(id)add('Column',1,K)
 sheets.forEach((s,j)=>add('Sheet_'+(j+1),3,bool([s],K,2)))
 let solid=bool([...B,...K,...sheets]),liner=offset(solid,id?21:5)
 add('Liner',4,bool(liner,solid,2))
 let rim=id?liner:bool([...liner,...offset(sheets,8)])
 if(!id)add('Rim',1,bool(rim,liner,2))
 let outer=id?offset(solid,74+dep):bool([...offset(B,30+dep),...offset(sheets.filter((_,i)=>i%3===0),34+dep),...offset(sheets.filter((_,i)=>i%3!==0),32+dep)])
 let r=id?23:5
 outer=offset(offset(outer,r),-r)
 add('Shell',2,bool(outer,rim,2))
 simulate(parts,crop)
 parts.forEach(draw)
 root.userData={process:structuredClone(steps),parameters:v,unit:'image px',model:id}
 return root
}
const render=()=>renderer.render(scene,cam)
orbit.addEventListener('change',render)
function resize(){
 let w=view.clientWidth,h=view.clientHeight,a=w/h,k=Math.max(W*(mode?1.06:1.19)/a,H*(mode?1.1:id?1.27:1.56))/2
 const extra=steps.reduce((a,s)=>a+(s.action==='dep'?s.px:0),0)
 k+=extra*.55
 cam.setViewOffset(w,h,0,-extra*h/(4*k),w,h)
 Object.assign(cam,{left:-k*a,right:k*a,top:k,bottom:-k});cam.updateProjectionMatrix();renderer.setSize(w,h);render()
}
new ResizeObserver(resize).observe(view)
function remove(obj){if(obj){scene.remove(obj);obj.traverse(o=>o.geometry?.dispose())}}
function update(){
 remove(group);group=build(params);scene.add(group)
 let [w,h,d,e,l,t]=params
 let gap=id?144.5-(64+63)*h/200:44-18*h/100
 let width=(id?188:54)*w/100
 $('article').innerHTML=steps.length?['製程步驟<b>'+steps.length,'上一步面積變化量<b>'+steps.at(-1).areaPx2+' px²'].map(a=>'<div>'+a+'</b></div>').join(''):['右下橫片寬<b>'+width.toFixed(1)+' px','最小片間距<b>'+gap.toFixed(1)+' px','外覆增厚<b>'+(t>0?'+':'')+t+' px'].map(a=>'<div>'+a+'</b></div>').join('')
 resize()
}
function show(m){
 mode=m;lines.visible=m===2;orbit.enableRotate=!m;orbit.target.set(0,0,0);cam.zoom=1
 cam.position.set(m?0:1450,m?0:1750,5100);orbit.update()
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',i===m))
 $('#hint').textContent=['拖曳旋轉 · 滾輪縮放 · 右鍵平移','滾輪縮放 · 右鍵平移','紅線為原始輪廓'][m];resize()
}
function init(){
 id=$('#model').selectedIndex;W=id?1331:1164;H=id?1452:570
 steps.length=0;choices()
 params=[100,100,id?460:210,100,100,0]
 const names=['橫片寬度','橫片厚度','模型縱深','溝槽深度 · Etch','溝槽寬度 · Etch','外覆層增厚 · Dep']
 const range=[[65,155],[55,150],id?[120,750]:[60,400],[50,id?105:145],[65,id?115:155],id?[-45,100]:[-20,38]]
 $('#fields').innerHTML=names.map((name,i)=>(i===0?'<h3>結構尺寸　Geometry</h3>':i===3?'<h3>初始溝槽與外覆層</h3>':'')+'<label for="v'+i+'">'+name+'<output></output></label><input id="v'+i+'" type="range" min="'+range[i][0]+'" max="'+range[i][1]+'" value="'+params[i]+'">').join('')
 document.querySelectorAll('#fields input').forEach((el,i)=>{
  let display=()=>el.previousElementSibling.lastChild.textContent=el.value+([2,5].includes(i)?' px':' %')
  display();el.oninput=()=>{params[i]=+el.value;display();cancelAnimationFrame(frame);frame=requestAnimationFrame(update)}
 })
 update();remove(lines);lines=new T.Group()
 for(let o of group.children){let g=new T.EdgesGeometry(o.geometry,30);let l=new T.LineSegments(g,lineMat);l.position.z=600;lines.add(l)}
 scene.add(lines);show(mode)
}
const lineMat=new T.LineBasicMaterial({color:0xd63242,depthTest:false,transparent:true,opacity:.68})
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>show(i))
$('#model').onchange=init;$('#reset').onclick=init
$('#save').onclick=async()=>{
 let data=await new GLTFExporter().parseAsync(group,{binary:true}),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data]));a.download='TEM-'+id+'-'+params.join('_')+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
init()
// Public scripting interface. All updates are clamped by the same sliders as the UI.
const keys=['width','height','depth','etchDepth','etchWidth','dep']
window.TEMLab={
 step:applyStep,undo,history:()=>structuredClone(steps),
 set(options={}){
  if(options.model===0||options.model===1){
   $('#model').selectedIndex=options.model;init()
  }
  keys.forEach((key,i)=>{
   if(Number.isFinite(options[key])){
    const el=$('#v'+i);el.value=options[key];el.oninput()
   }
  })
  cancelAnimationFrame(frame);update()
  if([0,1,2].includes(options.view))show(options.view)
  return this.get()
 },
 get(){return {model:id,view:mode,...Object.fromEntries(keys.map((key,i)=>[key,params[i]]))}},
 exportGLB(){return $('#save').onclick()}
}
