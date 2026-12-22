
/* === Original Three.js assets. Units are scene units only. === */
function studioLib(T){
 const pi=Math.PI,tau=2*pi,V=(...a)=>new T.Vector3(...a),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false})
 renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const white=0xf7f1dc,ink=0x18232d,black=0x10141a,silver=0xa8b4be,bronze=0xb88539,teal=0x117578,orange=0xe05222
 function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
 function mesh(p,geo,c,x,y,z,m=.08,rough=.42){
 let a=new T.Mesh(geo,typeof c=='object'?c:new T.MeshStandardMaterial({color:c,roughness:rough,metalness:m}))
 a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a
 }
 function box(p,w,h,d,c,x,y,z,r=0,m=.06){
 if(!r)return mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z,m)
 r=Math.min(w/2-.001,h/2-.001,d/2-.001,r)
 let a=w/2-r,b=h/2-r,s=new T.Shape()
 s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath()
 const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:5,steps:1})
 g.translate(0,0,-d/2+r)
 return mesh(p,g,c,x,y,z,m)
 }
 function cyl(p,r,h,c,x,y,z,axis='y',m=.12,n=56){
 let a=mesh(p,new T.CylinderGeometry(r,r,h,n),c,x,y,z,m)
 if(axis==='z')a.rotation.x=pi/2;if(axis==='x')a.rotation.z=pi/2;return a
 }
 function ring(p,r,t,c,x,y,z,axis='z',m=.18){
 let a=mesh(p,new T.TorusGeometry(r,t,10,80),c,x,y,z,m)
 if(axis==='y')a.rotation.x=pi/2;return a}
 function line(p,pts,c,r=.012){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),40,r,7,false),c,0,0,0)}
 function shadow(p,x,z,w,d,opacity=.34){
 const a=document.createElement('canvas');a.width=a.height=128
 let ctx=a.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'rgba(0,0,0,1)');grad.addColorStop(.58,'rgba(0,0,0,.54)');grad.addColorStop(1,'rgba(0,0,0,0)')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 let o=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:0x1a2332,map:new T.CanvasTexture(a),transparent:true,opacity,depthWrite:false}),x,.006,z)
 o.rotation.x=-pi/2;o.castShadow=o.receiveShadow=false
 }
 function scene(bg){
 let s=new T.Scene();s.background=new T.Color(bg)
 const hemi=new T.HemisphereLight(0xf4f8ff,0xffeddf,1.84)
 s.add(hemi)
 const key=new T.DirectionalLight(0xfff7ec,2.28);key.position.set(-4,9,5);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:30})
 key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0003;key.shadow.normalBias=.013;key.shadow.radius=3;s.add(key)
 const rim=new T.DirectionalLight(0xcce9ff,2.35);rim.position.set(4,4,-5);s.add(rim)
 let ground=mesh(s,new T.PlaneGeometry(500,500),new T.MeshStandardMaterial({color:bg,roughness:.92}),0,0,0);ground.castShadow=false;ground.rotation.x=-pi/2
 return s
 }
 function grip(p,r,y,x,z,c,depth,n=32){
 cyl(p,r,depth,c,x,y,z)
 for(let j=0;j<n;j++){let t=tau*j/n;box(p,.012,depth*.82,.023,0x64707a,x+r*Math.sin(t),y,z+r*Math.cos(t)).rotation.y=t}
 }
 function cameraModel(p){
 box(p,3.4,1.88,1.06,ink,0,1.05,0,.13)
 box(p,3.44,.32,1.08,white,0,1.93,0,.09,.3)
 box(p,3.42,.21,1.08,white,0,.155,0,.08,.29)
 box(p,.53,1.66,.4,0x24303c,-1.34,1.04,.49,.14)
 for(let i=0;i<7;i++)box(p,.02,1.27,.02,0x3b4853,-1.51+i*.052,1.04,.692)
 box(p,.68,.4,.2,ink,.97,1.87,.55,.042)
 box(p,.51,.24,.07,0x33536a,.97,1.87,.67,.03)
 box(p,.37,.09,.02,0x829dad,.97,1.92,.71,.009)
 box(p,.58,.095,.46,silver,.1,2.109,0,.027)
 grip(p,.28,2.167,1.21,-.03,ink,.18)
 grip(p,.29,2.17,-1.18,-.06,ink,.19)
 cyl(p,.135,.095,orange,-1.18,2.295,-.06)
 cyl(p,.117,.018,0xe34625,-.91,1.63,.547,'z')
 box(p,.26,.05,.02,white,1.27,.46,.546)
 const optics=group(p,.04,1.03,0),parts=[]
 for(let [i,item] of [[.91,.15,.595,silver],[.85,.28,.8,black],[.84,.29,1.065,ink],[.8,.09,1.26,bronze],[.78,.31,1.44,black],[.74,.06,1.62,silver],[.7,.045,1.665,ink]].entries()){
 let [r,h,z,c]=item,g=group(optics,0,0,z)
 parts.push([g,z]);cyl(g,r,h,c,0,0,0,'z',.36,72)
 if(i===2||i===4)for(let j=0;j<72;j++){let t=tau*j/72; box(g,.022,.016,h*.92,i===2?0x38404a:0x2d3840,r*Math.sin(t),r*Math.cos(t),0).rotation.z=-t}
 }
 let lens=parts[6][0]
 for(let i=0;i<6;i++)ring(lens,.654-.043*i,.011,i===1?0x677782:0x080e15,0,0,.03+i*.008)
 cyl(lens,.414,.04,0x102740,0,0,.061,'z')
 ring(lens,.38,.026,0x294c62,0,0,.09)
 cyl(lens,.292,.04,0x07121f,0,0,.085,'z')
 ring(lens,.19,.016,0x205371,0,0,.111)
 for(let [x,y,r] of [[-.18,.18,.072],[-.06,.116,.028],[.14,-.14,.036]]){
 let a=mesh(lens,new T.SphereGeometry(r,22,14),new T.MeshBasicMaterial({color:0x9cdbeb}),x,y,.132);a.scale.z=.06}
 shadow(p,0,0,4.6,2);shadow(p,0,1,2.55,2,.18)
 return parts
 }
 const desk=scene(0xb9c5cf),camBody=group(desk,.25,0,-.29)
 camBody.rotation.y=-.29
 const pieces=cameraModel(camBody)
 let book=group(desk,2.93,0,1.66);book.rotation.y=.26
 box(book,2.12,.106,2.76,0x992e1c,0,.07,0,.04)
 box(book,2,.23,2.62,0xffebc6,.026,.225,0,.042)
 box(book,2.12,.09,2.76,orange,0,.39,0,.04)
 box(book,.12,.36,2.75,0xc74122,-1.01,.22,0,.04)
 box(book,.1,.016,2.76,0x612d25,.77,.444,0)
 for(let i=0;i<3;i++)box(book,.79-i*.18,.016,.036,white,-.38-.09*i,.445,-.92+i*.126)
 shadow(book,0,0,3.8,4,.27)
 const pen=group(book,-.02,.55,.25);pen.rotation.y=-.44
 cyl(pen,.09,1.92,0x1c3245,0,0,0,'z',.28)
 cyl(pen,.095,.076,bronze,0,0,-.5,'z')
 const tip=mesh(pen,new T.ConeGeometry(.089,.22,32),bronze,0,0,1.06);tip.rotation.x=pi/2
 box(pen,.041,.04,.49,bronze,0,.101,-.69)
 let mug=group(desk,-2.95,0,-.75)
 const profile=[[0,.02],[.55,.02],[.65,.07],[.73,.28],[.76,1.45],[.755,1.505],[.735,1.525],[.69,1.52],[.68,1.48],[.65,.29],[.55,.16],[0,.16]]
 mesh(mug,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64),teal,0,0,0,.03,.26)
 ring(mug,.422,.095,teal,-.81,.88,0)
 ring(mug,.72,.027,white,0,1.513,0,'y')
 cyl(mug,.678,.02,0x482414,0,1.355,0)
 ring(mug,.64,.017,0xb77746,0,1.366,0,'y')
 shadow(mug,0,0,2.35,2.35)
 let cap=group(desk,-2.37,0,1.76)
 cyl(cap,.727,.17,0x19232c,0,.1,0);ring(cap,.678,.025,0x3c454d,0,.202,0,'y')
 for(let k of [-1,1])box(cap,.2,.045,.52,0x3e4a54,k*.39,.2,0,.019)
 shadow(cap,0,0,2,2)
 /* === Streamlined concept coupe with a lofted body and curved glazing === */
 const road=scene(0xc6ced7),car=group(road),red=0xb62416
 function loft(rows,mat,segments=40){
 let pts=[],indices=[],cs=[0,1,2,3].map(k=>new T.CatmullRomCurve3(rows.map(a=>V(a[0],a[1+k],0))))
 for(let i=0;i<=segments;i++){
 const [w,b,h,r]=cs.map(c=>c.getPoint(i/segments)),x=w.x
 for(let j=0;j<33;j++){
 const a=j*pi/16,s=Math.sin(a),u=Math.cos(a),y=(h.y+b.y)/2+(h.y-b.y)/2*Math.sign(u)*Math.abs(u)**.54
 pts.push(x,y,(w.y-(u>0?r.y*u:0))*Math.sign(s)*Math.abs(s)**.63)
 if(i&&j){let n=i*33+j;indices.push(n-34,n-33,n-1,n-1,n-33,n)}
 }}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(indices);geo.computeVertexNormals()
 let body=mesh(car,geo,mat,0,0,0,.22,.25);body.material.side=T.DoubleSide;return body
 }
 loft([[-3.6,.01,.42,.69,.0],[-3.45,1.06,.31,.93,.16],[-2.72,1.35,.32,1.27,.08],[-2.14,1.39,.32,1.43,.1],[-1.32,1.31,.31,1.37,.06],[0,1.29,.3,1.29,.08],[1.45,1.38,.3,1.4,.1],[2.26,1.41,.35,1.49,.1],[3.36,1.22,.44,1.37,.1],[3.53,.001,.65,1.18,0]],red)
 loft([[-1.62,.92,1.08,1.29,.1],[-1.13,1.15,1.1,1.62,.09],[-.37,1.09,1.1,2.09,.1],[.31,1.06,1.13,2.22,.12],[1.1,1.08,1.14,2.12,.09],[2.52,.97,1.17,1.36,.12]],0x1c384b)
 loft([[-.44,.74,2,2.08,.09],[.12,.91,2.14,2.255,.09],[.77,.915,2.13,2.25,.09],[1.36,.78,1.91,2.066,.1]],red)
 for(let sign of [-1,1]){
 const Z=z=>z*sign
 for(let x of [-2.21,2.19]){
 let wh=group(car,x,.666,Z(1.33))
 cyl(wh,.662,.34,black,0,0,0,'z')
 cyl(wh,.49,.036,0x37404c,0,0,Z(.18),'z')
 ring(wh,.47,.035,0xbfc7d3,0,0,Z(.216))
 cyl(wh,.328,.036,0x798690,0,0,Z(.21),'z')
 for(let j=0;j<10;j++){let a=pi*j/5;box(wh,.078,.389,.043,0xced2d8,.26*Math.sin(a),.26*Math.cos(a),Z(.246),.017,.58).rotation.z=-a}
 cyl(wh,.125,.06,0x29384a,0,0,Z(.29),'z')
 cyl(wh,.064,.064,silver,0,0,Z(.295),'z')
 }
 const trim=(pts,c,r)=>line(car,pts.map(([x,y,z])=>[x,y,Z(z)]),c,r)
 trim([[-1.49,1.25,1.08],[-.32,2.03,.91],[.21,2.19,.85],[1.1,2.07,.88],[2.45,1.34,1.06]],red,.059)
 trim([[.77,1.26,1.135],[.70,1.68,1.10],[.63,2.12,.89]],0x141f28,.059)
 trim([[-1.44,1.28,1.14],[.2,1.22,1.13],[1.96,1.37,1.17]],red,.055)
 trim([[-1.51,.33,1.225],[0,.32,1.235],[1.42,.36,1.25]],ink,.057)
 trim([[-3.46,.89,.55],[-3.28,1.014,.97],[-2.92,1.115,1.18]],0xffefd3,.057)
 trim([[3.31,1.16,1.16],[3.455,1.12,.75],[3.47,1.12,.2]],0xff683b,.057)
 box(car,.29,.066,.06,ink,.83,1.08,Z(1.32),.025)
 box(car,.32,.167,.31,red,-.85,1.49,Z(1.32),.079)
 }
 box(car,.138,.375,1.73,ink,-3.531,.583,0,.062)
 box(car,.12,.098,2.17,ink,-3.474,.342,0,.045)
 for(let y of [.5,.58,.66])box(car,.03,.018,1.55,0x677584,-3.608,y,0)
 shadow(car,0,0,9.7,5.2,.61)
 let flowG=group(road)
 for(let j=0;j<7;j++){
 let a=j*.17
 const material=new T.LineDashedMaterial({color:j===0?0x174bc1:0x387ac6,dashSize:.45,gapSize:.17,transparent:true,opacity:.9-j*.064})
 let path=new T.CatmullRomCurve3([[-5.35,.79+a,0],[-3.97,1.03+a,0],[-2.62,1.56+a,0],[-1.49,1.69+a,0],[.1,2.51+a,0],[1.29,2.41+a,0],[3.54,1.68+a,0],[5.4,1.51+a,0]].map(a=>V(...a)))
 let obj=new T.Line(new T.BufferGeometry().setFromPoints(path.getPoints(112)),material)
 obj.computeLineDistances();flowG.add(obj)
 }
 /* === One reusable WebGL renderer for all canvases === */
 function render(type,w,h,opts={}){
 let {yaw=.45,pitch=.48,spread=0,shift=0,stream=false,zoom=1}=opts
 if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
 const auto=type==='car',solo=type==='camera'
 mug.visible=book.visible=cap.visible=!solo
 book.position.x=2.93+shift
 camBody.position.set(solo?0:.25,0,solo?-.65:-.29)
 camBody.rotation.y=solo?0:-.29
 pieces.forEach(([g,z],j)=>g.position.z=z+spread*(.36+j*.39))
 flowG.visible=stream
 const target=auto?V(0,stream?1.48:1.04,0):solo?V(0,1.13,.43+spread*1.1):V(0,.85,.35)
 let span=(auto?(stream?10.3:8.85):solo?7.48:10.6)/zoom
 let hei=span*h/w
 const cam=new T.OrthographicCamera(-span/2,span/2,hei/2,-hei/2,.1,90)
 cam.position.copy(target).add(V(Math.sin(yaw)*Math.cos(pitch)*18,Math.sin(pitch)*18,Math.cos(yaw)*Math.cos(pitch)*18))
 cam.lookAt(target);renderer.render(auto?road:desk,cam)
 return renderer.domElement
 }
 return {render}
}




/* === 圖版、來源與逐步揭示 === */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)],stage=$('#stage')
const paper='https://arxiv.org/html/2611.40817v1',pdf='https://arxiv.org/pdf/2611.40817#page='
const link=(url,t)=>`<a href="${url}" target="_blank" rel="noopener">${t} ↗</a>`
const fig=(i,alt='',cls='fill')=>`<img class="${cls}" alt="${alt}" src="${figures[i]}" draggable="false">`
const r=(n,to=99)=>`data-from="${n}" data-to="${to}"`, note=(t,n=0)=>`<div class="note" ${r(n)}>${t}</div>`
const svg=(w,h,content,c='')=>`<svg class="${c}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`
const mark=svg(52,52,'<g fill="none" stroke="#184ec9" stroke-width="2.6"><rect x="3" y="14" width="34" height="34"/><rect x="15" y="3" width="34" height="34"/><path d="M3 48L49 3M15 37L37 14" stroke-width="2"/></g>')


/* === Chapter labels and linked sources === */
const maz='https://openai.com/index/mazda-openai-automotive-design-astra/',cgpt='https://openai.com/index/introducing-gpt-6-3-astra/'
const refs=[
 ['跨領域案例',link(cgpt,'Code Migration')+'　'+link(maz,'Mazda')+'　'+link(paper,'CodingDINO')+'　 ·　 自製示意動畫'],
 ['案例比較',link(cgpt,'程式遷移')+'　'+link(maz,'工程模擬')+'　'+link(paper,'影像重建')],
 ['場景分析','Three.js 自製場景　·　標註用於解說，非模型預測'],
 ['重建練習','同一個 Three.js 場景的兩份候選結果，非論文輸出'],
 ['即時計算','固定視角與光照　·　以像素差示範，非 CodingDINO 獎勵函數'],
 ['可執行表示','Three.js 自製相機　·　零件配置示意，非光學設計'],
 ['思想實驗','兩種位置約束，非 CodingDINO 實測'],
 ['方法比較','研究名稱連至原文　·　任務不同，未做同圖排名'],
 ['論文案例','Fig. 9b  ·  §9',27],
 ['後訓練 · SFT','Fig. 2  ·  §3.3','#S3.SS3'],['後訓練 · RL','§3.3  ·  Table 10','#S7.SS2'],
 ['訓練階段比較','Tables 1, 6  ·  §4.2','#S4.SS2'],['推論方式比較','Tables 1, 6  ·  §4.2','#S4.SS2'],
 ['工程案例',link(maz,'OpenAI × Mazda')+'　·　車型與氣流線為自製示意，非 CFD 結果'],
 ['TEM 概念示意','合成輪廓與設計值　·　非公司樣品或模型實測'],
 ['討論',link(paper,'CodingDINO 論文')+'　'+link('https://www.youtube.com/watch?v=e5HOkPh9-wo&t=332s','敘事參考 · 數字黑魔法')],
 ['備查 A','§3.3  ·  §7.2','#S7.SS2'],['備查 B','§3.3  ·  Table 10','#S3.SS3'],['備查 C','Table 7  ·  §4.3','#S4.SS3']]
const num=i=>i>=16?'ABC'[i-16]:String(i+1).padStart(2,'0')
function page(i,body,title=deck[i-1].title){
 const s=document.createElement('section'),[kind,src,ref]=refs[i-1]
 const part=i<=2?'01　共同模式　 /　 VERIFICATION':i<=5?'02　影像理解　 /　 RECONSTRUCTION':i<=8?'03　可執行表示　 /　 EXECUTABLE CODE':i<=13?'04　後訓練　 /　 CODINGDINO':i<=16?'05　驗證的界限　 /　 EVALUATION':'備查 '+num(i-1)+'　 /　 APPENDIX'
 s.className='slide';s.id='s'+i;s.setAttribute('aria-label',deck[i-1].title)
 s.innerHTML=`<header><div class="brand">${mark}Image as Executable Code</div><div class="index">${part}</div></header>`+
 `<h2>${title}</h2><div class="content">${body}</div>`+
 `<footer><div><span>${kind}</span>${ref?link(typeof ref==='number'?pdf+ref:paper+ref,'Yu et al.  ·  CodingDINO  ·  '+src):src}</div></footer>`
 stage.append(s)
}
const swap=(t,n=0,to=99)=>`<div class="note" ${r(n,to)}>${t}</div>`
const last=body=>`<div class="stack last">${body}</div>`
const pic=(key,alt=key)=>`<img class="still" src="${media[key]}" draggable="false" alt="${alt}">`
const caption=(t,v)=>`<div class="between cap"><b>${t}</b><span>${v}</span></div>`
const steps=(items)=>`<div class="details">${items.map(([a,b],j)=>`<div class="rule" data-hi="${j}"><b><em class="mono">0${j+1}</em>　${a}</b><p>${b}</p></div>`).join('')}</div>`
const movie=(k,alt)=>`<video src="${media[k+'Clip']}" poster="${media[k]}" muted playsinline preload="auto" aria-label="${alt}"></video>`
/* === 01 Three domains, one question === */
const signal=svg(800,540,`<rect width="800" height="540" fill="#112d49"/>
<g font-family="mono" font-size="27" fill="#bed8f3"><text x="68" y="82">INPUT</text><text x="558" y="82">OUTPUT</text></g>
${['A','B','C'].map((z,j)=>`<g transform="translate(0 ${155+j*136})"><text x="70" y="10" fill="#e1efff" font-size="36" font-family="mono">0${j+1}</text><path d="M156 0h400" stroke="#6383a4" stroke-width="3"/><path d="M156 0H560" stroke="#71dfdb" stroke-width="6" class="testdash" style="animation-delay:${j*.28}s"/><rect x="289" y="-39" width="136" height="78" rx="5" fill="#224873" stroke="#86acd3" stroke-width="2"/><text x="357" y="12" font-family="mono" font-size="34" fill="#fff" text-anchor="middle">f(${z})</text><g class="passed" style="animation-delay:${.85+j*.28}s"><circle cx="632" r="33" fill="#77e5c7"/><path d="M614 0l13 13 24-27" fill="none" stroke="#103341" stroke-width="8"/></g></g>`).join('')}`,'signal')
page(1,`<div class="grid trio">${[
 ['程式遷移','SOFTWARE',signal,'89.6%','GPT‑6.3 Astra 在 Vals AI 程式遷移評測的分數。'],
 ['車頭設計','ENGINEERING',movie('car','紅色概念車轉台短片'),'−12.8%','Mazda 車頭方案在局部模擬中的壓力虧損降幅。'],
 ['場景重建','GRAPHICS',movie('desk','桌面視角移動短片'),'2D → 3D','CodingDINO 從影像產生可執行的 3D 場景程式。']].map(([t,k,m,a,p],j)=>`<div class="plate opening">${caption(t,k)}${m}<div class="metric">${a}</div><p>${p}</p></div>`).join('')}</div>
${last(swap('寫一份新程式、改一塊車身、重建一張圖。這三種工作怎麼知道做對了？',0,0)+swap('共同點在驗證方式。先把方案跑起來，再檢查結果。',1))}<button class="replayclip" id="introReplay">↻　重播短片</button>`)
/* === 02 Same evaluation pattern, no claims about proprietary training === */
page(2,`<div class="compare"><div class="comparow headerRow"><div>交付什麼？</div><div>怎麼執行？</div><div>可以查驗的結果</div><div>還可能漏掉什麼？</div></div>${[
 ['新語言的程式','執行同一批測試','輸入相同時，輸出和原程式一致嗎？','測試沒有覆蓋的輸入'],
 ['車頭面板設計','模擬空氣流動','車頭附近的氣流能量損失有沒有減少？','局部之外的影響'],
 ['3D 場景程式','從原視角渲染','把重建圖放回原圖旁，形狀和位置像嗎？','背面與遮擋關係']].map(([a,b,c,d],j)=>`<div class="comparow"><b>${a}</b><span>${b}</span><div data-hi="0">${c}</div><div data-hi="1">${d}</div></div>`).join('')}</div>
<div class="chain"><span>提出方案</span><i>→</i><span>執行</span><i>→</i><span>比對結果</span><i>→</i><span>取得回饋</span></div>
${last(swap('三項任務共享驗證思路，各自的訓練細節不同。',0,0)+swap('如果只有照片，沒有建模檔，還能用什麼來驗收？',1))}`)
/* === 03 Partial labels and hidden information === */
page(3,`<div class="row widesplit"><div class="example"><div class="photostack">${pic('desk','相機、杯子、鏡頭蓋與筆記本')}${svg(1152,744,`<g fill="none" stroke="#0543ae" stroke-width="3" stroke-dasharray="11 7" ${r(1)}><rect x="142" y="152" width="245" height="238"/><rect x="416" y="120" width="424" height="382"/><rect x="713" y="406" width="288" height="261"/></g>
<g ${r(2)} fill="none" stroke="#ffcd4a" stroke-width="6"><path d="M762 365l-18 145 274 11"/><circle cx="766" cy="452" r="40"/><path d="M785 465L951 350H1070"/></g>`,'layer')}</div>${caption('一張桌面影像','相機 · 杯子 · 筆記本 · 筆 · 鏡頭蓋')}</div>
${steps([['物件','名稱和位置可以標出桌上有哪些東西。'],['幾何','要畫回原圖，還需要尺寸、朝向和遮擋順序。'],['看不見的部分','相機的背面長什麼樣？換一個視角，答案才有機會被核對。']])}</div>
${last(swap('標得出物件，不代表已經拿到建立場景的完整指令。',0,1)+swap('沒有建模檔，先換一個比較好回答的問題。',2))}`)
/* === 04 Blind comparison with a real reference image === */
page(4,`<div class="grid trio choices">${[['參考圖','TARGET','book0','先看橘色筆記本與機身的交界。'],['候選 A','RENDER A','book10','鏡頭與杯子保留了原本的相對位置。'],['候選 B','RENDER B','book2','仔細比較筆記本左上角和相機的距離。']].map(([t,k,img,p],j)=>`<div class="plate">${caption(t,k)}<div class="photostack">${pic(img,t)}${svg(672,434,`<g ${r(1)}><path d="M428 190V409" stroke="#1649b1" stroke-width="3" stroke-dasharray="8 5"/><circle cx="${[430,478,439][j]}" cy="263" r="20" stroke="#ffcc34" fill="none" stroke-width="5"/></g>`,'layer')}</div><p>${p}</p>${j?`<button class="judge" data-choice="${j}">選 ${j===1?'A':'B'}</button>`:`<span class="sm">固定視角與光線</span>`}</div>`).join('')}</div>
${last(swap('你手上只有這一張參考圖。哪份程式交出的結果更接近？',0,0)+swap('B 的筆記本更接近原位。沒有標準程式，我們仍然能比較兩張輸出。',1))}`)
/* === 05 Live side-by-side signal and heat map === */
page(5,`<div class="grid trio match">${[['參考圖','固定不動','target'],['執行結果','Three.js','candidate'],['差異圖','越亮代表差異越大','heat']].map(([t,sub,id])=>`<div>${caption(t,sub)}<canvas id="${id}" width="672" height="434"></canvas></div>`).join('')}</div>
<div class="rangeRow"><div><div class="label">移動筆記本與筆</div><div class="row sliderline"><span>向左</span><input type="range" id="shift" aria-label="筆記本位移" min="0" max="10" step="1" value="10"><span>向右</span></div></div><div class="readout"><b id="mae">—</b><span>平均絕對誤差 MAE ↓</span></div><button class="action" id="seek">搜尋最佳位置</button></div>
${last(swap('比較每個像素的 RGB 差，取絕對值後平均。這裡只改一個位置參數。',0,0)+swap('窮舉 11 個位置，選出誤差最小的一個。這次改了場景，沒有更新模型。',1))}`)
/* === 06 Physically separated lens groups, custom Three.js model === */
const turn=(id,alt)=>`<div class="turn" id="${id}" aria-label="${alt}"><canvas width="1024" height="640"></canvas><span class="orbitHint">拖曳旋轉視角</span></div>`
page(6,`<div class="row widesplit"><div class="example">${turn('optics','可旋轉及分解的相機模型')}<div class="row sliderline" style="margin-top:18px"><span>組裝</span><input type="range" id="spread" aria-label="鏡頭分解幅度" min="0" max="100" value="0"><span>分解</span><button class="action" id="camReset">重設</button></div></div>
${steps([['可執行','照片只記錄一個視角。場景程式可以轉動鏡頭，再畫一張。'],['可分開修改','把鏡筒、環和前鏡片拉開。機身及快門鈕保持原位。'],['可再驗證','有了另一張實拍照，才能檢查新視角是否符合實物。']])}</div>
${last(swap('這台相機是為簡報編寫的模型。單張照片看不見的結構，仍是作者的假設。'))}`)


/* === 03–04 以座標約束繪出兩個可執行場景 === */
function rig(id,follow,scene){
 const dx=78, pastel='#d4dceb', deep='#233958'
 const arm='M0 91V190C0 246 -78 246 -78 190'
 const tagPath='M-39 220V345'
 const hook=`<path d="${arm}" stroke="#0b1b2d" stroke-width="16" fill="none" stroke-linecap="round"/><path d="${arm}" transform="translate(-2 -2)" stroke="#54647d" stroke-width="5" fill="none" stroke-linecap="round"/><circle cy="92" r="14" fill="#223348"/><circle cy="92" r="6" fill="#93a1b6"/>`
 const tag=`<path d="${tagPath}" stroke="#654299" stroke-width="13"/><path d="M-80 343L-55 317H-23L2 343V420H-80Z" fill="url(#pur${id})" stroke="#543282" stroke-width="2"/><circle cx="-39" cy="338" r="7.5" fill="white"/><path d="M-63 373h48m-48 13h29" stroke="#cbb7ed" stroke-width="4"/>`
 const eye=`<ellipse cx="-39" cy="221" rx="12" ry="23" fill="none" stroke="#754ca6" stroke-width="7"/>`
 const arrow=(x,y)=>`<path d="M${x} ${y}h${dx}l-10 -7m10 7l-10 7" fill="none" stroke="#184ec9" stroke-width="3.5" stroke-linejoin="round"/>`
 const sim=scene===4,still=scene===11
 return svg(800,455,`<defs>
 <linearGradient id="steel${id}" x1="0" y1="0" x2="0.2" y2="1"><stop stop-color="#edf2f9"/><stop offset="1" stop-color="${pastel}"/></linearGradient>
 <linearGradient id="pur${id}"><stop stop-color="#8c67c6"/><stop offset="1" stop-color="#664094"/></linearGradient>
 </defs>
 <g transform="translate(0,6)"><path d="M50 48H750V157H50Z" fill="url(#steel${id})" stroke="#92a4be" stroke-width="2"/>
 <path d="M51 157H750V164H51Z" fill="#8a9dbb"/>
 ${[74,726].map(x=>[70,135].map(y=>`<circle cx="${x}" cy="${y}" r="5" fill="#8c9db7"/><path d="M${x-3} ${y}h6" stroke="white"/>`).join('')).join('')}
 ${[439,673].map(x=>`<g transform="translate(${x} 0)">${hook}</g>`).join('')}
 <g transform="translate(205 0)">
 ${sim?`<g ${r(2)} opacity=".55"><path d="${arm}" stroke="#667690" stroke-width="3" stroke-dasharray="5 4" fill="none"/>${follow?'<path d="M-39 220V318M-80 343L-55 317H-23L2 343V420H-80Z" stroke="#667690" stroke-width="2" fill="none" stroke-dasharray="5 4"/>':''}</g>`:''}
 <g class="${follow?'movePart':''}">${tag}</g><g class="movePart">${hook}</g><g class="${follow?'movePart':''}">${eye}</g>
 ${scene===3?`<g ${r(follow?1:2,2)}>
 <path d="${follow?'M-39 295L-39 225':'M-39 295L69 134'}" stroke="white" stroke-width="6" fill="none"/>
 <path d="${follow?'M-39 295L-39 225':'M-39 295L69 134'}" stroke="#184ec9" stroke-width="4" stroke-dasharray="7 5" fill="none"/>
 <circle cx="-39" cy="295" r="6" fill="#184ec9" stroke="white" stroke-width="2"/>
 <circle cx="${follow?-39:69}" cy="${follow?225:134}" r="8" fill="#184ec9" stroke="white" stroke-width="3"/>
 <path d="M-27 295h140" stroke="#184ec9" stroke-width="2"/><text x="125" y="304" fill="#184ec9" font-size="26">${follow?'相對於第一鉤':'相對於背板'}</text></g>`:''}
 ${sim?`<g ${r(2)}>${arrow(0,24)}${follow?arrow(-39,278):'<text x="44" y="309" fill="#684397" font-size="26">位置不變</text>'}</g>`:''}
 </g></g>`,still?'rig shifted':'rig')
}
function pair(scene){
 return `<div class="grid rigs">${[true,false].map((follow,j)=>`<div class="rigcell">
 <div class="riglabel"><span class="mono">${j?'B':'A'}</span><b ${r(scene===3?j+1:0)}>${j?'固定在背板':'跟著掛鉤'}</b></div>
 ${rig(scene+'-'+j,follow,scene)}</div>`).join('')}</div>`
}
page(7,pair(4)+last(swap('兩份程式畫出同一張圖。若只移動第一鉤，紫色物件會怎麼走？',0,0)+swap('A 的紫色物件跟著移動，B 的留在原位。',1,2)+swap('執行程式讓我們看見它假設的關係。現實中是哪一種？',3))+`<button id="replay" title="重播動畫 R" ${r(1)}>↻　重播</button>`)
/* === 06 四種方案 === */
const methods=[
 ['ViperGPT','https://openaccess.thecvf.com/content/ICCV2023/papers/Suris_ViperGPT_Visual_Inference_via_Python_Execution_for_Reasoning_ICCV_2023_paper.pdf','問題的答案','呼叫視覺工具，執行解題步驟。'],
 ['StarVector','https://arxiv.org/abs/2312.11556','可縮放的向量圖','直接產生 SVG 繪圖指令。'],
 ['RefineSVG','https://arxiv.org/abs/2607.27699','修正過的向量圖','渲染初稿，利用差異圖做一次修正。'],
 ['CodingDINO',paper,'可重建場景的程式','跨 2D、3D 和影片多輪嘗試，從結果學習。']]
page(8,`<div class="table"><div class="method headerRow"><span>研究方案</span><span>想得到什麼？</span><span>程式怎麼用？</span></div>${methods.map(([m,url,t,a],j)=>`<div class="method" data-hi="${Math.max(j-1,0)}"><b>${link(url,m)}</b><span>${t}</span><span>${a}</span></div>`).join('')}</div>`+last(swap('「這裡有幾個掛鉤？」和「重畫這組掛鉤」，需要不同的程式。',0,1)+swap('這次畫錯可以重畫。下次遇到新圖，第一稿也會更好嗎？',2)))



/* === 09 From a rotating scene to a real research example === */
page(9,`<div class="grid trio">${['影片原幀','程式重建','編輯後再執行'].map((t,j)=>`<div class="plate">${caption(t,['INPUT','RENDER','EDIT'][j])}<div class="photostack">${fig(51+j,t,'still')}${j?svg(300,169,`<g ${r(1)}><path d="M${j===1?126:99} 71v9m0-4h${j===1?26:78}m0-5v9" stroke="#ffdf51" stroke-width="2.5" fill="none"/></g>`,'layer'):''}</div><p>${['同一時刻，機器人正搬著紙箱。','模型寫出 Three.js 程式，執行後重建場景。','作者把紙箱寬度放大至 3 倍，保留原搬運路徑。'][j]}</p></div>`).join('')}</div>
<div class="loopline"><span>看目標</span><i>→</i><span>產生程式</span><i>→</i><span>渲染</span><i>→</i><span>檢查差異</span><i>→</i><span>修改並再執行</span></div>
${last(swap('作者修改的是場景參數。單幀能核對位置，無法驗證加寬後是否抓得穩。',0,0)+swap('模型如何學會寫第一稿，又如何學會看結果再修改？',1))}`)


/* === 07 監督式微調，區別程式修改與參數更新 === */
const flow=(label,items)=>`<div class="flow"><div class="tag">${label}</div><div class="flowline">${items.map(([top,low],j)=>`${j?'<em>→</em>':''}<div><b>${top}</b><p>${low}</p></div>`).join('')}</div></div>`
page(10,`<div>${flow('01　教師示範',[['看原圖','目標影像'],['寫程式','產生初稿'],['執行工具','渲染圖或錯誤訊息'],['檢查與提交','確認最終版本']])}
<div class="returnFlow" ${r(1)}>${svg(1732,90,'<path class="trace" d="M1440 0V56H644V7m-12 18l12-18 12 18" stroke="#184ec9" stroke-width="3.5" fill="none"/>')}<span>修改程式，再次執行</span></div></div>
<div data-hi="2">${flow('02　學生學習',[['完整示範','最終通過執行與渲染檢查'],['監督式微調','SFT'],['更新模型權重','影響之後的作答']])}</div>
${last(swap('初稿、工具呼叫和失敗後的修正，都能成為訓練示範。',3)+`<div class="sm" ${r(0,2)}>教師　DeepSeek-V4.1-Flash　　　學生　Qwen3.8-27B</div>`)}`,'CodingDINO 怎麼學？先看老師如何改錯')
/* === 08 八條軌跡，同一目標 === */
function attempts(){
 const y=j=>45+j*62
 return svg(920,540,`<rect x="5" y="155" width="185" height="210" fill="#f0f4fa"/>
 <g transform="translate(12 184) scale(.21)">${rigThumbnail()}</g><text x="98" y="335" font-size="26" text-anchor="middle" fill="#22344e">同一張圖</text>
 ${[0,1,2,3,4,5,6,7].map(j=>{
 let c=[0,3,6].includes(j)?'#184ec9':'#97a9c1',h=y(j)
 return `<path d="M190 260 C245 260 245 ${h} 320 ${h}" fill="none" stroke="${c}" stroke-width="2.4"/>
 <text x="330" y="${h+8}" font-size="22" fill="${c}" font-family="mono">0${j+1}</text>
 <g><path d="M380 ${h} H756" stroke="${c}" stroke-width="2"/>
 ${Array.from({length:[3,2,3,4,2,3,4,2][j]},(_,k)=>`<circle cx="${399+k*89}" cy="${h}" r="8" fill="white" stroke="${c}" stroke-width="3"/>`).join('')}
 <path d="M744 ${h-8}l12 8 -12 8" stroke="${c}" stroke-width="2" fill="none"/></g>
 <g ${r(2)}><text x="786" y="${h+8}" fill="${j===3?'#ad4a17':c}" font-size="25">${j===3?'無效  0':['0.84','0.37','0.55','0','0.61','0.46','0.81','0.52'][j]}</text></g>`}).join('')}`)
}
function rigThumbnail(){return `<rect x="74" y="32" width="651" height="160" fill="#c4d1e2"/><path d="M166 210v188" stroke="#7653a3" stroke-width="45"/>${[205,439,673].map(x=>`<path d="M${x} 80v103c0 55 -78 55 -78 0" fill="none" stroke="#162840" stroke-width="23" stroke-linecap="round"/>`).join('')}`}
page(11,`<div class="row" style="gap:75px"><div style="width:900px">${attempts()}<div class="sm">每列是一次嘗試，圓點代表多輪操作。分數為教學假設。</div></div>
<div style="flex:1">${[['01','看執行結果，修正程式','過程中的圖片與錯誤訊息，幫助模型決定下一步。'],['02','依最終提交評分','無效提交得零分。有效提交比較外觀，Three.js 和 Blender 另比相對深度。'],['03','同題比較，更新權重','強化學習（RL）讓模型更傾向採取相對成功的做法。']].map(([n,k,v],j)=>`<div class="rule" data-hi="${j+1}"><b><em class="mono">${n}</em>　${k}</b><p>${v}</p></div>`).join('')}</div></div>`)

/* === 12 Isolate training stage === */
page(12,`<div class="between chartintro"><div><span class="tag">3DHarnessBench　 /　 SigLIP2 ↑</span><p class="sm">從四個匹配視角比較外觀相似度。越高越好。</p></div><div class="flag">固定重建任務，對照訓練階段</div></div>
<div class="bars training"><div class="bargrid">${[0,1,2,3,4,5].map(v=>`<div><span>${(v*.2).toFixed(1)}</span></div>`).join('')}</div>
${[['Qwen3.8-27B','基礎模型','0.436','#8c9eb8'],['CodingDINO-Base','加上執行與修改工具','0.450','#758fac'],['CodingDINO-SFT','再學教師操作過程','0.449','#627ca7'],['CodingDINO','再用重建回饋做 RL','0.887','#184ec9']].map(([m,t,v,c],j)=>`<div class="barrow" data-hi="${Math.max(j-1,0)}"><div><b>${m}</b><p>${t}</p></div><div class="bararea"><div class="bar" style="width:${Number(v)*100}%;background:${c}"><strong class="mono">${v}</strong></div></div></div>`).join('')}</div>
${last(swap('給基礎模型執行環境，分數從 0.436 到 0.450。',0,0)+swap('在這項 3D 指標上，監督式微調的分數和只給工具幾乎相同。',1,1)+swap('最大的差距出現在 RL 階段。這項分數衡量外觀，不能當成尺寸精度。',2))}`)
/* === 13 Same weights and two benchmarks === */
function bars(title,unit,a,b,desc){
 return `<div class="twobar"><div class="between"><b>${title}</b><span class="sm">${unit} ↑</span></div>${[[a,'只寫一次'],[b,'允許修正']].map(([n,label],j)=>`<div class="minibar"><span>${label}</span><div><i style="width:${Number(n)*100}%;background:${j?'#184ec9':'#8196b4'}"></i></div><b class="mono">${n}</b></div>`).join('')}<p>${desc}</p></div>`}
page(13,`<div class="row" style="gap:90px"><div class="dual">${bars('3D 外觀相似度','SigLIP2','0.866','0.887','3DHarnessBench　·　兩種推論方式相差 0.021。')}${bars('圖形輪廓吻合度','Edge F1','0.341','0.510','DrawAI-Bench　·　修正後增加 0.169。')}</div>
<div class="stat" style="flex:1"><div class="tag">6 組評測　 /　 12 項主要指標</div><strong>85.4<span>%</span></strong><h3>單次生成的平均保留率</h3><p>同一組模型權重，分別用單次生成及多輪修改。每個指標先取兩者比值，再算平均。</p><div class="sm">這個百分比不能當作任務成功率。</div></div></div>
${last(swap('一次寫完仍會執行程式來評分，但模型交卷前看不到渲染結果。',0,0)+swap('能不能省下多輪修改，取決於在乎的是整體外觀還是精細輪廓。',1,1)+swap('如果評分標準選錯了，分數再高，結果會更好嗎？',2))}`)
/* === 14 Engineering validation === */
page(14,`<div class="row widesplit"><div class="example">${turn('coupe','自製汽車和示意流線')}<div class="between" style="margin-top:18px"><span class="sm">車頭在左，流線僅用來指出氣流路徑。</span><button class="action" id="profile">回到側視</button></div></div><div class="detailCar">
<div class="tag">MAZDA × OPENAI　 /　 局部模擬</div><div class="metric">−12.8%</div><h3>車頭壓力虧損降低</h3><p>OpenFOAM 模擬車頭。約 24 小時內測試數十種面板設計，選出局部表現較佳的版本。</p>
<div class="stack verdict"><div ${r(0,0)}><div class="tag">換成整車模擬</div><h3>整體風阻會怎麼變？</h3><p>把評估範圍從前端，擴大到車側與車尾。</p></div>
<div ${r(1)}><div class="tag">STAR-CCM+　 /　 整車模擬</div><h3 style="color:#b03516">整車總風阻反而上升</h3><p>氣流沿兩側繞向後方，擾動車尾尾流。後方增加的阻力超過前方的改善。</p></div></div></div></div>
${last(swap('局部指標回答的是車頭表現。真正的設計目標是整車風阻。',0,1)+swap('同樣的風險也存在於影像重建。整張圖很像，關鍵位置仍然可能量錯。',2))}`)

page(15,`<div class="row lab15">
<div class="fig15"><div class="between"><b>同一高度的橫向寬度</b><span class="sm">拖動藍線或滑桿</span></div>
<canvas id="cross" width="988" height="495" aria-label="兩張合成截面與量測線"></canvas>
<div class="row sliderline"><span>頂部</span><input id="depth15" aria-label="量測深度" type="range" min="0" max="100" value="50"><span>底部</span><button class="action" id="reset15">重設</button></div></div>
<div class="report15"><div class="between"><b>寬度隨深度的變化</b><span class="sm">單位 px</span></div><div id="plot15"></div><div class="between meter15"></div>
<div class="read15"><b>右邊界定位誤差　<span id="biasVal"></span></b><div class="row sliderline"><span>−4</span><input id="bias15" aria-label="樣品 A 右邊界偏移像素" type="range" min="-4" max="4" value="0"><span>+4</span></div><div id="answer15"></div></div>
</div></div>`+last(swap('量測工程師看指定位置，整合工程師比對整條曲線。兩個樣品的中段一樣寬，底部呢？',0,0)+swap('試著移動右邊界。兩個像素就能改變判讀，驗收時要先定義界面與容許誤差。',1)))
const depth15=$('#depth15'),bias15=$('#bias15'),cross=$('#cross')
function width15(d,j){let t=(d-50)/50;return 40+(j?7*t+1.8*Math.sin(t*Math.PI):1.2*t-3.6*t*t)}
const texture=document.createElement('canvas')
texture.width=cross.width;texture.height=cross.height
{
 const c=texture.getContext('2d'),m=c.createImageData(988,495)
 let seed=97
 for(let y=0;y<495;y++)for(let x=0;x<988;x++){
 const j=+(x>493),d=100*(y-57)/401,dx=Math.abs(x-244-j*500),dist=dx-width15(d,j)*3.7
 seed=seed*16807%2147483647
 let v=(dist>0?91:202)+28*(seed/2147483647-.5)+7*Math.sin(y*.01+x*.02)+3*Math.sin(x*1.73+y*.03)-52*Math.exp(-dist*dist/14)
 const i=(y*988+x)*4;m.data.set([v,v+2,v+5,255],i)
 }
 c.putImageData(m,0,0)
}
function measure15(){
 const d=+depth15.value,bias=+bias15.value,c=cross.getContext('2d'),y=57+4.01*d
 const cols=['#194fbb','#ab4815'],a=width15(d,0),b=width15(d,1)
 c.drawImage(texture,0,0)
 c.fillStyle='#fff';c.fillRect(488,0,12,495);c.fillRect(0,0,988,47)
 for(let j=0;j<2;j++){
 const x=244+500*j,r=width15(d,j)*3.7,xr=x+r,xe=xr+(j?0:bias*7.4)
 c.font='600 25px tc, sans-serif';c.fillStyle=cols[j];c.textAlign='center';c.fillText('樣品 '+(j?'B':'A')+'   ·   '+width15(d,j).toFixed(1)+' px',x,31)
 c.fillStyle='#083889';c.fillRect(x-r,y-2,2*r,4)
 for(let l of [x-r,xr]){c.fillRect(l-2,y-27,4,54);c.beginPath();c.arc(l,y,7,0,Math.PI*2);c.fill()}
 if(!j&&bias){c.fillStyle='#db4c09';c.fillRect(xe-3,y-33,6,66)}
 c.fillStyle='#103567';c.fillRect(x-63,y+(d<20?12:-51),126,39);c.fillStyle='#fff';c.font='22px tc,sans-serif';c.fillText('深度 '+d+'%',x,y+(d<20?40:-23))
 }
 const X=d=>60+5.8*d,Y=v=>205-9*(v-30)
 $('#plot15').innerHTML=svg(700,270,`<g font-size="21" font-family="mono,tc" fill="#536580">
 ${[30,35,40,45,50].map(v=>`<path d="M60 ${Y(v)}h580" stroke="#ccd6df"/><text x="15" y="${Y(v)+7}">${v}</text>`).join('')}
 ${[0,25,50,75,100].map(v=>`<text x="${X(v)}" y="240" text-anchor="middle">${v}%</text>`).join('')}
 <path d="M${X(d)} 25v180" stroke="#39485e" stroke-dasharray="5 5" stroke-width="2"/>
 ${[0,1].map(j=>`<polyline stroke="${cols[j]}" stroke-width="5" fill="none" points="${Array.from({length:101},(_,i)=>X(i)+','+Y(width15(i,j))).join(' ')}"/><circle cx="${X(d)}" cy="${Y(width15(d,j))}" r="${j?5:9}" fill="${cols[j]}"/>`).join('')}</g>`)
 $('.meter15').innerHTML=`<b style="color:${cols[0]}">A　${a.toFixed(1)}</b><b style="color:${cols[1]}">B　${b.toFixed(1)}</b><span>差距　${Math.abs(b-a).toFixed(1)} px</span>`
 $('#biasVal').textContent=(bias>0?'+':'')+bias+' px'
 $('#answer15').innerHTML=`樣品 A　${a.toFixed(1)} → ${(a+bias).toFixed(1)} px　偏差 <strong>${(bias/a*100).toFixed(1)}%</strong>`
}
depth15.oninput=bias15.oninput=measure15
$('#reset15').onclick=()=>{depth15.value=50;bias15.value=0;measure15()}
function sample15(e){const box=cross.getBoundingClientRect();depth15.value=Math.round(((e.clientY-box.top)*495/box.height-57)/4.01);measure15()}
cross.onpointerdown=e=>{cross.setPointerCapture(e.pointerId);sample15(e)}
cross.onpointermove=e=>{if(cross.hasPointerCapture(e.pointerId))sample15(e)}


/* === 16 Discussion === */
page(16,`<div class="compare"><div class="comparow headerRow"><div>我們想問的問題</div><div>可用的參考</div><div>怎麼驗證？</div><div>需要注意</div></div>
${[['重建像不像？','原始影像','固定視角，對照渲染與原圖。','遮擋處仍有歧義'],['找對結構了嗎？','Obj 標註','核對物件位置與類別，檢查漏檢和錯配。','取決於標註格式'],['邊界落在哪裡？','Seg 標註','在指定界面計算邊界偏差，檢查局部誤差。','人工標註也有差異'],['寬度能交付嗎？','工程師複測值','約定方向、比例尺與容許誤差，獨立驗收。','需另備複測基準']].map((v,j)=>`<div class="comparow" data-hi="${j===0?0:j===3?2:1}">${v.map(x=>`<div>${x}</div>`).join('')}</div>`).join('')}</div>
<div class="closebox"><div class="tag">討論　 /　 TEST BENCH</div><h3>哪一個工程問題，我們已經有足夠證據可以判斷對錯？</h3><p>部分歷史圖有 Seg、Obj，新圖只給影像。保留獨立樣品做驗收，避免用同一批標註打分又驗收。</p></div>`)


/* === 備查 A–C，僅由目錄或快捷鍵開啟 === */
const table=(rows,cls='')=>`<div class="table ${cls}">${rows.map((row,j)=>`<div class="tr ${j?'':'headerRow'}">${row.map(v=>`<div>${v}</div>`).join('')}</div>`).join('')}</div>`
page(17,table([['過程','在 SFT 中的用途'],['原圖與任務要求','提供上下文'],['老師產生程式、呼叫工具','學習老師的動作'],['執行錯誤或中間渲染圖','作為下一個動作的依據'],['檢查、修改與提交','學習如何修正與結束'],['最終版本通過執行與渲染檢查','符合論文明列的示範篩選條件']],'two')+last(swap('教師　DeepSeek-V4.1-Flash　　　學生　Qwen3.8-27B',0,0)+swap('程式能完整渲染，仍可能畫錯幾何細節。',1)))
page(18,`<div class="tag">GRPO　 /　 Group Relative Policy Optimization</div>
${flow('同一題',[['8 條軌跡','各自可有多輪操作'],['8 個分數','無效提交得 0 分'],['組內比較','和其餘 7 次的平均比較'],['更新權重','限制每次更新幅度']])}
<div style="border-top:1px solid var(--line);padding:35px 0 0" ${r(1)}><h3 style="font-size:40px">相對優勢 ≈（本次分數 − 其餘七次平均）÷ 組內標準差</h3><p style="margin-top:26px">整條軌跡共享一個相對評價，無法據此精確判斷是哪一次修改立了功。</p><p style="margin-top:20px" class="sm">實作在分母另加穩定項，並將相對優勢套用到各輪由模型產生的 token。</p></div>`)
page(19,`<div class="sm">從相同的 SFT 權重出發，重新訓練 RL 階段。兩組都使用 DINOv2 與 DINOv3。</div>`+table([
['評測與指標','外觀','外觀＋相對深度','觀察結果'],['3D · SigLIP2 ↑','0.879','0.882','外觀分數略升'],['3D · Betti L1 mean ↓','12.930','7.034','拓撲誤差降約 45.6%'],['3D · Chamfer mean ↓','0.021','0.023','幾何距離略增'],['CC-HARD · TreeBLEU ↑','0.433','0.354','網頁結構分數下降']],'four')+last(swap('3D 指 3DHarnessBench。只有 Three.js 與 Blender 直接加入相對深度回饋。',0,0)+swap('連通性、幾何精度與物件依附，需要分開驗證。',1)))




/* === Live rendering and offline fallbacks === */
let lib,dragging=false,view={},seekTimer,refPixels,searching=false
const cTarget=$('#target'),cCand=$('#candidate'),cHeat=$('#heat')
function updateGain(){
 const n=Number($('#shift').value)
 if(!refPixels)return
 let ctx=cCand.getContext('2d',{willReadFrequently:true})
 if(lib)ctx.drawImage(lib.render('desk',672,434,{yaw:.24,pitch:.57,shift:.08*n}),0,0)
 else ctx.drawImage(bookFrames[n],0,0)
 const p=ctx.getImageData(0,0,672,434).data
 let sum=0,out=cHeat.getContext('2d'),m=out.createImageData(672,434)
 for(let i=0;i<p.length;i+=4){
 let err=(Math.abs(p[i]-refPixels[i])+Math.abs(p[i+1]-refPixels[i+1])+Math.abs(p[i+2]-refPixels[i+2]))/3
 sum+=err
 let v=Math.min(err/98,1)
 m.data[i]=15+240*v;m.data[i+1]=33+157*v;m.data[i+2]=57-28*v;m.data[i+3]=255
 }
 out.putImageData(m,0,0)
 const value=sum/(672*434)
 $('#mae').textContent=value.toFixed(3)
 $('#shift').setAttribute('aria-valuetext',`位置 ${n}，誤差 ${value.toFixed(3)}`)
 return value
}
const frameGroup=(stem,n)=>Array.from({length:n},(_,j)=>{let a=new Image();a.src=media[stem+j];return a})
const bookFrames=frameGroup('book',11),lensFrames=frameGroup('lens',9),carFrame=new Image();carFrame.src=media.car2
function getLib(){
 if(lib===undefined){
 try{lib=studioLib(THREE)}catch(e){lib=null;$$('.orbitHint').forEach(el=>el.textContent='預先渲染圖版');$('#profile').hidden=true}
 }
 return lib
}
function matchStart(){
 let t=cTarget.getContext('2d',{willReadFrequently:true})
 if(getLib())t.drawImage(lib.render('desk',672,434,{yaw:.24,pitch:.57,shift:0}),0,0)
 else t.drawImage(bookFrames[0],0,0)
 refPixels=t.getImageData(0,0,672,434).data;updateGain()
}
function cancelSearch(){clearInterval(seekTimer);searching=false;$('#seek').textContent='搜尋最佳位置'}
function search(){
 cancelSearch();if(!refPixels)matchStart()
 let best=Infinity,pos=0,k=10;searching=true
 seekTimer=setInterval(()=>{
 $('#shift').value=k
 let error=updateGain()
 if(error<best){best=error;pos=k}
 $('#seek').textContent='評估中　'+(11-k)+' / 11'
 if(--k<0){cancelSearch();$('#shift').value=pos;updateGain();$('#seek').textContent='再次搜尋'}
 },130)
}
$('#seek').onclick=search
$('#shift').oninput=()=>{cancelSearch();updateGain()}
for(const b of $$('.judge'))b.onclick=()=>{show(3,1);$$('.judge').forEach(el=>el.classList.toggle('chosen',el===b));b.textContent=b.dataset.choice==='1'?'A 偏右，試著看 B':'B 更接近原位 ✓'}
function draw(id){
 let c=$('#'+id+' canvas'),cam=id==='optics'
 const ctx=c.getContext('2d')
 if(getLib()){
 const opts={...view[id],stream:!cam&&step>=1,spread:cam?Number($('#spread').value)/100:0}
 ctx.drawImage(lib.render(cam?'camera':'car',1024,640,opts),0,0)
 }else ctx.drawImage(cam?lensFrames[Math.round(Number($('#spread').value)*.08)]:carFrame,0,0,1024,640)
}
function resetView(id){
 view[id]=id==='coupe'?{yaw:-.12,pitch:.17}:{yaw:.96,pitch:.34}
 draw(id)
}
for(let id of ['optics','coupe']){
 const el=$('#'+id)
 let last,raf=0
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY];dragging=true}
 el.onpointermove=e=>{
 if(!el.hasPointerCapture(e.pointerId)||!last||!lib)return
 const v=view[id],px=el.getBoundingClientRect().width
 v.yaw-=(e.clientX-last[0])*4.8/px;v.pitch=Math.max(.11,Math.min(1.24,v.pitch+(e.clientY-last[1])*3.2/px))
 last=[e.clientX,e.clientY];if(!raf)raf=requestAnimationFrame(()=>{draw(id);raf=0})
 }
 el.onlostpointercapture=()=>{last=null;dragging=false}
}
$('#spread').oninput=()=>draw('optics')
$('#camReset').onclick=()=>{$('#spread').value=0;resetView('optics')}
$('#profile').onclick=()=>resetView('coupe')
function playFilms(reset=true){
 $$('.opening video').forEach(v=>{if(reset)v.currentTime=0;v.muted=true;v.play().catch(()=>{})})
}
$('#introReplay').onclick=()=>playFilms()
$$('.opening video').forEach(v=>v.onclick=()=>{if(v.paused)v.play();else v.pause()})
function updateMedia(i,n,old,prevStep){
 $$('.slide.active [data-hi]').forEach(el=>el.classList.toggle('lit',+el.dataset.hi===n))
 if(i===0&&old!==0)playFilms()
 if(i!==0)$$('.opening video').forEach(v=>v.pause())
 if(i!==4)cancelSearch()
 if(i===3&&!n)$$('.judge').forEach(b=>{b.textContent='選 '+(b.dataset.choice==='1'?'A':'B');b.classList.remove('chosen')})
 if(i===4){
 if(old!==4||n===0){cancelSearch();$('#shift').value=10;matchStart()}
 if(n===1)search()
 }
 if(i===5){
 $('#spread').value=[0,78,100][n]
 if(old!==5||!view.optics)resetView('optics')
 else draw('optics')
 }
 if(i===6)animateHooks(n>0,old!==6&&n>0)
 if(old===6&&i!==6)animateHooks(false,true)
 if(i===13){if(n===0||old!==13){view.coupe={yaw:n===0?-.69:-.12,pitch:n===0?.3:.17}}
 if(n===1)view.coupe={yaw:-.12,pitch:.17}
 draw('coupe')}
}



/* === 導覽控制、進度與目錄 === */
const icon=d=>svg(24,24,`<path d="${d}"/>`)
const btn=(id,txt,d)=>`<button id="${id}" aria-label="${txt}" title="${txt}">${icon(d)}</button>`
stage.insertAdjacentHTML('beforeend',`<div id="progress"></div><nav>
${btn('notes','講者視窗 P','M4 3h16v18H4zM8 8h8M8 12h8M8 16h4')}
${btn('full','全螢幕 F','M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5')}
${btn('contents','目錄與快捷鍵 O','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')}
<div id="dots"></div>
${btn('prev','上一步 ←','M15 5l-7 7 7 7')}
<button id="count" title="開啟目錄"></button>
${btn('next','下一步 →','M9 5l7 7-7 7')}</nav>
<div hidden id="menu"><div class="between"><h3>簡報目錄</h3><button id="closemenu">關閉　×</button></div><div id="menuGrid">${deck.map((s,i)=>`<button><em>${num(i)}</em>${s.title}</button>`).join('')}</div><div class="sm">← →　逐步播放　　 Page Up / Down　換頁　　 F　全螢幕　　 N 備註　 P 講者　 T 歸零　 O 目錄　 Q 問答　 B 跳回　 L 游標　 R 重播　 E 編輯</div></div>
<button id="edit" title="編輯文字 E">編輯</button><div id="tip" hidden></div>`)
const pages=$$('.slide'),menu=$('#menu')
let resumeAt=[15,2],index=-1,step=0,notesWin,editing=false,timer,hoverTimer
function flash(t){clearTimeout(timer);$('#tip').hidden=false;$('#tip').textContent=t;timer=setTimeout(()=>$('#tip').hidden=true,2600)}
function fit(){const k=Math.min(innerWidth/1920,innerHeight/1080);stage.style.transform=`translate(${(innerWidth-1920*k)/2}px,${(innerHeight-1080*k)/2}px) scale(${k})`}
addEventListener('resize',fit);fit()
function reveal(el,n){el.querySelectorAll('[data-from]').forEach(x=>x.classList.toggle('on',n>=+x.dataset.from&&n<=+x.dataset.to))}
function show(i,n=0){
 if(i<0||i>=deck.length)return
 if(i!==index&&document.activeElement?.type==="range")document.activeElement.blur()
 if(editing)toggleEdit()
 menu.hidden=true
 let old=index,prevStep=step;if(old<16&&i>=16)resumeAt=[old,prevStep];index=i;step=Math.max(0,Math.min(n,deck[i].max))
 pages.forEach((p,j)=>{p.classList.toggle('active',j===i);p.inert=j!==i;p.setAttribute('aria-hidden',i!==j)})
 reveal(pages[i],step)
 updateMedia(i,step,old,prevStep)
 inlineText()
 if(i===14){if(n!==prevStep||i!==old){depth15.value=50;bias15.value=n?2:0}measure15()}
 $('#count').innerHTML=`${i<16?num(i)+' <small>/ 16</small>':'備查 '+num(i)}`
 $('#dots').innerHTML=Array.from({length:deck[i].max+1},(_,j)=>`<button class="${j<=step?'past':''} ${j===step?'now':''}" aria-label="第 ${j+1} 步"></button>`).join('')
 $$('#dots button').forEach((el,j)=>el.onclick=()=>show(i,j))
 $('#prev').disabled=i===0&&!step;$('#next').disabled=(i===15||i===18)&&step===deck[i].max
 $('#progress').style.width=(i<16?(i+(step+1)/(deck[i].max+1))*100/16:(i-16+(step+1)/(deck[i].max+1))*100/3)+'%'
 $$('#menuGrid button').forEach((el,j)=>el.classList.toggle('selected',i===j))
 updateNotes()
}
function animateHooks(moved,instant=false){
 let p=pages[6]
 if(instant)p.classList.add('reset')
 p.querySelectorAll('.rig').forEach(el=>el.classList.toggle('shifted',moved))
 if(instant){void p.getBoundingClientRect();p.classList.remove('reset')}
}
function replay(){
 if(index!==6||editing)return
 show(6,0)
 animateHooks(false,true)
 requestAnimationFrame(()=>{if(index===6)show(6,1)})
}
$('#replay').onclick=replay
function move(d){
 const n=step+d
 if(n<0){if(index===16)show(...resumeAt);else if(index)show(index-1,deck[index-1].max)}
 else if(n>deck[index].max){if(index!==15)show(index+1)}
 else show(index,n)
}
function toggleMenu(){if(editing)toggleEdit();menu.hidden=!menu.hidden}
$('#menuGrid').querySelectorAll('button').forEach((el,i)=>el.onclick=()=>jumpTo(i))
$('#next').onclick=()=>move(1);$('#prev').onclick=()=>move(-1)
$('#contents').onclick=$('#closemenu').onclick=$('#count').onclick=toggleMenu
$('#full').onclick=async()=>{try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
 else document.documentElement.webkitRequestFullscreen()
}catch(err){console.error(err.message);flash('請使用瀏覽器的全螢幕功能')}}
/* === 獨立講者視窗，讀取逐幕備稿 === */
function updateNotes(){
 if(!notesWin||notesWin.closed)return
 let doc=notesWin.document,s=deck[index],changed=doc.body.dataset.i!==String(index)
 doc.querySelector('#pos').textContent=`${index<16?num(index)+' / 16':'備查 '+num(index)}　·　第 ${step+1} / ${s.max+1} 步　${s.time}`
 if(changed){
 doc.body.dataset.i=index;doc.querySelector('h1').textContent=deck[index].title
 doc.querySelector('article').innerHTML='<p>'+s.notes+'</p>'
 doc.querySelector('small').textContent=index===15?'主講結束　｜　1 教師示範　 2 GRPO　 3 深度回饋':index>=16?'備查　｜　Esc 回到剛才那一幕':'下一幕　'+deck[index+1].title
 doc.documentElement.scrollTop=0
 }
 let target
 for(const p of doc.querySelectorAll('article p')){
 let highlight=step?p.textContent.startsWith('→ '+step):p.textContent.startsWith('進場')
 p.classList.toggle('hi',highlight);if(highlight)target=p
 }
 if(target&&(target.getBoundingClientRect().bottom>notesWin.innerHeight-95||target.getBoundingClientRect().top<95))target.scrollIntoView({block:'center'})
}
$('#notes').onclick=()=>{
 notesWin=window.open('','CodingDINOSpeakerV3','popup,width=880,height=880')
 if(!notesWin){flash('請允許這個檔案開啟講者視窗');return}
 let doc=notesWin.document
 doc.open();doc.write(`<!doctype html><html lang="zh-Hant"><title>講者提示 · CodingDINO</title><style>body{font:19px/1.6 sans-serif;color:#142238;margin:0 28px 110px}header{position:sticky;top:0;padding:17px 0;background:white;border-bottom:2px solid;display:flex;align-items:center;gap:12px}button{font:inherit;padding:4px 16px}#pos{margin-right:auto;color:#1647bf}h1{font-size:27px}p{padding:6px 10px;margin:10px 0}b,a{color:#184ec9}.hi{background:#fff2c5}small{position:fixed;bottom:0;left:0;right:0;padding:14px 24px;background:#132438;color:white}</style><header><b id="pos"></b><b id="clock" title="按 T 歸零">00:00</b><button>← 上一步</button><button>下一步 →</button></header><h1></h1><article></article><small></small></html>`);doc.close()
 doc.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>move(i?1:-1))
 doc.onkeydown=e=>{if(e.key==='t'){startTime=Date.now();tick();return}if(e.key==='b'){backTo();return}if(['1','2','3'].includes(e.key)){jumpTo(15+Number(e.key));return}if(e.key==='Escape'&&index>=16){show(...resumeAt);return}if(e.key.toLowerCase()==='r'){replay();return}if(['ArrowLeft','ArrowRight',' '].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}}
 tick();updateNotes();notesWin.focus()
}


/* === 本機文字編輯與另存單檔 === */
const overrides={} /*USER_EDITS*/
const edit=$('#edit')
const fields=pages.flatMap(el=>[...el.querySelectorAll('h2,h3,.label,.note,.detail,.tag,p,b,small,.method>span,.tr>div,.qline>div:last-of-type,.under,.kicker')].filter(e=>!e.querySelector('a,svg,img,div,b,span,em')&&!e.id&&!e.closest('svg')&&e.textContent.trim()))
for(const k in overrides)if(fields[k])fields[k].textContent=overrides[k]
function toggleEdit(){
 editing=!editing;stage.classList.toggle('editing',editing)
 fields.forEach(el=>{if(editing&&pages[index].contains(el))el.setAttribute('contenteditable','plaintext-only');else el.removeAttribute('contenteditable')})
 edit.textContent=editing?'完成編輯':'編輯'
 if(editing)flash('點選虛線文字修改，⌘ / Ctrl + S 另存，Esc 結束')
}
fields.forEach((el,k)=>el.addEventListener('input',()=>overrides[k]=el.textContent))
edit.onclick=toggleEdit
function save(){
 let script=document.scripts[1].textContent.replace(/const overrides=.*?USER_EDITS\*\//,()=> 'const overrides='+JSON.stringify(overrides).replaceAll('<','\\u003c')+' /*USER_EDITS*/')
 const copy=document.documentElement.cloneNode(true)
 copy.querySelector('#stage').innerHTML='';copy.querySelector('#stage').removeAttribute('style');copy.querySelector('#stage').className='deck-stage'
 copy.querySelectorAll('script')[1].textContent=script
 let u=URL.createObjectURL(new Blob(['<!doctype html>'+copy.outerHTML],{type:'text/html;charset=utf-8'})),a=document.createElement('a')
 a.href=u;a.download='CodingDINO_v3_edited.html';a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)
}
addEventListener('mousemove',e=>{const box=stage.getBoundingClientRect();if(e.target===edit||e.clientX-box.left<65&&e.clientY-box.top<50){clearTimeout(hoverTimer);hoverTimer=null;edit.classList.add('show')}else if(edit.classList.contains('show')&&!hoverTimer)hoverTimer=setTimeout(()=>{edit.classList.remove('show');hoverTimer=null},400)})
/* === 鍵盤、觸控與列印 === */
addEventListener('keydown',e=>{
 let k=e.key.toLowerCase()
 if(e.ctrlKey||e.metaKey){if(k==='s'){e.preventDefault();save()}return}
 if(editing){if(k==='escape'||k==='e'&&!e.target.isContentEditable)toggleEdit();return}
 if(extraKeys(e,k)){e.preventDefault();return}
 if(k==='m'||k==='escape'&&!menu.hidden){toggleMenu();return}
 if(!menu.hidden)return
 if(e.target.type==='range'&&['arrowleft','arrowright','home','end'].includes(k))return
 if(k==='r'&&index===0){playFilms();return}
 if('123'.includes(k)&&k.length===1&&!e.altKey){jumpTo(15+Number(k));e.preventDefault();return}
 if(k==='escape'&&index>=16){while(historyJumps.length&&historyJumps.at(-1)[0]>=16)historyJumps.pop();if(historyJumps.length)historyJumps.pop();show(...resumeAt);return}
 if(k==='r'&&index===6){replay();return}
 if(k==='arrowright'||k===' '||k==='arrowdown')move(1)
 else if(k==='arrowleft'||k==='arrowup')move(-1)
 else if(k==='pagedown'){if(index!==15)show(index+1)}
 else if(k==='pageup'){if(index===16)show(...resumeAt);else show(index-1)}
 else if(k==='home')show(0)
 else if(k==='end')show(15,2)
 else if(k==='f')$('#full').click()
 else if(k==='p')$('#notes').click()
 else if(k==='e')toggleEdit()
 else return
 e.preventDefault()
})
let touch
stage.addEventListener('touchstart',e=>{touch=editing||!menu.hidden||e.target.closest('button,a,input,.turn,video,#cross,#qa,#inline')?null:e.touches[0].clientX},{passive:true})
stage.addEventListener('touchend',e=>{if(touch==null)return;let dx=e.changedTouches[0].clientX-touch;if(Math.abs(dx)>45)move(dx<0?1:-1);touch=null})
addEventListener('beforeprint',()=>{measure15();matchStart();resetView("optics");resetView("coupe");pages.forEach((p,j)=>reveal(p,deck[j].max));animateHooks(true,true)})
addEventListener('afterprint',()=>{animateHooks(false,true);show(index,step)})

const chapters=[['共同問題',0],['影像理解',2],['可執行表示',5],['後訓練',8],['驗證與應用',13],['備查',16]]
const insights=[
['只改寫法、造型或場景，怎麼知道哪一版更好？先看三種工作各自留下了什麼證據。','三個案例用同一套訓練嗎？','這裡只比較驗收方式。程式可以跑測試，車身可以跑模擬，場景可以渲染。三者的指標、資料和訓練方法各不相同。'],
['想像要做出同一道菜。食譜可以有很多種，端上桌以後，仍能比較味道、口感和份量。','沒有標準答案能怎麼給分？','找出每個答案都能產生的可觀察結果，固定比較條件，再挑一個能區分好壞的指標。看不到的部分要另設測試。'],
['辨認出五件物品，離「照原樣擺回去」還缺距離、朝向、前後順序，以及被遮住的形狀。','有物件框和遮罩還缺什麼？','物件框提供範圍，遮罩提供可見輪廓。兩者都無法單獨決定背面幾何，或一個零件如何依附在另一個零件上。'],
['先當一次評審。固定相機、物件與光照，只讓橘色筆記本和上面的筆一起平移。','比較兩份答案會比標註容易嗎？','這個受控案例只改一個參數，觀眾能從局部位置判別。換成材質、視角和光源一起改變，就需要更仔細的評分方法。'],
['把候選程式畫成圖，原圖就能提供比較基準。試著讓右側的亮區消失，看看分數怎麼變。','為什麼不直接用像素差訓練？','亮度、相機位置和陰影都會影響像素差。這裡只示範如何產生訊號。論文比較視覺特徵，部分任務另加入相對深度。'],
['就像拿到組裝圖，能指出零件、控制位移，也能從另一個角度檢查裝配是否合理。','照片能還原相機內部嗎？','這個模型是手工建立的假設。換視角能產生另一個可檢查的預測，還需要其他照片或裝配資料核對。'],
['同一張靜止畫面可以符合兩套規則。讓第一個掛鉤往右移，兩套規則會預測同一件事嗎？','重畫得完全一樣，能證明依附關係嗎？','吊牌可以跟掛鉤定位，也可以固定在背板。靜止時兩種解釋相容，移動掛鉤後才有不同預測，仍須和真實移動比對。'],
['先看要拿到什麼。回答數量、交一張向量圖、交一份能修改的場景，各自適合不同的做法。','只要數量也該重建整個場景嗎？','先試直接辨識或工具式問答。需要跨視角、局部修改或多次查詢時，才有理由評估建立可執行場景的成本。'],
['CodingDINO 從圖片或影片產生可執行的程式，再看渲染結果修改。點圖放大，觀察論文圖 9b 的搬運場景。','紙箱變寬三倍，為什麼還有疑問？','修改參數後仍能沿路徑搬運，展示了場景可以編輯。抓握力、碰撞和負載要交給其他實驗檢查。'],
['先把老師從初稿到交卷的過程留下來。學生能模仿的不只最後一稿，也包括遇到錯誤時怎麼做。','執行錯誤也要教給模型嗎？','錯誤訊息是工具回傳的上下文。模型學的是老師看完錯誤後採取的行動，例如改程式、重跑和提交。'],
['像同一題交八份答卷。中途可以查錯、改稿，最後用交卷結果給分，再比較同一題的八次表現。','模型每改一次就能得到獎勵嗎？','中間圖像和錯誤訊息能指引下一步，訓練獎勵依最終提交計算。一次嘗試可含多輪工具操作。'],
['每次固定一個指標，依序比較工具、教師示範和強化學習。切換到 2D 輪廓，進步最多的階段會改變嗎？','SFT 幾乎持平，可以跳過嗎？','表中的 RL 從 SFT 權重開始。這組比較沒有提供跳過 SFT 再做相同 RL 的對照，無法回答能否省略。'],
['這次固定模型權重，只改交卷規則。一次寫完和看過結果再修改，在哪些任務上差得最多？','85.4% 是一次就成功的比例嗎？','它是論文在六組評測、十二個主要指標上的平均保留率。要估算特定任務成功率，還要另訂通過門檻並計數。'],
['回到開場的車身設計。先根據車頭模擬做個預測，再看整車模擬如何檢查同一個設計。','車頭數字改善，整車為什麼變差？','局部評分沒有涵蓋車尾的變化。整車模擬顯示後方增加的阻力超過前方收益，必須把評估範圍對準設計目標。'],
['把截面高度正規化為 0–100%。先比較 A、B 的真實設計輪廓，再故意把 A 的右邊界標偏。','為什麼跨樣品不能只量中點？','這兩條合成曲線在中點相交，兩端卻不同。比較實際樣品時要匹配結構、切面、比例尺和量測方向，並記錄製程條件。'],
['原圖能提供訓練回饋。投入前先挑一項工程判斷，在獨立樣品上和現行量測流程比較精度與工時。','怎麼判斷值不值得繼續投入？','先以現行量測流程做基準，保留不同樣品驗收。若新表示沒有改善精度、跨圖重用或新增查詢的成本，就沒有充分理由增加流程複雜度。'],
['把工具輸出與模型動作分開。教師示範要能執行並完成渲染，學生才有可追蹤的操作過程。','SFT 的示範通過檢查，代表畫對了嗎？','示範能執行、能渲染，是資料篩選條件。幾何誤差、遮擋和物件依附還需要各自的檢查。'],
['同題內的相對表現決定學習方向。可在下方改動其中一份答卷，觀察它與其他七份的差距。','為什麼比較同一道題的八次嘗試？','同一題的目標與比較條件固定，能減少不同題目難度造成的混淆。最終得分無法直接指出哪一次修改有幫助。'],
['換掉訓練時的獎勵組合，再分別檢查外觀、連通性與幾何。每個指標都在問不同的問題。','多加相對深度，所有指標都會進步嗎？','這組消融中，拓撲誤差下降，Chamfer 距離略增。兩個指標並不同步，無法由單一數字推論所有結構能力。']
]
for(const [j,s] of pages.entries()){
 const h=s.querySelector('header')
 h.querySelector('.index').remove()
 const active=chapters.findLastIndex(c=>c[1]<=j)
 h.insertAdjacentHTML('beforeend',`<div class="flowNav">${chapters.map(([label,id],k)=>`<button class="${k===active?'here':''}" data-go="${id}">${label}</button>`).join('')}<button data-qa="${j}">問答</button></div>`)
 s.querySelector('h2').insertAdjacentHTML('afterend',`<div class="thesis">${insights[j][0]}</div>`)
}
for(const [j,s] of [[2,'有了食材清單，還缺擺盤方式。'],[5,'轉動視角後，哪個零件被遮住了？'],[10,'修改這張圖和改變模型權重，發生在不同時間。']]){
 const list=pages[j].querySelector('.rule').parentElement
 list.classList.add('ruleList')
 list.insertAdjacentHTML('beforeend',`<div class="analogy"><b>${['換個想法','動手試','注意'][[2,5,10].indexOf(j)]}</b>${s}</div>`)
}
for(let row of $$('[data-hi]')){
 row.classList.add('pickRow');row.title='點選查看這一步'
 row.onclick=e=>{if(!editing&&!e.target.closest('a'))show(index,+row.dataset.hi)}
}
for(let el of $$('#s9 img')){
 el.style.cursor='zoom-in'
 el.onclick=()=>{if(!editing){$('#large').hidden=false;$('#large img').src=el.src;$('#large b').textContent=el.alt+'　·　CodingDINO Fig. 9b'}}
}
$('#s18 .content').insertAdjacentHTML('beforeend',`<div class="exercise"><div><b>練習　</b>其餘七份平均 0.60　·　假設分數</div><div class="sliderline row">本次<input id="trial" aria-label="本次分數" type="range" value="80" min="0" max="100"><span id="trialValue"></span></div></div>`)
$('#trial').oninput=()=>{let t=$('#trial').value/100;$('#trialValue').textContent=t.toFixed(2)+'　差距 '+(t>.6?'+':'')+(t-.6).toFixed(2)}
$('#trial').oninput()


stage.insertAdjacentHTML('beforeend',`<aside id="qa" hidden><div class="between"><h3>現場問答</h3><button class="action" id="bye">返回簡報　×</button></div><div class="qaBody"><div class="questions">${insights.map((q,j)=>`<button><em>${num(j)}</em>${q[1]}</button>`).join('')}</div><section id="reply"></section></div></aside>
<div hidden id="inline"></div><div id="large" hidden><div class="between"><b></b><span>點一下關閉　×</span></div><img src="${figures[51]}" alt="論文局部放大"></div><div id="spot" hidden></div>`)
let startTime=Date.now(),historyJumps=[],qcurrent=0
const hideTools=()=>{for(let k of ['#qa','#large','#inline','#menu'])$(k).hidden=true}
function jumpTo(i,n=0){if(i!==index||n!==step)historyJumps.push([index,step]);hideTools();show(i,n)}
function backTo(){hideTools();if(historyJumps.length)show(...historyJumps.pop());else if(index>=16)show(...resumeAt);else flash('還沒有跳頁紀錄')}
function qaView(i){
 hideTools();qcurrent=i;$('#qa').hidden=false
 const qs=$$('.questions button')
 qs.forEach((el,j)=>el.classList.toggle('activeQ',i===j))
 const box=$('.questions')
 box.scrollTop=qs[i].offsetTop-box.offsetTop-310
 $('#reply').innerHTML=`<div class="tag">${num(i)}　 /　 ${refs[i][0]}</div><h3>${insights[i][1]}</h3><p>${insights[i][2]}</p><button class="action">看對應圖版　→</button><div class="sm">跳頁後按 B 回到原進度</div>`
 $('#reply button').onclick=()=>jumpTo(i,deck[i].max)
}
$('#large').onclick=hideTools
$('#bye').onclick=hideTools
$$('.questions button').forEach((b,j)=>b.onclick=()=>qaView(j))
$$('[data-go]').forEach(b=>b.onclick=()=>jumpTo(+b.dataset.go))
$$('[data-qa]').forEach(b=>b.onclick=()=>qaView(index))
function inlineText(){
 if(!$('#inline').hidden)$('#inline').innerHTML=`<div class="between"><b>${num(index)}　${deck[index].time}</b><button onclick="hideTools()">收起　×</button></div><p>${deck[index].notes}</p>`
}
function elapsed(){let t=Math.floor((Date.now()-startTime)/1000);return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')}
function tick(){if(notesWin&&!notesWin.closed){const c=notesWin.document.querySelector('#clock');if(c)c.textContent=elapsed()}}
setInterval(tick,500)
addEventListener('pointermove',e=>{let s=$('#spot'),rect=stage.getBoundingClientRect();s.style.left=(e.clientX-rect.x)*1920/rect.width+'px';s.style.top=(e.clientY-rect.y)*1080/rect.height+'px'})
function extraKeys(e,k){
 if(!$('#large').hidden){hideTools();return true}
 if(!$('#qa').hidden){
 if(['escape','q'].includes(k))hideTools()
 if(k==='arrowup'||k==='arrowdown')qaView(Math.max(0,Math.min(18,qcurrent+(k==='arrowup'?-1:1))))
 if(k==='enter')$('#reply button').click()
 return true
 }
 if(k==='escape'&&!$('#inline').hidden){hideTools();return true}
 if(!menu.hidden&&k!=='o')return false
 switch(k){
 case 'l':$('#spot').hidden=!$('#spot').hidden;break
 case 'n':$('#inline').hidden=!$('#inline').hidden;inlineText();break
 case 't':startTime=Date.now();tick();flash('計時歸零');break
 case 'b':backTo();break
 case 'o':toggleMenu();break
 case 'q':qaView(index);break
 default:return false
 }
 return true
}


const baselines=$$('#s12 .last .note').map(el=>el.textContent)
const metrics=[
 ['3D 外觀','3DHarnessBench　 /　 SigLIP2 ↑','從四個匹配視角比較外觀相似度。越高越好。',[.436,.45,.449,.887],baselines],
 ['3D 形狀','3DHarnessBench　 /　 Uni3D I-3D ↑','以影像和 3D 形狀的特徵衡量相似度。越高越好。',[.159,.147,.146,.323],['加上執行工具，分數從 0.159 降至 0.147。','在這項 3D 指標上，SFT 與只給工具相差 0.001。','RL 後分數升至 0.323。這項相似度無法告訴我們哪個表面偏了幾毫米。']],
 ['2D 輪廓','DrawAI-Bench　 /　 Edge F1 ↑','比較渲染圖與目標圖的邊緣吻合程度。越高越好。',[.165,.2,.403,.51],['給基礎模型執行環境，輪廓分數從 0.165 到 0.200。','從 0.200 到 0.403，教師示範在這項指標已有明顯提升。','RL 後再升至 0.510。哪個階段改善最多，取決於任務與指標。']]
]
$('#s12 .flag').innerHTML=metrics.map((m,j)=>`<button data-metric="${j}">${m[0]}</button>`).join('')
function metricTab(j){
 const [,name,desc,vals,comments]=metrics[j]
 $('#s12 .chartintro .tag').textContent=name
 $('#s12 .chartintro .sm').textContent=desc
 $$('[data-metric]').forEach((el,k)=>{el.classList.toggle('selectedTab',j===k);el.setAttribute('aria-pressed',j===k)})
 $$('#s12 .bar').forEach((el,k)=>{el.style.width=vals[k]*100+'%';el.querySelector('strong').textContent=vals[k].toFixed(3)})
 $$('#s12 .last .note').forEach((el,k)=>el.textContent=comments[k])
}
$$('[data-metric]').forEach((el,k)=>el.onclick=()=>metricTab(k))
metricTab(0)
$$('input[type=range]').forEach(el=>el.addEventListener('change',e=>{if(el.matches(':focus')&&!el.matches(':focus-visible'))el.blur()}))
$('#s7 .thesis').innerHTML=link('https://www.preskill.caltech.edu/talks/APS-April-2018-Feynman-4-3.pdf#page=32','“What I cannot create I do not understand.”　Richard Feynman')+'　反過來問，能重畫，就代表理解了嗎？'



show(0)

</script>
<!-- Licenses
Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
https://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.

Copyright 2012 Google Inc. All Rights Reserved.

This Font Software is licensed under the SIL Open Font License,
Version 1.1.

This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL

-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font
creation efforts of academic and linguistic communities, and to
provide a free and open framework in which fonts may be shared and
improved in partnership with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply to
any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software
components as distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to,
deleting, or substituting -- in part or in whole -- any of the
components of the Original Version, by changing formats or by porting
the Font Software to a new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed,
modify, redistribute, and sell modified and unmodified copies of the
Font Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components, in
Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the
corresponding Copyright Holder. This restriction only applies to the
primary font name as presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created using
the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.

Copyright © 2017 IBM Corp. with Reserved Font Name "Plex"

This Font Software is licensed under the SIL Open Font License, Version 1.1.

This license is copied below, and is also available with a FAQ at: http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
The MIT License

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
-->
</body></html>
