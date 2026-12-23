/* Post-training lab. One reference, deterministic programs and cached TEM frames. */
SAFE('TEM lab',()=>{
 const ids=['ptmap','sft','reward','grpo','hack','reward3d','bench2d','bench3d'], GT=NS_TRUE;
 const steps=[
 ['流程總覽','SFT 階段','Rollout 取樣','Reward','GRPO 更新'],
 ['初稿','渲染比對','修正結構','修正尺寸','篩選與 loss mask'],
 ['有效性檢查','Reward：外觀相似度','結果：RL 前後'],
 ['取樣 8 條 rollout','評分 R','Advantage 與更新方向','更換 reward'],
 ['Challenges 總覽','示範 ①：看外觀','示範 ①：量厚度','示範 ①：量整體結構'],
 ['Reward：深度一致性','Reward：三項平均','結果：RL 前後'],
 ['Benchmark：2D 指標'],
 ['Benchmark：3D 與動態']
 ];
 // Toy scores are shown to two decimals: the 4×4 grey grid is a simple proxy, not DINO.
 const fmt=x=>x.toFixed(2), pad=n=>String(n).padStart(2,'0');
 // Presets are shared by the displayed program, the renderer and the scoring pass.
 const looks={
   normal:'正常灰階',clipped:'高反差、缺柱',defocus:'失焦模糊',shadow:'右半欠曝',
   glare:'左側過曝',flat:'材質扁平',grain:'粗粒噪點',bands:'掃描條紋',
   missing:'漏掉中央柱',negative:'明暗反轉',haze:'低對比霧化',fine:'殘留噪點'
 };
 const base=[3,82,252,40,'clipped'], retry=[2,76,226,44,'bands'], mid=[2,76,186,62], exact=[2,76,170,74];
 const program=([count,gap,w,h,look='normal'])=>`count  = ${count}\ngap    = ${gap}\nright2 = [${w}, ${h}]\nlook   = "${look}"`;
 const broken=a=>program(a).replace(']','');
 function run(src){
   const m=/^count  = ([23])\ngap    = (\d+)\nright2 = \[(\d+), (\d+)\]\nlook   = "(\w+)"$/.exec(src);
   if(!m||!Object.hasOwn(looks,m[5]))return null;
   const [,count,gap,w,h]=m.map(Number),p=nsClone(GT);
   p.count=count;p.gap=gap;p.stacks[1][1]={w,h};
   if(m[5]!=='normal')p.look=m[5];
   if(['clipped','missing'].includes(p.look))p.pillar=false;
   if(p.look==='flat')p.grain=false;
   return p;
 }
 const model=a=>run(program(a));
 // Fixed spatial noise: the same location has the same error at both resolutions.
 function noise(x,y){
   let n=Math.imul(x+53,73856093)^Math.imul(y+91,19349663);
   n=Math.imul(n^(n>>>16),0x45d9f3b);
   return ((n^(n>>>16))&65535)/65535-.5;
 }
 // Separable box blur with a fixed radius in specimen coordinates.
 function defocus(data,w,h,r){
   const row=new Float32Array(w*h),out=new Uint8ClampedArray(w*h);
   for(let y=0;y<h;y++){
     let sum=0;
     for(let x=-r;x<w;x++){
       if(x+r<w)sum+=data[4*(y*w+x+r)];
       if(x>r)sum-=data[4*(y*w+x-r-1)];
       if(x>=0)row[y*w+x]=sum/(Math.min(w-1,x+r)-Math.max(0,x-r)+1);
     }
   }
   for(let x=0;x<w;x++){
     let sum=0;
     for(let y=-r;y<h;y++){
       if(y+r<h)sum+=row[(y+r)*w+x];
       if(y>r)sum-=row[(y-r-1)*w+x];
       if(y>=0)out[y*w+x]=sum/(Math.min(h-1,y+r)-Math.max(0,y-r)+1);
     }
   }
   return out;
 }
 function expose(buf,look,scale,y0){
   if(!look||look==='missing')return;
   const {data,iw,ih}=buf;
   const blurred=look==='defocus'?defocus(data,iw,ih,32/scale):null;
   for(let j=0,q=0;j<ih;j++){
     const y=y0+j*scale,band=47*Math.sin(y*.125)+20*Math.sin(y*.52)+58*noise(1,y>>3);
     for(let i=0;i<iw;i++,q+=4){
       const x=i*scale,u=x/NSX.W,v=data[q];
       let l=v;
       switch(look){
         case 'clipped':l=(v-100)*2.35+82;break;
         case 'defocus':l=blurred[j*iw+i];break;
         case 'shadow':l=v*(.08+1.12/(1+Math.exp(15*(u-.43))));break;
         case 'glare':l=v*1.2+225*Math.exp(-((u-.24)**2/.048+(y-440)**2/155000));break;
         case 'flat':l=v<36?18:v<118?50:v<180?213:249;break;
         case 'grain':l+=162*noise(x>>2,y>>2)+116*noise(x>>3,y>>3)+64*noise(x,y);break;
         case 'bands':l+=band+56*noise(x>>2,y>>2);break;
         case 'negative':l=255-v;break;
         case 'haze':l=98+v*.48;break;
         case 'fine':l+=68*noise(x>>2,y>>2);break;
       }
       data[q]=data[q+1]=data[q+2]=l;
     }
   }
 }
 const cache=new Map();
 function frame(p){
   const key=JSON.stringify(p);
   if(!cache.has(key)){
     const canvas=document.createElement('canvas');canvas.width=666;canvas.height=340;
     const full=NSX.render(null,p,{y0:150,y1:830});
     expose(full,p.look,2,150);
     canvas.getContext('2d').putImageData(new ImageData(full.data,full.iw,full.ih),0,0);
     const {data,iw,ih}=NSX.render(null,p,{k:4,y0:NS_Y0,y1:NS_Y1});
     expose({data,iw,ih},p.look,8,NS_Y0);
     const vec=Array.from({length:16},(_,i)=>{
       const x=i%4,y=i>>2;let n=0,s=0;
       for(let j=Math.floor(y*ih/4);j<Math.floor((y+1)*ih/4);j++)
         for(let k=Math.floor(x*iw/4);k<Math.floor((x+1)*iw/4);k++){const q=4*(j*iw+k);s+=data[q];n++}
       return s/n;
     });
     if(cache.size>=64)cache.delete(cache.keys().next().value);
     cache.set(key,{canvas,vec});
   }
   return cache.get(key);
 }
 function score(p){
   if(!p)return 0;
   const a=frame(GT).vec,b=frame(p).vec;
   return Math.min(1,a.reduce((s,v,i)=>s+v*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)));
 }
 const films=[
   [[3,60,246,38,'defocus'],[2,62,214,46,'haze'],[2,72,182,68,'fine']],
   [[3,66,114,82,'negative'],[3,68,145,76,'shadow'],[3,78,135,48,'missing']],
   [[2,56,252,32,'grain'],[2,64,225,44,'bands'],[2,70,210,56,'flat']],
   [[3,70,224,46,'glare'],[2,88,190,60,'defocus'],null],
   [[2,90,118,86,'flat'],[2,60,122,80,'missing'],[2,58,124,82,'haze']],
   [base,retry,exact],
   [[3,80,118,32,'shadow'],[3,68,128,44,'clipped'],[3,72,136,50,'shadow']],
   [[3,66,236,50,'bands'],[2,82,210,52,'grain'],mid]
 ];
 const replay=['看目標','寫初稿','渲染初稿','修改參數','再次渲染','最後修改','檢查結果','提交'];
 let page=0,k=0,mode=0,loss=true,selected=-1,back=0,speed=1,timer=0,auto=false;
 let host,labels,pictures,serial=0;
 const button=(a,t,on=false)=>`<button type="button" class="btn" data-act="${a}" aria-pressed="${on}">${t}</button>`;
 const line=(t,d)=>`<div class="l-line"><b>${t}</b><span>${d}</span></div>`;
 const gtBox=()=>nsBoxes(GT,null,{color:NS_GT,sw:7,dash:'17 10',fill:'none',halo:true,label:false});
 function image(p,gt=false,zoom=false,m=0,extra=''){
   const i=pictures.push({p,zoom})-1;
   const box=zoom?'844 304 400 204':'0 150 1331 680';
   const gen=(c,fill='none',sw=zoom?3:7)=>nsBoxes(p,null,{color:c,sw,fill,halo:!zoom,label:false});
   const ref=zoom?nsBoxes(GT,null,{color:NS_GT,sw:3,dash:'8 4',fill:'none',label:false}):gtBox();
   let overlay=m===3?'':gt?(page===1&&k===0?'':ref):gen('#74a5ff');
   if(!gt&&m===1)overlay+=ref;
   if(!gt&&m===2){
     const id='mask'+(++serial),mask=(v,l)=>nsBoxes(v,null,{label:false,sw:0,color:l,fill:l});
     overlay=`<defs><mask maskUnits="userSpaceOnUse" x="0" y="0" width="1331" height="1452" id="${id}">${mask(GT,'white')}${mask(p,'black')}</mask><mask maskUnits="userSpaceOnUse" x="0" y="0" width="1331" height="1452" id="${id}b">${mask(p,'white')}${mask(GT,'black')}</mask></defs><rect width="1331" height="1452" fill="#ffda38" mask="url(#${id})"/><rect width="1331" height="1452" fill="#649aff" mask="url(#${id}b)"/>`;
   }
   return `<div class="l-img"><canvas data-pic="${i}" width="666" height="340" aria-label="${gt?(page===4?'GT 截面':'目標影像'):'生成截面'}，${p.count} 層"></canvas><svg viewBox="${box}" preserveAspectRatio="none" aria-hidden="true">${overlay}${extra}</svg></div>`;
 }
 function paint(){
   host.querySelectorAll('[data-pic]').forEach(el=>{
     const {p,zoom}=pictures[+el.dataset.pic],c=el.getContext('2d'),src=frame(p).canvas;
     if(zoom)c.drawImage(src,844*666/1331,77,400*666/1331,102,0,0,666,340);
     else c.drawImage(src,0,0);
   });
 }
 const dims=p=>`${p.count} 層　間距 ${p.gap} px　${p.count===3?'右中層':'右上層'} ${p.stacks[1][1].w} × ${p.stacks[1][1].h} px`;
 // In CodingDINO the only reference is the input image; only the Challenges page measures against GT geometry.
 const tag=(gt,t)=>`<div class="l-tag ${gt?'gold':'blue'}"><strong>${gt?(page===4?'GT　尺寸已知':'目標影像'):'渲染結果'}</strong><span>${t}</span></div>`;
 function pair(p,label,aside,{zoom=false,blank='',extra='',hide=false}={}){
   const comp=mode,R=page===4?'GT':'目標輪廓';
   return `<div class="l-pair"><div>${tag(true,zoom?'右上層放大':'')}${image(GT,true,zoom)}
   <div class="l-caption">${hide?'目標截面　·　固定參考':dims(GT)}</div></div>
   <div>${tag(false,p?.look?label+' · '+looks[p.look]:label)}${p?image(p,false,zoom,comp,extra):`<div class="l-empty">${blank}</div>`}
   <div class="l-caption">${p?(hide?'候選截面　·　請先找出差異':dims(p)):'尚無本次渲染結果'}</div></div>
   <div class="l-compare">${['並排','疊圖','差異'].map((t,i)=>button('mode'+i,t,comp===i)).join('')}
   <span>${[`黃虛線為${R}，藍實線為生成輪廓`,`生成圖上疊加${R}（黃色虛線）`,'僅比對片層輪廓，黃為缺少、藍為多出'][comp]}</span></div></div>
   <div class="l-aside">${aside}</div>`;
 }
 const mini=(a,s)=>`<div>${a?image(model(a)): '<div class="l-empty">×</div>'}<b>${s}</b></div>`;
 function mapView(){
   const info=[
    '兩階段：先以 teacher 軌跡做 SFT，再以重建一致性為 reward 做 agentic GRPO。論文未使用 TEM 資料；此處以截面說明流程。',
    'Teacher（DeepSeek-V4.1-Flash）產生多輪修正軌跡，只留最終提交有效的；policy（Qwen3.8-27B）學它每一輪的動作。',
    '同一目標由當前 policy 取樣 G = 8 條獨立 rollout，每條最多 render 6 次。',
    '每條 rollout 只有一個 terminal reward：有效提交取重建一致性，無效提交為 0。',
    '以組內相對 advantage 更新 policy，再進入下一輪取樣。'
   ];
   const active=n=>k===n?' current':'';
   const link=(n,id,title,q,sub,preview='')=>`<button class="road-link${active(n)}" data-goid="${id}" aria-label="第 ${pageNo(id)} 頁 ${title}，${q}">
     <span class="road-title"><b>${pageNo(id)}</b>${title}<span>↗</span></span>
     ${preview}<strong>${q}</strong><small>${sub}</small></button>`;
   const arr='<span class="road-arrow" aria-hidden="true">→</span>';
   return [`<div class="road">
     <div class="road-ref">${tag(true,'')}${image(GT,true)}<b>同一張截面</b><small>右上層厚度 74 px</small></div>
     <svg class="road-fork" viewBox="0 0 44 472" aria-hidden="true"><path d="M0 236H16V108H39 M16 236V340H39 M31 101L39 108L31 115 M31 333L39 340L31 347"/></svg>
     <div class="road-lanes">
       <div class="road-goal"><b>階段一　SFT</b><span>目的：<strong>學會怎麼做</strong>　模仿老師寫程式、看圖、修改</span></div>
       <div class="road-line">
         <div class="road-demo${active(1)}"><b>Teacher 軌跡</b><div>${[base,retry,exact].map((a,i)=>mini(a,['初稿','修正層數','修正尺寸'][i])).join('')}</div></div>
         ${arr}<div class="road-filter${active(1)}"><b>軌跡篩選</b><span>✓ 最終提交可執行</span><span>✓ 渲染完整</span></div>${arr}
         ${link(1,'sft','SFT','Teacher 軌跡監督','只對動作 token 計 loss')}
       </div>
       <div class="road-bridge"><svg viewBox="0 0 910 36" aria-hidden="true"><path d="M798 0V18H190V32M182 24L190 32L198 24"/></svg><b>SFT checkpoint 作為初始 policy</b></div>
       <div class="road-goal rl"><b>階段二　RL</b><span>目的：<strong>做得像、跑得穩</strong>　直接以「和原圖像不像」當 reward</span></div>
       <div class="road-line">
         <div class="road-demo${active(2)}"><b>Policy rollouts（G = 8）</b><div class="road-eight">${films.map((f,i)=>mini(f[2],k<3?'#'+(i+1):fmt(score(modelOrNull(f[2]))))).join('')}</div></div>
         ${arr}${link(3,'reward','Reward','重建一致性','2D 第 '+pageNo('reward')+' 頁 · 3D 第 '+pageNo('reward3d')+' 頁')}${arr}
         ${link(4,'grpo','GRPO','組內相對 advantage','Clipped policy update')}
       </div>
       <div class="road-loop"><svg viewBox="0 0 900 45" aria-hidden="true"><path d="M795 0V25H191V4M182 14L191 4L200 14"/></svg><b>更新 πθ，重新取樣</b></div>
     </div>
     <div class="road-end">${arr}</div>
     ${link(5,'hack','Challenges','用在公司內會遇到什麼？','尺寸、標註、影像、保密',image(model(mid),false,true,1))}
   </div>`, info[k]];
 }
 const modelOrNull=a=>a?model(a):null;
 // Five steps: only what SFT adds beyond the p.13 rollout (which already showed a syntax error).
 const sfText=[
 'Teacher 產生初稿：層數為 3（目標為 2），右側中層過寬過薄，對比過強。',
 'Teacher 並排看目標與渲染圖，看出結構多一層、缺中央直柱，而且對比過強。環境只給圖，不給分數。',
 '層數修正為 2 並補上直柱；仍有掃描條紋，右上層厚度不足。',
 '局部檢視右上層：寬度 +56 px、厚度 −30 px。修正為 170 × 74 px，並移除條紋。',
 '最終提交有效，整條軌跡納入 SFT 資料。Loss mask 只選 teacher 的動作 token，包含失敗後的修正；環境回傳只作為 context。'
 ];
 // Structure errors are what the student must learn to fix; imaging conditions are a separate column.
 const issues=[[['多一層','缺中央直柱','右側尺寸'],['對比過強']],[['右上層太薄'],['掃描條紋']],[[],[]]];
 function issueBox(v){
   if(v<0)return '';
   const col=(t,xs)=>`<div><b>${t}</b>${xs.length?xs.map(x=>`<span>✗ ${x}</span>`).join(''):'<span class="ok">✓ 無</span>'}</div>`;
   return `<div class="l-issues">${col('結構',issues[v][0])}${col('成像條件',issues[v][1])}</div>`;
 }
 function codeBox(src,title,notes,fail,old=''){
   const lines=src.split('\n').map((s,i)=>`<div class="${fail&&i===2?'l-bad':s!==old.split('\n')[i]?'l-edit':''}"><small>0${i+1}</small> ${esc(s)}</div>`).join('');
   return `<h3>${title}</h3><pre>${lines}</pre>${notes}`;
 }
 const maskSteps=[1,0,1,1,null];
 // What tells the teacher to revise: pictures and error messages, never a similarity score (paper 3.2, 7.1).
 const whyFix=[
  ['只有目標影像','還沒有渲染結果可以比'],
  ['並排看：目標 vs 渲染','先比輪廓與部件間距，再看寬高比、厚度、端點'],
  ['先改最大的差異','層數錯最明顯，先改；已經對的部分保留'],
  ['放大同一塊區域再比','寬度 +56 px、厚度 −30 px，所以改右上層'],
  ['系統只檢查有沒有效','有提交、跑得起來、渲染完整；不看相似度分數']];
 function sftView(){
   const src=program(k<2?base:k===2?retry:exact);
   const old=k===0?'':k===1?program(base):k===2?program(base):k===3?program(retry):program(exact);
   const p=k===0?null:k===1?model(base):k<4?model(retry):model(exact);
   const zoom=k===3,ver=k===0?-1:k===1?0:k<4?1:2;
   const note=['生成初稿','render → view_image','apply_patch：層數、直柱','view_image（crop）→ apply_patch','<b class="l-green">✓ 有效提交，保留</b>'][k];
   const aside=codeBox(src,'Teacher 軌跡 · 程式參數（px）',line('動作',note),false,old)+`<div class="l-why"><b>${k<4?'怎麼知道要改？':'怎麼決定留下來？'}</b><strong>${whyFix[k][0]}</strong><span>${whyFix[k][1]}</span></div>`+(k<4?issueBox(ver):'')
     +`<div class="l-mask">${button('loss','Loss mask',loss)} ${loss?(maskSteps[k]===null?'資料篩選，非軌跡動作':maskSteps[k]?'動作 token：計入 loss':'影像不計 loss；工具呼叫計入'):'顯示哪些 token 計入 loss'}</div>`
     +(k<4?'':'<div class="l-real"><b>VFIG-Bench · Table 3</b>Qwen3.8-27B → SFT：SSIM 0.777 → 0.860，但 render rate 0.650 → 0.488。加上 RL 後 render rate 為 1.000。</div>');
   const extra=k===1?nsBoxes(p,(s,l)=>l===2,{color:'#ff695d',sw:10,label:false,halo:true}):'';
   return [pair(p,k===0?'準備中':k===1?'第 1 版':k<4?'第 2 版':'最終版',aside,{zoom,extra,blank:'等待執行程式'}),sfText[k]];
 }
 // ===== Reward vs benchmark. page 2 = 2D programs, page 5 = 3D programs. =====
 const rewardState=()=>({checks:[true,true,true],vals:[.92,.82,.4],cand:4,mug:1,dp:[1,0,.3]});
 let rw=rewardState();
 const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
 const dec=x=>x.toFixed(2);
 const depthScore=mae=>Math.max(0,Math.min(1,1-mae/2));
 const valid=()=>rw.checks.every(Boolean);
 const gateNames=['已呼叫 finish 提交','提交版本執行成功','指定畫面渲染完整'];
 function totals(){
   const [a,b,e]=rw.vals,d=depthScore(e);
   return [avg([a,b]),avg([a,b,d])];
 }
 function rewardIntro(){
   const lane=(is3,title,types)=>`<button class="r-lane" ${is3?'data-goid="reward3d"':'data-act="step1"'}>
      <span><b>${title}</b><small>${types}</small></span>
      <span class="r-chips"><i>DINOv2</i><i>DINOv3</i>${is3?'<i>相對深度</i>':''}</span>
      <span>${is3?'(a₂ + a₃ + d) / 3':'(a₂ + a₃) / 2'}<small>${is3?'三項各佔 ⅓　第 '+pageNo('reward3d')+' 頁':'兩項各佔 ½　下一步'}　↗</small></span></button>`;
   return [`<div class="r-intro">
    <div><h3>① 有效性 v(τ) <small>點選切換</small></h3>
    ${gateNames.map((t,i)=>`<button class="r-check ${rw.checks[i]?'':'off'}" aria-pressed="${rw.checks[i]}" data-act="gate${i}"><b>${rw.checks[i]?'✓':'×'}</b>${t}</button>`).join('')}
    <strong class="${valid()?'l-green':'l-red'}">${valid()?'v = 1　→　R = S(p, q)':'v = 0　→　R = 0'}</strong></div>
    <div class="r-branches ${valid()?'':'muted'}"><h3>② 相似度 S 依程式類型而定 <small>點選展開</small></h3>
    ${lane(false,'2D 與其他程式','SVG、HTML 等')}${lane(true,'3D 程式','Three.js、Blender')}
    <table class="t sm r-def"><thead><tr><th></th><th>Training reward R(τ)</th><th>Benchmark evaluation</th></tr></thead><tbody>
    <tr><td>用途</td><td>GRPO 的最佳化目標</td><td>訓練後衡量模型能力</td></tr>
    <tr><td>比較對象</td><td>目標影像 vs 最終渲染</td><td>官方指標，可含參考 HTML、3D 模型</td></tr>
    <tr><td>更新權重</td><td class="y">是</td><td>否</td></tr></tbody></table>
</div></div>`,
    valid()?'Terminal reward：每條軌跡只在最終提交時計分一次，中間的 render 不計分。':'任一條件不成立，整條軌跡的 reward 為 0，仍會納入 GRPO 組內比較。'];
 }
 function resultHTML(){
   const [a,b,e]=rw.vals,is3=page===5,s=totals()[+is3];
   return `<div class="r-result"><b>單幀試算</b><span>(${dec(a)} + ${dec(b)}${is3?' + '+dec(depthScore(e)):''}) / ${is3?3:2}</span><strong>R = ${s.toFixed(3)}</strong></div>`;
 }
 function scoreView(){
   const is3=page===5;
   const knob=(i,t)=>`<label class="r-knob"><b>${t}</b><input type="range" min="${i===2?0:-100}" max="${i===2?250:100}" value="${Math.round(rw.vals[i]*100)}" data-rval="${i}" aria-label="${t}"><output>${dec(rw.vals[i])}</output></label>`;
   return [`<div class="r-detail"><div><h3>${is3?'Three.js · Blender':'SVG · HTML 等'}<small>論文 Fig. 1</small></h3>
   <div class="r-pics"><b>目標影像</b><b>最終渲染</b></div>
   <img class="r-photo" src="img/g_${is3?'cactus':'surf'}.jpg" alt="${is3?'仙人掌盆栽與 Three.js':'衝浪照片與 SVG'} 重建對照">
   <div class="r-sub">${is3?'影片：在對齊的時間點逐幀算 R，再平均成一個分數':'全圖 CLS 特徵，對局部誤差的敏感度有限'}</div></div>
   <div class="r-encoders"><h3>外觀相似度　a₂、a₃ <small>拖滑桿試算</small></h3>
   <div class="r-chain">整張圖縮到 448 × 448　→　凍結 encoder 最後一層 CLS　→　兩張圖的 cosine</div>
   ${knob(0,'a₂　DINOv2-L')}${knob(1,'a₃　DINOv3-L/16')}
   ${is3?`<div class="r-depth"><b>Depth Anything V2 Small</b>　算法見上一步，這裡直接拖誤差試算
    ${knob(2,'深度平均絕對誤差')}<div>d = clip(1 − 誤差 / 2, 0, 1) = <b class="r-d">${dec(depthScore(rw.vals[2]))}</b></div></div>`:
    '<div class="r-depth"><b>兩個 encoder 各自計算，等權平均</b><br>相似度只在同一個 encoder 的特徵空間內計算。SVG、HTML 等 2D 程式不含深度項。</div>'}
   ${resultHTML()}</div></div>`,is3?'深度項加入前後關係，但三項都由 2D 渲染圖計算，reward 不直接比對 mesh 或點雲。':'Reward 只涵蓋全圖外觀，不涵蓋 DOM 結構與可編輯性；這些由 benchmark 指標衡量。'];
 }

 /* ---- 2D: one small diagram, five candidates, four metrics computed on the page ---- */
 const FW=240,FH=150,CANDS=['完全一樣','右移 3 px','少一條箭頭','整張換色','全部改成 path'];
 const candNote=['影像類指標皆滿分；Clean 為 0.89，因目標本身含一條自由曲線。',
  '視覺差異極小，但 SSIM 與 Edge F1 明顯下降：逐位置比較的指標對位移敏感。',
  '缺少一條連接線屬結構錯誤，但像素類指標的變化都很小。',
  '僅顏色改變：MSE 上升，Edge F1 不變。',
  '渲染結果完全相同，影像類指標皆滿分；但已無可編輯的基本圖形，Clean 為 0。'];
 function figureCanvas(v){
   const c=document.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d',{willReadFrequently:true});
   const P=v===3?['#e9b18c','#b9d8a4','#d9a0c4','#7a4a2c']:['#9dbcf0','#f4cf8a','#a8d8bd','#28405f'];
   g.fillStyle='#fff';g.fillRect(0,0,FW,FH);if(v===1)g.translate(3,0);
   g.strokeStyle=P[3];g.lineWidth=2;
   const box=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h)};
   box(14,50,52,40,P[0]);box(98,16,52,36,P[1]);box(98,94,52,36,P[1]);
   g.beginPath();g.arc(202,72,24,0,7);g.fillStyle=P[2];g.fill();g.stroke();
   const arrow=(x,y,X,Y)=>{const a=Math.atan2(Y-y,X-x);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.moveTo(X-8*Math.cos(a-.5),Y-8*Math.sin(a-.5));g.lineTo(X,Y);g.lineTo(X-8*Math.cos(a+.5),Y-8*Math.sin(a+.5));g.stroke()};
   arrow(67,62,96,38);arrow(67,78,96,108);arrow(151,38,181,60);if(v!==2)arrow(151,108,181,86);
   g.beginPath();g.moveTo(20,128);g.bezierCurveTo(28,104,40,146,52,120);g.stroke();
   return c;
 }
 function figureMetrics(v){
   const px=i=>figureCanvas(i).getContext('2d').getImageData(0,0,FW,FH).data,A=px(0),B=px(v),N=FW*FH;
   let se=0;const ga=new Float32Array(N),gb=new Float32Array(N);
   for(let i=0;i<N;i++){for(let c=0;c<3;c++)se+=((A[i*4+c]-B[i*4+c])/255)**2;
     ga[i]=.299*A[i*4]+.587*A[i*4+1]+.114*A[i*4+2];gb[i]=.299*B[i*4]+.587*B[i*4+1]+.114*B[i*4+2]}
   let ss=0,n=0;
   for(let y=0;y+8<=FH;y+=4)for(let x=0;x+8<=FW;x+=4){
     let a=0,b=0,aa=0,bb=0,ab=0;
     for(let j=0;j<8;j++)for(let i=0;i<8;i++){const q=(y+j)*FW+x+i,p=ga[q],r=gb[q];a+=p;b+=r;aa+=p*p;bb+=r*r;ab+=p*r}
     a/=64;b/=64;const va=aa/64-a*a,vb=bb/64-b*b,co=ab/64-a*b;
     ss+=(2*a*b+6.5025)*(2*co+58.5225)/((a*a+b*b+6.5025)*(va+vb+58.5225));n++}
   const edge=g=>{const e=new Uint8Array(N);for(let y=1;y<FH-1;y++)for(let x=1;x<FW-1;x++){const q=y*FW+x;e[q]=Math.hypot(g[q+1]-g[q-1],g[q+FW]-g[q-FW])>60?1:0}return e};
   const ea=edge(ga),eb=edge(gb);
   const hit=(s,t)=>{let k=0,m=0;for(let y=1;y<FH-1;y++)for(let x=1;x<FW-1;x++){const q=y*FW+x;if(!s[q])continue;m++;
     let ok=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)ok|=t[q+j*FW+i];k+=ok}return m?k/m:0};
   const pr=hit(eb,ea),rc=hit(ea,eb),shapes=4,links=v===2?3:4,total=shapes+links+1;
   return {ssim:ss/n,mse:se/N/3,f1:pr+rc?2*pr*rc/(pr+rc):0,clean:v===4?0:(shapes+links)/total};
 }
 const examRow=(b,m,how,see)=>`<tr><td>${b}</td><td><b>${m}</b></td><td>${how}</td><td>${see}</td></tr>`;
 const examTable=rows=>`<table class="t sm e-table"><thead><tr><th>Benchmark</th><th>指標</th><th>定義</th><th>主要反映</th></tr></thead><tbody>${rows.map(r=>examRow(...r)).join('')}</tbody></table>`;
 function exam2D(){
   const v=rw.cand,m=figureMetrics(v),b=figureMetrics(0);
   const tile=(t,x,d,bad)=>`<div class="${bad?'bad':'ok'}"><b>${x}</b><span>${t}</span></div>`;
   return [`<div class="e-split"><div><h3>指標對各類誤差的敏感度 <small>即時計算</small></h3>
     <div class="e-pair"><figure><canvas data-fig="0" width="${FW}" height="${FH}" aria-label="目標流程圖"></canvas><figcaption>目標</figcaption></figure>
     <figure><canvas data-fig="${v}" width="${FW}" height="${FH}" aria-label="候選：${CANDS[v]}"></canvas><figcaption>候選：${CANDS[v]}</figcaption></figure></div>
     <div class="e-btns">${CANDS.map((t,i)=>button('cand'+i,t,i===v)).join('')}</div>
     <div class="e-tiles">${tile('SSIM ↑',m.ssim.toFixed(3),0,m.ssim<.95)}${tile('MSE ↓',m.mse.toFixed(3),0,m.mse>.01)}${tile('Edge F1 ↑',m.f1.toFixed(3),0,m.f1<.95)}${tile('Clean ↑',m.clean.toFixed(2),0,m.clean<b.clean-.05)}</div></div>
     ${examTable([
      ['SVG<br>VFIG-Bench','SSIM ↑','局部亮度、對比、結構','局部失真、位移'],
      ['','1/LPIPS ↑','深層特徵的感知距離，取倒數','感知差異'],
      ['','Clean ↑','（基本圖形＋連接線）÷ 全部元素','可編輯性'],
      ['圖表<br>DrawAI-Bench','Edge F1 ↑','輪廓的 precision／recall，容許差 1 px','輪廓偏移、缺漏'],
      ['HTML<br>CC-HARD','VisualScore ↑','區塊、文字、位置、顏色、去字後畫面，五項平均','版面與內容'],
      ['','TreeBLEU ↑','生成的「父→子」標籤，有多少出現在參考 HTML','DOM 結構']
     ])}</div>`,candNote[v]];
 }

 /* ---- before/after bars from the paper tables ---- */
 // Three stages per metric: untrained base, after SFT, after SFT + RL. The percentage compares RL with SFT.
 function bars(title,sub,rows){
   return `<div class="b-box"><h3>${title} <small>${sub}</small></h3><div class="b-key"><i class="z"></i>未 SFT（Qwen3.8-27B）<i class="m"></i>SFT<i class="n"></i>SFT＋RL（CodingDINO）<span>百分比＝RL 相對 SFT</span></div>${rows.map(([n,d,z,a,b,up])=>{
     const x=Math.max(+z,+a,+b),rel=(+b-+a)/+a,r=rel*(up?1:-1),pct=(rel>0?'+':'−')+Math.abs(rel*100).toFixed(rel>=1?0:1)+'%',cls=r>0?'good':'bad';
     return `<div class="b-row ${cls}"><span><b>${n} ${up?'↑':'↓'}</b><small>${d}</small></span><span class="b-bars"><i class="z" style="width:${+z/x*100}%"></i><i class="m" style="width:${+a/x*100}%"></i><i class="n" style="width:${+b/x*100}%"></i></span><span class="b-num">${z} → ${a} → <b>${b}</b></span><em>${(r>0?'✓ ':'✗ ')+pct}</em></div>`}).join('')}</div>`;
 }
 const result2D=()=>[`<div class="b-grid one">${bars('結果：未 SFT → SFT → SFT＋RL','Tables 2、3、6',[
    ['SSIM','SVG 局部結構','0.777','0.860','0.919',1],['Edge F1','圖表輪廓','0.165','0.403','0.510',1],['VisualScore','HTML 版面與內容','0.768','0.868','0.922',1],['TreeBLEU','HTML 標籤結構','0.421','0.370','0.353',1],['Clean','SVG 可編輯比例','0.811','0.718','0.701',1]])}</div>`,
   '外觀與輪廓一路變好。TreeBLEU 與 Clean 下降，論文沒有解釋；同一個模型一次寫完時是 0.437 和 0.790，邊看邊改後才變低，可能是用程式結構換取外觀（本報告推論）。'];

 /* ---- 3D: relative-depth agreement, Eq. (3), on a small synthetic depth map ---- */
 const DW=96,DH=60;
 function depthMap([scale,shift,move]){
   const z=new Float32Array(DW*DH);
   for(let y=0;y<DH;y++)for(let x=0;x<DW;x++){
     let v=y<30?.25:.25+(y-30)/30*.5;
     if(x>=54&&x<80&&y>=12&&y<40)v=.42+move;
     if(x>=16&&x<44&&y>=22&&y<54)v=.85;
     z[y*DW+x]=v*scale+shift;
   }
   return z;
 }
 function normDepth(z){
   const s=Float32Array.from(z).sort(),m=(s[s.length/2-1]+s[s.length/2])/2;
   let mad=0;for(const v of z)mad+=Math.abs(v-m);mad=mad/z.length+1e-6;
   return z.map(v=>(v-m)/mad);
 }
 function depthCalc(){
   const a=depthMap([1,0,0]),b=depthMap(rw.dp),na=normDepth(a),nb=normDepth(b),df=na.map((v,i)=>Math.abs(v-nb[i]));
   const e=avg([...df]);return {a,b,na,nb,df,e,d:depthScore(e)};
 }
 const depthOut=c=>`<div class="d-out"><span>平均絕對差 = ${c.e.toFixed(2)}</span><span>d = clip(1 − ${c.e.toFixed(2)} / 2, 0, 1)</span><strong>d = ${c.d.toFixed(2)}</strong></div>`;
 function depthView(){
   const cv=(k,t)=>`<figure><canvas data-depth="${k}" width="${DW}" height="${DH}" aria-label="${t}"></canvas><figcaption>${t}</figcaption></figure>`;
   const kn=(i,t,min,max)=>`<label class="r-knob"><b>${t}</b><input type="range" min="${min}" max="${max}" value="${Math.round(rw.dp[i]*100)}" data-dp="${i}" aria-label="${t}"><output>${dec(rw.dp[i])}</output></label>`;
   return [`<div class="d-split"><div class="d-grid"><b>目標</b>${cv('a','估出的相對深度（越亮越近）')}<i>→</i>${cv('na','正規化後')}
     <b>渲染</b>${cv('b','估出的相對深度')}<i>→</i>${cv('nb','正規化後')}<i>→</i>${cv('df','逐像素差（越亮差越多）')}</div>
     <div class="d-side"><h3>調整渲染圖的深度 <small>即時計算</small></h3>
     ${kn(0,'整體縮放',50,180)}${kn(1,'整體平移',-20,40)}${kn(2,'後方方塊往前移',0,60)}
     <ol class="d-steps"><li>各自<b>減掉中位數</b></li><li>各自<b>除以平均絕對偏差</b>（＋10⁻⁶）</li><li>逐像素相減，取平均</li></ol>${depthOut(depthCalc())}</div></div>`,
     '各自正規化使 d 對深度的縮放與平移不變，符合單目相對深度的性質；d 只反映相對前後關係的誤差。'];
 }

 /* ---- 3D exam: Betti numbers on a mug (counted as a solid) ---- */
 const MUGS=[['和目標一樣',[1,1,0],'連通塊、環、空腔數皆一致。'],['手把沒接上',[2,0,0],'連通塊 +1、環 −1：外觀差異小，Betti 誤差為 1.0。'],['手把填實',[1,0,0],'手把的孔被填滿：環由 1 變為 0。'],['杯口封死',[1,1,1],'內部形成封閉空腔，從外部視角無法觀察。']];
 function mugSVG(v){
   const gap=v===1?9:0,h=v===2?`<path d="M150 52H176Q204 52 204 84T176 116H150Z" fill="#7f9fd6" stroke="#28405f" stroke-width="3"/>`:
     `<path d="M${150+gap} 58H${174+gap}Q${194+gap} 58 ${194+gap} 84T${174+gap} 110H${150+gap}" fill="none" stroke="#28405f" stroke-width="20"/><path d="M${150+gap} 58H${174+gap}Q${194+gap} 58 ${194+gap} 84T${174+gap} 110H${150+gap}" fill="none" stroke="#7f9fd6" stroke-width="14"/>`;
   return `<svg viewBox="30 10 190 146" aria-hidden="true">${h}<path d="M50 34V128Q50 146 100 146T150 128V34Z" fill="#9dbcf0" stroke="#28405f" stroke-width="3"/><ellipse cx="100" cy="34" rx="50" ry="14" fill="${v===3?'#c9daf7':'#3b5278'}" stroke="#28405f" stroke-width="3"/></svg>`;
 }
 function exam3D(){
   const v=rw.mug,[n,b,why]=MUGS[v],t=MUGS[0][1],diff=b.map((x,i)=>Math.abs(x-t[i])),err=diff.reduce((x,y)=>x+y)/2;
   return [`<div class="e-split"><div><h3>外觀相近，拓樸不同 <small>Betti 誤差 · 即時計算</small></h3>
     <div class="e-pair mug"><figure>${mugSVG(0)}<figcaption>目標</figcaption></figure><figure>${mugSVG(v)}<figcaption>候選：${n}</figcaption></figure></div>
     <div class="e-btns">${MUGS.map((m,i)=>button('mug'+i,m[0],i===v)).join('')}</div>
     <table class="t sm e-betti"><thead><tr><th></th><th>連通塊</th><th>環</th><th>空腔</th><th>Betti 誤差 ↓</th></tr></thead><tbody>
     <tr><td>目標</td>${t.map(x=>`<td>${x}</td>`).join('')}<td></td></tr><tr><td>候選</td>${b.map((x,i)=>`<td class="${diff[i]?'x':'y'}">${x}</td>`).join('')}<td class="${err?'x':'y'}">(${diff.join(' + ')}) ÷ 2 = <b>${err.toFixed(1)}</b></td></tr></tbody></table></div>
     ${examTable([
      ['3D 物件<br>3DHarnessBench','SigLIP2、DINO ↑','四個對應視角的影像特徵，cosine 平均','多視角外觀'],
      ['','Uni3D I-3D ↑','目標影像 vs 重建點雲的特徵','整體形狀'],
      ['','Chamfer ↓','對齊後，表面點到對方最近點的距離平方','表面幾何'],
      ['','Betti ↓','連通塊、環、空腔數量的差距','拓樸'],
      ['動態網頁<br>AnimWeb','Velocity ↑','每個元素移動的方向與速度','運動一致性'],
      ['影片<br>Code2Video','AF／MF ↑','對齊後的外觀相似／追蹤點的位移','外觀／運動']
     ])}</div>`,why];
 }
 const result3D=()=>[`<div class="b-grid one">${bars('結果：未 SFT → SFT → SFT＋RL','Table 1',[
    ['SigLIP2','四視角外觀','0.436','0.449','0.887',1],['Uni3D I-3D','影像對點雲','0.159','0.146','0.323',1],['Chamfer','表面距離','0.073','0.273','0.021',0],['Betti（中位數）','拓樸，官方算法','0.869','1.000','0.971',0]])}</div>`,
   '3D 只做 SFT 幾乎沒有進步，外觀與表面都靠 RL 拉起來；但拓樸（Betti）仍不如未訓練的 0.869。'];
 // Every step states which of the two quantities is on screen.
 function framed([view,note]){
   const on=page>5||k>1?1:0,cell=(i,t,d)=>`<div class="${on===i?'on':''}"><b>${t}</b><span>${d}</span>${on===i?'<em>本步驟</em>':''}</div>`;
   return [`<div class="ev-wrap"><div class="ev-bar">${cell(0,'Training reward','RL 階段由 GRPO 最大化，直接影響權重更新')}${cell(1,'Benchmark evaluation','訓練後以官方指標評測，不參與權重更新')}</div>${view}</div>`,note];
 }
 function rewardView(){return framed([rewardIntro,scoreView,result2D][k]())}
 function reward3View(){return framed([depthView,scoreView,result3D][k]())}
 function paintReward(){
   host.querySelectorAll('[data-fig]').forEach(c=>c.getContext('2d').drawImage(figureCanvas(+c.dataset.fig),0,0));
   const ds=host.querySelectorAll('[data-depth]');if(!ds.length)return;
   const D=depthCalc(),tone={a:v=>v/1.25,b:v=>v/1.25,na:v=>(v+2)/5,nb:v=>(v+2)/5,df:v=>v/1.6};
   ds.forEach(c=>{const k=c.dataset.depth,g=c.getContext('2d'),im=g.createImageData(DW,DH);
     D[k].forEach((v,i)=>{const t=Math.max(0,Math.min(1,tone[k](v)));im.data.set(k==='df'?[24+t*231,28+t*150,44+t*20,255]:[t*255,t*255,t*255,255],i*4)});g.putImageData(im,0,0)});
 }

 // GRPO in four steps: sample, score, compare within the group, then swap the reward.
 const finals=films.map(f=>f[2]),WRONG=1,FAILED=3;
 const proxyR=a=>score(modelOrNull(a)),maskIoU=a=>a?NSX.maskIoU(model(a),GT):0;
 const signed=v=>(v<0?'−':'+')+Math.abs(v).toFixed(2);
 function grpoStats(fn){
   const R=finals.map(fn),sum=R.reduce((x,y)=>x+y,0),mean=sum/8,sd=Math.sqrt(R.reduce((t,v)=>t+(v-mean)**2,0)/7);
   const rest=R.map(v=>(sum-v)/7);
   return {R,mean,sd,rest,A:R.map((v,i)=>(v-rest[i])/(sd+1e-6))};
 }
 const byScore=R=>R.map((_,i)=>i).sort((x,y)=>R[y]-R[x]||x-y);
 const rowName=i=>{const a=finals[i];return `<b>#${pad(i+1)}</b><span class="g-desc">${a?`${a[0]} 層${a[0]===2?'':'　<em class="l-red">✗ 層數錯</em>'}`:'<em class="l-red">✗ 語法錯誤</em>'}</span>`};
 const barR=(v,mean)=>`<span class="g-r"><i style="width:${(v*100).toFixed(1)}%"></i>${mean==null?'':`<em style="left:${(mean*100).toFixed(1)}%"></em>`}</span><span class="g-v">${v.toFixed(2)}</span>`;
 const barA=(v,max)=>`<span class="g-a"><i class="${v>=0?'pos':'neg'}" style="${v>=0?'left':'right'}:50%;width:${(Math.abs(v)/max*48).toFixed(1)}%"></i></span><span class="g-v ${v>=0?'l-green':'l-red'}">${v>=0?'↑':'↓'} ${signed(v)}</span>`;
 const target=()=>`${tag(true,'2 層')}${image(GT,true)}`;
 function groupView(){
   const P=grpoStats(proxyR),order=byScore(P.R),flag=i=>i===WRONG?' flag':'';
   if(k===0){
     const cards=finals.map((a,i)=>`<button class="l-run${flag(i)}" data-act="film${i}" aria-label="回放 rollout ${i+1}"><div><b>#${pad(i+1)}</b><span>▶ 回放</span></div>
       ${a?image(model(a)):'<div class="l-empty">× 無法執行</div>'}<div><span>${a?shortDims(a):'語法錯誤'}</span>${!a?'<b class="l-red">✗ 無效</b>':a[0]===2?'':'<b class="l-red">✗ 層數錯</b>'}</div></button>`).join('');
     return [`<div class="l-ref">${target()}<h3>同一 policy，同一目標</h3>${line('取樣數','G = 8')}${line('結構正確','2 層')}</div><div class="l-cards">${cards}</div>`,
       '同一個模型對同一張截面各寫一次程式，得到 8 個結果。先記住 #02：目標是 2 層，它畫成 3 層。'];
   }
   if(k===1)return [`<div class="l-ref">${target()}<h3>R：整張圖有多像？</h3>${line('外觀 proxy','4×4 灰階 cosine')}${line('組平均',P.mean.toFixed(2))}</div>
     <div class="g-main two"><div class="g-head"><span></span><span></span><span>R　（直線＝組平均 ${P.mean.toFixed(2)}）</span><span></span></div>
     <div class="g-bars">${order.map(i=>`<div class="g-row${flag(i)}">${rowName(i)}${barR(P.R[i],P.mean)}</div>`).join('')}</div></div>`,
     `#02 層數錯誤，仍得 R = ${P.R[WRONG].toFixed(2)}：這個分數只看整體明暗，看不出多了一層。#04 無法執行，R = 0。`];
   if(k===2){
     const calc=(i,t)=>`<div class="g-calc${flag(i)}"><h3>#${pad(i+1)} <small>${t}</small></h3>
       ${line('自己的 R',P.R[i].toFixed(2))}${line('其他 7 條平均',P.rest[i].toFixed(2))}
       <p>( ${P.R[i].toFixed(2)} − ${P.rest[i].toFixed(2)} ) ÷ ${P.sd.toFixed(2)}</p><strong class="${P.A[i]>=0?'l-green':'l-red'}">Â = ${signed(P.A[i])}<span>${P.A[i]>=0?'↑ 提高機率':'↓ 降低機率'}</span></strong></div>`;
     const max=Math.max(...P.A.map(Math.abs));
     return [`<div class="g-calcs">${calc(WRONG,'3 層，層數錯')}${calc(FAILED,'無法執行')}</div>
       <div class="g-main three"><div class="g-head"><span></span><span></span><span>R</span><span></span><span>Â ＝（自己的 R − 其他 7 條平均）÷ 標準差</span><span></span></div>
       <div class="g-bars">${order.map(i=>`<div class="g-row${flag(i)}">${rowName(i)}${barR(P.R[i],P.mean)}${barA(P.A[i],max)}</div>`).join('')}</div></div>`,
       '比同組其他結果好，就提高這種寫法的機率；比較差就降低。結果：#02 畫錯層數，卻被鼓勵。'];
   }
   const M=grpoStats(maskIoU),max=Math.max(...P.A,...M.A,...P.A.map(v=>-v),...M.A.map(v=>-v));
   return [`<div class="g-main four"><div class="g-top"><b></b><b>Reward A：外觀 proxy<small>整張圖的明暗像不像</small></b><b>Reward B：region mask IoU<small>每一層的位置與形狀對不對</small></b></div>
     <div class="g-head"><span></span><span></span><span>R</span><span></span><span>Â</span><span></span><span class="gap"></span><span>R</span><span></span><span>Â</span><span></span></div>
     <div class="g-bars">${order.map(i=>`<div class="g-row${flag(i)}">${rowName(i)}${barR(P.R[i])}${barA(P.A[i],max)}<span></span>${barR(M.R[i])}${barA(M.A[i],max)}</div>`).join('')}</div></div>`,
     `同樣 8 個結果，只換 reward：#02 的 Â 由 ${signed(P.A[WRONG])} 變為 ${signed(M.A[WRONG])}，更新方向反轉。第 ${pageNo('tem')} 頁採用 Reward B。`];
 }
 function shortDims(a){return `${a[0]} 層 · ${looks[a[4]||'normal']}`}
 function filmView(){
   const f=films[selected];
   const version=Math.min(2,Math.floor((k-1)/2)),src=k===0?'// 等待初稿':f[version]?program(f[version]):broken([2,80,190,64]);
   const p=k<2?null:k>=6?run(src):model(f[Math.floor(k/2)-1]);
   const bad=!f[2]&&k>=6;
   const note=bad?'提交無效，R = 0。':k===7?'提交有效，計算 terminal reward。':k===0?'先看目標影像，準備寫出第一版。':k%2?'程式已修改，下一步執行並檢查畫面。':`這一版呈現${looks[p.look||'normal']}。對照目標，檢查層數、間距與右側第 2 層的尺寸。`;
   return [pair(p,'軌跡 #'+pad(selected+1),codeBox(src,'Policy 動作 · '+labels[k],line('R（外觀 proxy）',k===7?fmt(score(p)):'等候提交')+button('back','← 回到 8 條 rollout'),bad,version>0?program(f[version-1]):''),{blank:bad?'×　第 3 行缺少 ]':'等待第一版'}),note];
 }
 // One table for the whole page: every step adds one measurement of the same three candidates.
 const variants=[mid,[2,55,170,74],[2,64,144,54]];
 const challenges=[
   ['看起來像，尺寸卻是錯的','外觀 reward 看整張圖，CD 差幾 px 可能看不出來','reward 加上 CD 和 mask IoU','下一步示範'],
   ['標準答案不好拿','真實影像沒有程式參數可以當 GT，要靠人標 mask 或量測','先用程式生成的影像訓練，再用少量標註驗證',''],
   ['真實 TEM 影像更難','雜訊、對比、樣品厚度都會變，不像論文評測用的圖','先比輪廓和尺寸，不直接比灰階',''],
   ['資料不能外傳','製程影像不能送到外部模型的 API','在公司內部署 27B 等級的開源模型','']];
 function limitsView(){
   if(k===0)return [`<div class="is-grid">${challenges.map(([t,p,d,go],i)=>`<${go?'button data-act="step1"':'div'} class="is-card${go?' hot':''}"><b class="is-n">${'①②③④'[i]}</b><h3>${t}</h3><p>${p}</p><p class="is-do"><b>可能的方向</b>${d}</p>${go?`<em>${go} →</em>`:''}</${go?'button':'div'}>`).join('')}</div>`,
     '這四點是我們的推測，還沒有實驗驗證。第 ① 點可以直接示範：同樣三個候選，換一種量法，最佳答案就不同。'];
   return limitsTable(k-1);
 }
 function limitsTable(k){
   const C=variants.map(model),all=[GT,...C],T=p=>p.stacks[1][1].h;
   const ruler=(p,gt)=>{
     const a=NSX.geometry(p)[1][1],x=a.x+a.w/2+22,y=a.y-a.h/2,c=gt?NS_GT:'#9cc0ff';
     return `<path d="M${x-9} ${y}h18m-9 0v${a.h}m-9 0h18" stroke="${c}" stroke-width="3" fill="none"/><text x="${x+14}" y="${a.y+8}" fill="${c}" font-size="23" font-weight="700" style="paint-order:stroke;stroke:#101214;stroke-width:5px">${a.h}</text>`;
   };
   const pics=all.map((p,i)=>`<div>${tag(!i,i?'候選 '+'ABC'[i-1]:'')}${k===1?image(p,!i,true,0,ruler(p,!i)):image(p,!i,false,k===0?3:1)}</div>`).join('');
   const iou=C.map(p=>NSX.maskIoU(p,GT)),err=C.map(p=>Math.abs(T(p)-T(GT)));
   const bestT=err.indexOf(Math.min(...err)),bestI=iou.indexOf(Math.max(...iou));
   const row=(n,title,unit,gt,cells,best)=>`<div class="m-row${k===n?' now':''}${k<n?' later':''}"><div class="m-name"><b>${title}</b><span>${unit}</span></div>
     <div class="m-cell">${gt}</div>${cells.map(([v,d],i)=>`<div class="m-cell${i===best?' best':''}"><b>${v}</b><span>${i===best?'✓ 最佳':d}</span></div>`).join('')}</div>`;
   const gap=p=>p.gap===GT.gap?'間距正確':`間距少 ${GT.gap-p.gap} px`;
   return [`<div class="m-table"><div class="m-row pics"><div class="m-name"><b>${['整張圖','放大右上層','疊上 GT 輪廓'][k]}</b><span>${['三個候選看起來都對','直線標示厚度（px）','黃虛線＝GT，藍＝候選'][k]}</span></div>${pics}</div>
     ${row(0,'外觀像不像？','全域灰階相似度 ↑','參考',C.map(p=>[fmt(score(p)),'分不出差別']),-1)}
     ${row(1,'厚度對不對？','右上層厚度誤差（CD）↓',T(GT)+' px',C.map((p,i)=>[err[i]+' px',`實際 ${T(p)} px`]),bestT)}
     ${row(2,'整體結構對不對？','全部片層的 mask IoU ↑','間距 '+GT.gap+' px',C.map((p,i)=>[iou[i].toFixed(2),gap(p)]),bestI)}</div>`,
     ['三個候選的外觀分數都是 1.00。如果 reward 只看外觀，它們一樣好。',
      `量右上層厚度，差別就出現了：${'ABC'[bestT]} 完全正確，A 少 ${err[0]} px，C 少 ${err[2]} px。`,
      `量整體結構，最佳的換成 ${'ABC'[bestI]}：B 厚度正確，但${gap(C[1])}。每一項都只看到一部分，reward 要同時看尺寸與結構。`][k]];
 }

 function draw(){
   pictures=[];
   const [view,note]=[mapView,sftView,rewardView,selected<0?groupView:filmView,limitsView,reward3View,()=>framed(exam2D()),()=>framed(exam3D())][page]();
   const work=host.querySelector('.l-work');
     work.className='l-work '+(page===2||page>=4||page===0?'lecture':page===3&&selected<0?(k===0?'group':k===3?'group wide':'group bars'):'compare');
     work.innerHTML=view+(note?`<div class="l-note" aria-live="polite"><b>${labels[k]}</b>${note}</div>`:'');
   paint();paintReward();
   const foot=host.querySelector('.l-player');
   foot.innerHTML=`<div class="l-track">${labels.map((t,i)=>`<button data-act="step${i}" class="${i===k?'now':i<k?'past':''} ${page===1&&loss?(maskSteps[i]?'learn':'ctx'):''}"><small>${pad(i+1)}</small> ${t}${page===1&&loss?`<em>${maskSteps[i]===null?'資料篩選':maskSteps[i]?'計入 loss':'context'}</em>`:''}</button>`).join('')}</div>
   <div class="l-tools">${button('reset','↺ 重播')}${button('prev',k===0?(selected>=0?'返回總覽':'◀ 上一頁'):'◀ 上一步')}${button('play',auto?'Ⅱ 暫停':'▶ 播放',true)}${button('next',k===labels.length-1?(selected>=0?'返回總覽':'下一頁 ▶'):'下一步 ▶')}<b>${pad(k+1)} / ${pad(labels.length)}</b>
   <span>播放速度</span>${[0.5,1,2].map(v=>button('rate'+v,v+'×',speed===v)).join('')}
   <span>${page===3&&selected>=0?'單條回放 · Esc 返回':'← → 逐步播放　｜　點時間軸跳轉'}</span></div>`;
 }
 function pause(){clearTimeout(timer);auto=false}
 function schedule(){
   if(k===labels.length-1)pause();
   if(auto)timer=setTimeout(()=>{if(auto)seek(k+1,true)},(page===2||page===4||page===5?6500:2600)/speed);
 }
 function seek(i,play=false){
   pause();auto=play;
   if(page===3&&selected>=0){
     if(i<0||i>=labels.length)return exitFilm();
     k=Math.max(0,Math.min(i,labels.length-1));schedule();draw();return;
   }
   if(i<0)return prev();
   if(i>=labels.length)return next();
   advancing=true;go(cur,i+1);advancing=false;
 }
 let advancing=false;
 function exitFilm(){selected=-1;labels=steps[3];seek(back)}
 ids.forEach(id=>{
   const root=$(id).querySelector('.lab5');
   root.innerHTML='<div class="l-work"></div><div class="l-player"></div>';
   root.addEventListener('click',e=>{
     const b=e.target.closest('[data-act]');if(!b)return;
     const a=b.dataset.act,n=Number(a.match(/[\d.]+$/)?.[0]);
     if(a==='play'){
       if(auto){pause();draw();return}
       if(k===labels.length-1)return seek(0,true);
       auto=true;schedule();draw();return;
     }
     if(a==='reset'){rw=rewardState();mode=0;return seek(0,true)}
     if(a==='next'||a==='prev')return seek(k+(a==='next'?1:-1));
     if(a.startsWith('step'))return seek(n);
     if(a.startsWith('rate')){speed=n;clearTimeout(timer);schedule();draw();return}
     pause();
     if(a.startsWith('mode'))mode=n;
     if(a==='loss')loss=!loss;
     if(a.startsWith('cand'))rw.cand=n;
     if(a.startsWith('mug'))rw.mug=n;
     if(a.startsWith('gate'))rw.checks[n]=!rw.checks[n];


     if(a.startsWith('film')){selected=n;back=k;labels=replay;return seek(0)}
     if(a==='back')return exitFilm();
     draw();
   });
   root.addEventListener('input',e=>{
     const t=e.target;
     if(t.hasAttribute('data-rval')){
       pause();root.querySelector('[data-act=play]').textContent='▶ 播放';
       rw.vals[+t.dataset.rval]=+t.value/100;t.nextElementSibling.textContent=dec(+t.value/100);
       if(page===5)root.querySelector('.r-d').textContent=dec(depthScore(rw.vals[2]));
       root.querySelector('.r-result').outerHTML=resultHTML();return;
     }
     if(t.hasAttribute('data-dp')){
       pause();root.querySelector('[data-act=play]').textContent='▶ 播放';
       rw.dp[+t.dataset.dp]=+t.value/100;t.nextElementSibling.textContent=dec(+t.value/100);
       root.querySelector('.d-out').outerHTML=depthOut(depthCalc());paintReward();
     }
   });
 });
 document.addEventListener('slide',()=>{pause();rw=rewardState();selected=-1;mode=0;loss=true});
 document.addEventListener('step',e=>{
   if(!advancing)pause();
   page=ids.indexOf(e.detail.id);if(page<0)return;
   selected=-1;host=$(ids[page]).querySelector('.lab5');labels=steps[page];k=e.detail.st-1;
   if(page===4)mode=0;
   if(page===2&&k>0)rw.checks.fill(true);
   schedule();draw();
 });
 window.addEventListener('keydown',e=>{
   if(selected<0||!$('overview').hidden||e.metaKey||e.altKey||e.ctrlKey)return;
   if(e.key==='Escape')exitFilm();
   else if(['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.key))seek(k+(['ArrowRight','PageDown'].includes(e.key)?1:-1));
   else return;
   e.preventDefault();e.stopImmediatePropagation();
 },true);
});
