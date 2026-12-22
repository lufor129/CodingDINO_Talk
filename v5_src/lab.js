/* Post-training lab. One reference, deterministic programs and cached TEM frames. */
SAFE('TEM lab',()=>{
 const ids=['ptmap','sft','reward','grpo','hack'], GT=NS_TRUE;
 const steps=[
 ['章節導覽','老師示範','篩選','SFT','八次嘗試','Reward','GRPO'],
 ['寫初稿','渲染比對','改層數','改尺寸','篩選＋Loss'],
 ['提交檢查','2D 外觀','3D 深度','截面示範'],
 ['取樣','初稿','修改','提交','評分','相對優勢','更新方向','逐步歸因'],
 ['尺寸盲選','局部 vs. 全局']
 ];
 // Toy scores are shown to two decimals: the 4×4 grey grid is a teaching proxy, not DINO.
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
 let page=0,k=0,mode=0,loss=true,custom=null,fixed=false,tie=false,selected=-1,back=0,speed=1,timer=0,auto=false;
 let host,labels,pictures,serial=0;
 const button=(a,t,on=false)=>`<button type="button" class="btn" data-act="${a}" aria-pressed="${on}">${t}</button>`;
 const line=(t,d)=>`<div class="l-line"><b>${t}</b><span>${d}</span></div>`;
 const gtBox=()=>nsBoxes(GT,null,{color:NS_GT,sw:7,dash:'17 10',fill:'none',halo:true,label:false});
 function image(p,gt=false,zoom=false,m=0,extra=''){
   const i=pictures.push({p,zoom})-1;
   const box=zoom?'844 304 400 204':'0 150 1331 680';
   const gen=(c,fill='none',sw=zoom?3:7)=>nsBoxes(p,null,{color:c,sw,fill,halo:!zoom,label:false});
   const ref=zoom?nsBoxes(GT,null,{color:NS_GT,sw:3,dash:'8 4',fill:'none',label:false}):gtBox();
   let overlay=gt?(page===1&&k===0?'':ref):gen('#74a5ff');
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
 const tag=(gt,t)=>`<div class="l-tag ${gt?'gold':'blue'}"><strong>${gt?(page===4?'GT　尺寸已知':'目標影像'):'生成　Generated'}</strong><span>${t}</span></div>`;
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
 // Hold all parameters fixed except the last height edit.
 function attributionView(A){
   const seq=attempt(5), end=seq[2],without=[...end];without[3]=seq[1][3];
   const adv=`${A[5]>=0?'+':''}${A[5].toFixed(2)}`;
   const paths=[['初稿',seq[0]],['修正層數',seq[1]],['最後提交',end]];
   const cd=a=>Math.abs(a[3]-GT.stacks[1][1].h);
   return [`<div class="p-attr"><div><h3>訓練時 · 第 6 條軌跡 <small>最終 R = ${fmt(score(model(end)))}</small></h3>
   <div class="p-sequence">${paths.map(([name,a])=>`<div>${image(model(a))}<b>${name}</b><small>動作共用 Â = ${adv}</small></div>`).join('')}</div>
   <p>同一條軌跡裡，所有模型產生的 token 共用同一個相對優勢。這個值無法告訴我們，層數和厚度各貢獻了多少。</p></div>
   <div><h3>事後檢查 · 只改右上層厚度 <small>額外示範</small></h3>
   <div class="p-sequence">${[without,end].map((a,i)=>`<div>${image(model(a),false,true,1)}<b>${i?'採用':'撤回'}厚度修改 · ${a[3]} px</b><small>與目標相差 ${cd(a)} px</small></div>`).join('')}</div>
   <p>其他參數保持不變，把厚度從 ${without[3]} px 改到 ${end[3]} px，誤差減少 ${cd(without)-cd(end)} px。這是額外重跑的結果。</p></div></div>`,
   '單看終局分數無法歸因。要驗證某一步，就固定其他條件，分別執行保留與撤回該修改的版本。'];
 }

 function mapView(){
   const info=[
    '一條 rollout 會跑了。論文沒有用 TEM 訓練；這裡把它的流程套在我們的模擬截面上，看訓練怎麼讓模型越寫越好。點頁碼可直接跳段。',
    '老師先寫出初稿，和目標影像比對，再修正層數、直柱與右上層尺寸。',
    '只保留最後成功執行、渲染完整的軌跡，過程中的修錯紀錄也會留下。',
    '學生模仿這些操作，學會寫程式、檢查渲染結果和修正錯誤。',
    '同一個學生模型對同一張目標影像各自嘗試八次，每次都能多輪修改。',
    '每次只評最後提交。有效程式比較重建結果與目標影像，無效提交得 0 分。',
    'GRPO 比較八次提交的相對表現，再更新學生模型。下一頁先從老師開始。'
   ];
   const active=n=>k===n?' current':'';
   const link=(n,id,title,q,sub,preview='')=>`<button class="road-link${active(n)}" data-goid="${id}" aria-label="第 ${pageNo(id)} 頁 ${title}，${q}">
     <span class="road-title"><b>${pageNo(id)}</b>${title}<span>↗</span></span>
     ${preview}<strong>${q}</strong><small>${sub}</small></button>`;
   const arr='<span class="road-arrow" aria-hidden="true">→</span>';
   return [`<div class="road">
     <div class="road-ref">${tag(true,'')}${image(GT,true)}<b>同一張截面（模擬）</b><small>右上層厚度 74 px</small></div>
     <svg class="road-fork" viewBox="0 0 44 400" aria-hidden="true"><path d="M0 200H16V100H39 M16 200V300H39 M31 93L39 100L31 107 M31 293L39 300L31 307"/></svg>
     <div class="road-lanes">
       <div class="road-line">
         <div class="road-demo${active(1)}"><b>老師示範</b><div>${[base,retry,exact].map((a,i)=>mini(a,['初稿','修正層數','修正尺寸'][i])).join('')}</div></div>
         ${arr}<div class="road-filter${active(2)}"><b>篩選操作紀錄</b><span>✓ 最後執行成功</span><span>✓ 完整渲染</span></div>${arr}
         ${link(3,'sft','SFT','學生怎麼學？','模仿老師整段操作')}
       </div>
       <div class="road-bridge"><svg viewBox="0 0 910 36" aria-hidden="true"><path d="M798 0V18H190V32M182 24L190 32L198 24"/></svg><b>學生開始獨立練習</b></div>
       <div class="road-line">
         <div class="road-demo${active(4)}"><b>學生嘗試 8 次</b><div class="road-eight">${films.map((f,i)=>mini(f[2],k<5?'#'+(i+1):fmt(score(modelOrNull(f[2]))))).join('')}</div></div>
         ${arr}${link(5,'reward','Reward','重建有多像？','比較 2D、3D 評分')}${arr}
         ${link(6,'grpo','GRPO','哪些做法要加強？','比較八次提交的分數')}
       </div>
       <div class="road-loop"><svg viewBox="0 0 900 45" aria-hidden="true"><path d="M795 0V25H191V4M182 14L191 4L200 14"/></svg><b>更新學生模型，進入下一輪</b></div>
     </div>
     <div class="road-end">${arr}</div>
     ${link(7,'hack','Challenges','高分能通過驗收嗎？','局部尺寸 vs. 全局結構',image(model(mid),false,true,1))}
   </div>`, info[k]];
 }
 const modelOrNull=a=>a?model(a):null;
 // Five steps: only what SFT adds beyond the p.13 rollout (which already showed a syntax error).
 const sfText=[
 '老師先寫初稿：畫成三層，右側中層又寬又薄，對比也設得太強。',
 '渲染後和目標比：結構上多一層、少了中央直柱；成像上對比過強。',
 '改成兩層、補上直柱。結構對了一半，卻出現掃描條紋，右上層也太薄。',
 '放大右上層：寬了 56 px、薄了 30 px。改成 170 × 74 px，並去掉條紋。',
 '最後一版執行成功、完整渲染，整條紀錄留給學生模仿：紫色是要學的動作，灰色是環境回傳。'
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
 const maskSteps=[1,0,1,1,0];
 function sftView(){
   const src=program(k<2?base:k===2?retry:exact);
   const old=k===0?'':k===1?program(base):k===2?program(base):k===3?program(retry):program(exact);
   const p=k===0?null:k===1?model(base):k<4?model(retry):model(exact);
   const zoom=k===3,ver=k===0?-1:k===1?0:k<4?1:2;
   const note=['寫初稿','render() → 看圖比較','改層數、補直柱','放大右上層 → 改尺寸','<b class="l-green">✓ 執行成功、完整渲染 → 保留</b>'][k];
   const aside=codeBox(src,'老師的截面程式 · px',line('狀態',note),false,old)+issueBox(ver)
     +`<div class="l-mask">${button('loss','Loss 標記',loss)} ${loss?(maskSteps[k]?'紫色 · 老師的動作（算 loss）':'灰色 · 環境回傳（不算 loss）'):'點開查看學習目標'}</div>`
     +'<div class="l-real"><b>論文實測 · Table 3</b>VFIG render 成功率：基底 0.650 → SFT 0.488 → RL 1.000。只做 SFT 反而下降，RL 之後全部能渲染。</div>';
   const extra=k===1?nsBoxes(p,(s,l)=>l===2,{color:'#ff695d',sw:10,label:false,halo:true}):'';
   return [pair(p,k===0?'準備中':k===1?'第 1 版':k<4?'第 2 版':'最終版',aside,{zoom,extra,blank:'等待執行程式'}),sfText[k]];
 }
 function features(p){
   return `<div class="l-grid">${frame(p).vec.map(v=>`<i style="background:rgb(${v} ${v} ${v})"></i>`).join('')}</div>`;
 }
 const samples=[null,base,[2,82,226,44,'bands'],mid,exact];
 // Paper calculations use illustrative inputs, separate from the local TEM proxy.
 const rewardState=()=>({checks:[true,true,true],vals:[.92,.82,.96],tem:1});
 let rw=rewardState();
 const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
 const dec=x=>x.toFixed(2);
 const depthScore=mae=>Math.max(0,Math.min(1,1-mae/2));
 const valid=()=>rw.checks.every(Boolean);
 const gateNames=['finish 明確提交','提交版本執行成功','完整渲染指定畫面'];
 function totals(){
   const [a,b,e]=rw.vals,d=depthScore(e);
   return [avg([a,b]),avg([a,b,d])];
 }
 function rewardIntro(){
   const lane=(is3,title,types)=>`<button class="r-lane" data-act="step${is3?2:1}">
      <span><b>${title}</b><small>${types}</small></span>
      <span class="r-chips"><i>DINOv2</i><i>DINOv3</i>${is3?'<i>相對深度</i>':''}</span>
      <span>${is3?'(a₂ + a₃ + d) / 3':'(a₂ + a₃) / 2'}<small>${is3?'三項各佔 ⅓':'兩項各佔 ½'}　↗</small></span></button>`;
   return [`<div class="r-intro">
    <div><h3>① 最後一次提交 <small>點選切換</small></h3>
    ${gateNames.map((t,i)=>`<button class="r-check ${rw.checks[i]?'':'off'}" aria-pressed="${rw.checks[i]}" data-act="gate${i}"><b>${rw.checks[i]?'✓':'×'}</b>${t}</button>`).join('')}
    <strong class="${valid()?'l-green':'l-red'}">${valid()?'通過　→　比較影像':'未通過　→　R = 0'}</strong></div>
    <div class="r-branches ${valid()?'':'muted'}"><h3>② 根據程式類型選擇評分器 <small>點選任一列試算</small></h3>
    ${lane(false,'2D 與其他程式','例如 SVG、HTML')}${lane(true,'3D 程式','Three.js、Blender')}
</div></div>`,
    valid()?'每條軌跡只得到一個最終分數。修改後要重新執行，過程中的預覽不累計。':'任一條件未通過，整條軌跡得 0 分。切到下一步將使用有效提交示範評分。'];
 }
 function resultHTML(){
   const [a,b,e]=rw.vals,is3=k===2,s=totals()[+is3];
   return `<div class="r-result"><b>單幀試算</b><span>(${dec(a)} + ${dec(b)}${is3?' + '+dec(depthScore(e)):''}) / ${is3?3:2}</span><strong>R = ${s.toFixed(3)}</strong></div>`;
 }
 function scoreView(){
   const is3=k===2;
   const knob=(i,t)=>`<label class="r-knob"><b>${t}</b><input type="range" min="${i===2?0:-100}" max="${i===2?250:100}" value="${Math.round(rw.vals[i]*100)}" data-rval="${i}" aria-label="${t}"><output>${dec(rw.vals[i])}</output></label>`;
   return [`<div class="r-detail"><div><h3>${is3?'Three.js · Blender':'SVG · HTML 等'}<small>論文 Fig. 1</small></h3>
   <div class="r-pics"><b>GT　目標影像</b><b>生成　最終渲染</b></div>
   <img class="r-photo" src="img/g_${is3?'cactus':'surf'}.jpg" alt="${is3?'仙人掌盆栽與 Three.js':'衝浪照片與 SVG'} 重建對照">
   <div class="r-sub">兩張完整影像各自送入同一組凍結模型</div></div>
   <div class="r-encoders"><h3>外觀相似度　a₂、a₃ <small>滑桿為示例值，未執行模型推論</small></h3>
   <div class="r-chain">整張圖　→　凍結 encoder 的全圖特徵　→　兩張圖特徵的 cosine</div>
   ${knob(0,'a₂　DINOv2-L')}${knob(1,'a₃　DINOv3-L/16')}
   ${is3?`<div class="r-depth"><b>Depth Anything V2 Small</b>　各估一張相對深度圖，分別正規化
    ${knob(2,'深度平均絕對誤差')}<div>深度一致性 d = clip(1 − 誤差 / 2, 0, 1) = <b class="r-d">${dec(depthScore(rw.vals[2]))}</b></div></div>`:
    '<div class="r-depth"><b>兩個模型各自比對目標和生成圖</b><br>先在 DINOv2 內比一次，再在 DINOv3 內比一次。兩個相似度等權平均，這條分支不計深度。</div>'}
   ${resultHTML()}</div></div>`,is3?'兩張深度圖各自正規化後逐像素比較：誤差越小，d 越高（正規化細節見講稿）。':'即使 SVG 畫的是立體物件，仍用兩個外觀分數。切到 3D 試算，觀察同一組外觀分數加入深度後的變化。'];
 }
 function rewardView(){
   if(k===0)return rewardIntro();
   if(k<3)return scoreView();

   return temScoreView();
 }

 // Presets only: four candidate submissions plus one failed submission.
 function temScoreView(){
   const a=samples[rw.tem],p=modelOrNull(a);
   const aside=`<h3>選一個候選提交 ${button('valid',a?'模擬提交失敗':'恢復有效提交')}</h3>
   <div class="l-paper">${['初稿','改層數','調間距','修尺寸'].map((t,i)=>button('tem'+(i+1),t,rw.tem===i+1)).join('')}</div>
   ${a?line('這一版',`${a[0]} 層 · ${looks[a[4]||'normal']}${a[0]===3?'　<b class="l-red">層數錯</b>':''}`):line('這一版','<b class="l-red">提交失敗 → R = 0</b>')}
   <p class="l-hint">初稿明明多一層，玩具 R 仍有 ${fmt(score(model(base)))}：整張灰階的相似度，對層數不敏感。第 ${pageNo('grpo')} 頁會再遇到它。</p>`;
   const out=`<div class="l-score">${p?`<b>有效提交</b> → 目標 ${features(GT)}　生成 ${features(p)} → 4 × 4 灰階網格 → cosine`:'<b class="l-red">無效提交</b> → 跳過特徵比較'} <strong>玩具 R　${fmt(score(p))}</strong><small>教學近似，非 DINO</small></div>`;
   return [pair(p,a?'候選提交':'提交失敗',aside,{blank:'×　程式執行失敗'})+out,''];
 }
 function attempt(i){
   if(tie)return [base,retry,mid];
   if(fixed&&i===3)return [films[3][0],films[3][1],[2,80,190,64]];
   return films[i];
 }
 // The rescore toggle swaps the toy grey-level reward for a region-mask IoU on the same eight submissions.
 let maskR=false;
 const rScore=a=>{const p=modelOrNull(a);return maskR?(p?NSX.maskIoU(p,GT):0):score(p)};
 function barsView(arr,R,A,sum,sd){
   const mean=sum/8,amax=Math.max(1e-6,...A.map(Math.abs)),order=R.map((_,i)=>i).sort((x,y)=>R[y]-R[x]||x-y);
   const flag=i=>k===6&&i===1;
   const strip=arr.map((a,i)=>`<button class="g-thumb${flag(i)?' flag':''}" data-act="film${i}" aria-label="回放第 ${i+1} 條"><b>#${pad(i+1)}</b>${a?image(model(a)):'<div class="l-empty">×</div>'}</button>`).join('');
   const rows=order.map(i=>{
     const a=arr[i],r=R[i],v=A[i],w=Math.abs(v)/amax*48;
     const lab=k===6?(v>0?'↑ 加強 ':v<0?'↓ 抑制 ':'持平 '):'';
     return `<div class="g-row${flag(i)?' flag':''}"><b>#${pad(i+1)}</b><span class="g-desc">${a?shortDims(a):'× 提交失敗'}</span>
     <span class="g-r"><i style="width:${(r*100).toFixed(1)}%"></i><em style="left:${(mean*100).toFixed(1)}%"></em></span><span class="g-v">${r.toFixed(2)}</span>
     <span class="g-a">${k>=5?`<i class="${v>=0?'pos':'neg'}" style="${v>=0?'left':'right'}:50%;width:${w.toFixed(1)}%"></i>`:''}</span>
     <span class="g-v ${v>0?'l-green':v<0?'l-red':''}">${k>=5?lab+(v>=0?'+':'−')+Math.abs(v).toFixed(2):''}</span></div>`;
   }).join('');
   return `<div class="g-main"><div class="g-strip">${strip}</div>
     <div class="g-head"><b></b><span></span><span>R　${maskR?'region mask IoU':'玩具 R（4×4 灰階）'}　｜　灰線＝組平均 ${mean.toFixed(2)}</span><span></span><span>${k>=5?'Â（leave-one-out）':''}</span><span></span></div>
     <div class="g-bars">${rows}</div></div>`;
 }
 function groupView(){
   const stage=Math.min(2,k-1),arr=films.map((_,i)=>attempt(i)[stage]);
   const R=arr.map(rScore);
   const sum=R.reduce((x,y)=>x+y,0),sd=tie?0:Math.sqrt(R.reduce((s,r)=>s+(r-sum/8)**2,0)/7);
   const A=R.map(r=>sd?(r-(sum-r)/7)/(sd+1e-6):0);
   if(k===7)return attributionView(A);
   if(k>=4){
     const n=['每條只用最後提交計分。無效提交為 0，會拉低組內平均。',
       'Â =（本條 R − 其餘七條平均）÷（組內樣本標準差 + 10⁻⁶）：leave-one-out baseline。',
       '正值加強、負值抑制。紅框的 #02 還是三層，卻拿 '+fmt(R[1])+'、被加強：灰階相似度看不見層數。按「改用 region mask 重算」。'];
     const m=['R 改成 region mask 的 IoU：噪點、霧化這些成像條件不再影響分數，層數錯直接扣分。',n[1],
       '同八條改用 region mask 重算：#02 的 Â 變成 '+(A[1]>=0?'+':'−')+Math.abs(A[1]).toFixed(2)+'。reward 換到結構空間，就看得到層數；這就是第 '+pageNo('tem')+' 頁的做法。'];
     return [`<div class="l-ref">${tag(true,'')}${image(GT,true)}
     <h3>同一模型 × 8 次嘗試</h3>${line('平均 R',fmt(sum/8))}${line('標準差 σ',fmt(sd))}
     <div class="l-mask">${button('maskR',maskR?'↺ 改回玩具 R':'改用 region mask 重算',maskR)}</div>
     <div class="l-mask">${button('tie',tie?'還原八次嘗試':'全組同分',tie)} ${button('fail',fixed||tie?'一條失敗':'修復第 4 條')}</div></div>
     ${barsView(arr,R,A,sum,sd)}`,tie?'八條都交出相同的結果。標準差與相對優勢均為 0，這一組無法提供更新方向。':(maskR?m:n)[k-4]];
   }
   const cards=arr.map((a,i)=>{
     const sign=A[i]>0?'＋':A[i]<0?'−':'';
     const msg=k<5?'':`<b class="${A[i]>0?'l-green':A[i]<0?'l-red':''}">${k===6?(A[i]>0?'↑ 加強 ':A[i]<0?'↓ 抑制 ':'持平 '):'Â '}${sign}${Math.abs(A[i]).toFixed(2)}</b>`;
     return `<button class="l-run" data-act="film${i}" aria-label="回放第 ${i+1} 條"><div><b>#${pad(i+1)}　生成</b><span>▶ 回放</span></div>
     ${a?image(model(a)):`<div class="l-empty">${k===0?'等待生成':'× 提交失敗'}</div>`}
     <div><span>${k>=4?'R '+fmt(R[i]):k===0?'尚未執行':a?shortDims(a):'語法錯誤'}</span>${msg}</div></button>`;
   }).join('');
   const info=['同一模型接受相同目標。八個編號代表八次獨立嘗試。','先看清晰度、明暗和顆粒，再數層數。點任一張可回放這條軌跡。','第 2、7 條仍有三層。第 5 條少了直柱，第 8 條有明顯噪點。','第 4 條最後修改時少了括號，提交無效。','每條只用最後提交計分。無效提交為 0，會拉低組內平均。','Â =（本條分數 − 其餘七條平均）÷（組內樣本標準差 + 10⁻⁶）','正值加強、負值抑制。只看最終分數，無法判斷哪一步改對了。下一步只撤回一次修改來驗證。'];
   return [`<div class="l-ref">${tag(true,'')}${image(GT,true)}
     <h3>同一模型 × 8 次嘗試</h3>${line('平均 R',k<4?'等待提交':fmt(sum/8))}
     ${line('標準差 σ',k<4?'—':fmt(sd))}
     <div class="l-mask">${button('tie',tie?'還原八次嘗試':'全組同分',tie)} ${button('fail',fixed||tie?'一條失敗':'修復第 4 條')}</div></div>
     <div class="l-cards">${cards}</div>`,tie?'八條都交出相同的結果。標準差與相對優勢均為 0，這一組無法提供更新方向。':fixed?'修復第 4 條後，平均分上升。第 5 條的霧化影像沒變，更新方向卻從加強轉為抑制。':info[k]];
 }
 function shortDims(a){return `${a[0]} 層 · ${looks[a[4]||'normal']}`}
 function filmView(){
   const f=attempt(selected);
   const version=Math.min(2,Math.floor((k-1)/2)),src=k===0?'// 等待初稿':f[version]?program(f[version]):broken([2,80,190,64]);
   const p=k<2?null:k>=6?run(src):model(f[Math.floor(k/2)-1]);
   const bad=!f[2]&&k>=6;
   const note=bad?'提交失敗，這條軌跡得 0 分。':k===7?'最後一版執行成功，計算這條軌跡的分數。':k===0?'先看目標影像，準備寫出第一版。':k%2?'程式已修改，下一步執行並檢查畫面。':`這一版呈現${looks[p.look||'normal']}。對照目標，檢查層數、間距與右側第 2 層的尺寸。`;
   return [pair(p,'軌跡 #'+pad(selected+1),codeBox(src,'學生操作 · '+labels[k],line(maskR?'R（mask IoU）':'玩具 R',k===7?fmt(maskR?(p?NSX.maskIoU(p,GT):0):score(p)):'等候提交')+button('back','← 回到八次嘗試'),bad,version>0?program(f[version-1]):''),{blank:bad?'×　第 3 行缺少 ]':'等待第一版'}),note];
 }
 // Challenges: separate the visual score, measurement accuracy and ambiguity of a projection.
 const challengeState=()=>({pick:-1,show:false,local:true,yaw:42,credit:false});
 let ch=challengeState();
 const variants=[mid,[2,55,170,74],[2,64,144,54]];
 function challengeView(){
   if(k===0){
     const candidates=variants.map(model);
     const panels=[GT,...candidates].map((p,i)=>{
       const choice=i-1,cd=Math.abs(p.stacks[1][1].h-74);
       const metrics=ch.show?`<div class="c-metrics">${line('全域相似度',i?fmt(score(p)):'參考影像')}${line('Mask IoU',i?NSX.maskIoU(p,GT).toFixed(3):'參考輪廓')}${line('右上層厚度',p.stacks[1][1].h+' px')}</div>`:'';
       return `<div class="c-candidate">${tag(!i,i?'候選 '+'ABC'[choice]:'固定參考')}${image(p,!i,false,i&&ch.show?1:0)}${metrics}
       ${i?ch.show?`<strong class="${cd?'l-red':'l-green'}">${choice===ch.pick?'你選的 · ':''}厚度誤差 ${cd} px</strong>`:button('pick'+choice,(choice===ch.pick?'✓ 已選 ':'選擇 ')+'ABC'[choice],choice===ch.pick):button('reveal',ch.show?'重新作答':'揭曉答案',!ch.show)}</div>`;
     }).join('');
     return [`<div class="c-quiz"><h3>哪一張的右上層厚度最接近 GT？<small>先選 A、B 或 C，再揭曉量測值</small></h3><div>${panels}</div></div>`,
       ch.show?`${ch.pick<0?'':ch.pick===1?'答對了。':'你選了 '+'ABC'[ch.pick]+'。'}B 的厚度與 GT 相同。A 的厚度少了 12 px，整體輪廓卻更接近 GT。`:'三張都能執行。試著只憑畫面判斷，再比較全域相似度與局部尺寸的排名。'];
   }
   return tradeoffView();
 }
 function tradeoffView(){
   const [a,b]=variants.map(model),local=ch.local;
   const card=(p,i)=>{
     const cd=Math.abs(p.stacks[1][1].h-GT.stacks[1][1].h);
     const iou=NSX.maskIoU(p,GT);
     const win=local?i===2:i===1;
     return `<div class="p-case ${win?'winner':''}">${tag(!i,i?(win?'✓ 勝出　':'')+'候選 '+(i===1?'A':'B'):'固定參考')}
     ${image(p,!i,local,local?0:1)}
     <div class="p-outcome">${!i?'右上層 74 px · 間距 76 px':`右上層 ${p.stacks[1][1].h} px · 間距 ${p.gap} px`}</div>
     <div class="${local?'chosen':''}">${line('局部 · 厚度誤差 ↓',i?cd+' px':'基準')}</div>
     <div class="${!local?'chosen':''}">${line('全局 · 全部片層 IoU ↑',i?iou.toFixed(3):'基準')}</div></div>`;
   };
   return [`<div class="p-trade"><h3>同一組重建，改變驗收目標會選誰？<span>${button('local','局部 · 右上層厚度',local)} ${button('global','全局 · 整體結構',!local)}</span></h3>
     <div>${[GT,a,b].map(card).join('')}</div></div>`,
     local?'只驗右上層厚度，B 完全吻合。切換到全局，看看間距少了 21 px 對整個截面的影響。':'比較全部片層的重疊度，A 勝出，但右上層仍薄了 12 px。局部和全局會選出不同的贏家：兩者都要驗，下一頁用 region mask 一起算。'];
 }
 // The three columns share one orthographic model. The central camera tilts up to reveal the top.
 function slabs(depth,yaw,pitch,measure){
   const t=yaw*Math.PI/180,r=pitch*Math.PI/180;
   const project=([x,y,z])=>[180+x*Math.cos(t)+z*Math.sin(t),86+y*Math.cos(r)+(x*Math.sin(t)-z*Math.cos(t))*Math.sin(r)];
   const face=(points,color)=>`<polygon points="${points.map(v=>project(v).join(',')).join(' ')}" fill="${color}" stroke="#172334" stroke-width="1.5"/>`;
   const w=105,d=depth/2;
   const layer=y=>{
     const a=[-w,y,-d],b=[w,y,-d],c=[w,y,d],e=[-w,y,d];
     const down=([x,h,z])=>[x,h+27,z];
     return face([a,b,down(b),down(a)],'#e3e9f0')+face([b,c,down(c),down(b)],'#8296ac')+face([a,b,c,e],'#afbdcd');
   };
   const x=180-measure/2;
   return `<svg viewBox="0 0 360 185" role="img" aria-label="雙層薄片，水平旋轉 ${yaw} 度">
     ${layer(18)}${layer(-45)}
     ${measure?`<path d="M${x} 144v12m0 -6h${measure}m0 -6v12" stroke="#e7efff" stroke-width="2"/><text x="180" y="178" text-anchor="middle" fill="white" font-size="21">${measure}</text>`:''}</svg>`;
 }
 function projectionView(){
   const row=(depth,i)=>`<div class="p-angle-row"><strong>${i?'生成 B':'GT A'}</strong>${slabs(depth,0,0,210)}${slabs(depth,ch.yaw,16,0)}${slabs(depth,90,0,depth)}</div>`;
   return [`<div class="p-angle"><div class="p-angle-row"><small>示意長度</small><b>正面 · 寬度都等於 210</b><label>轉動模型 <input type="range" min="0" max="90" data-yaw value="${ch.yaw}" aria-label="轉動中間兩個模型"><output>${ch.yaw}°</output></label><b>側面 · 深度差 110</b></div>
     ${row(65,0)}${row(175,1)}</div>`,'只看左欄，兩個正面完全相同。右欄揭露生成模型向後多延伸了 110 個單位。要驗證深度，需要其他視角或量測。'];
 }

 function creditView(){
   const path=(name,seq)=>`<div class="c-route">
     <div><b>${name}</b><span>${seq.length} 次渲染</span></div>
     ${seq.map(([a,t])=>`<div class="c-frame">${mini(a,t)}</div>`).join('')}
     <div class="c-terminal"><b>${ch.credit?'R = '+fmt(score(model(seq.at(-1)[0]))):'R = ?'}</b><span>最後提交</span></div></div>`;
   return [`<div class="c-credit"><h3>同一個成品，一次成功和改三次會得幾分？${button('credit',ch.credit?'隱藏分數':'揭曉兩條軌跡的分數',true)}</h3>
   ${path('軌跡 A',[[exact,'直接提交']])}
   ${path('軌跡 B',[[base,'初稿有三層'],[null,'語法錯誤'],[retry,'仍有條紋'],[exact,'修正後提交']])}</div>`,
   ch.credit?'兩條都有效，最終畫面一致，分數相同。只看這個分數，無法分辨哪一步最有幫助，也看不出多花的渲染成本。':'兩條軌跡都在預算內完成，提交前都通過檢查。中間報錯一次，會扣掉最終分數嗎？'];
 }
 function draw(keep=false){
   pictures=[];
   const [view,note]=[mapView,sftView,rewardView,selected<0?groupView:filmView,challengeView][page]();
   const work=host.querySelector('.l-work');
   if(keep){
     const t=document.createElement('template');t.innerHTML=view;
     for(const cls of ['.l-pair','.l-score'])work.querySelector(cls).replaceWith(t.content.querySelector(cls));
   }else{
     work.className='l-work '+((page===2&&k<3)||page===4||page===0||(page===3&&selected<0&&k===7)?'lecture':page===3&&selected<0?(k>=4?'group bars':'group'):'compare');
     work.innerHTML=view+(note?`<div class="l-note" aria-live="polite"><b>${labels[k]}</b>${note}</div>`:'');
   }
   paint();
   const foot=host.querySelector('.l-player');
   foot.innerHTML=`<div class="l-track">${labels.map((t,i)=>`<button data-act="step${i}" class="${i===k?'now':i<k?'past':''} ${page===1&&loss?(maskSteps[i]?'learn':'ctx'):''}"><small>${pad(i+1)}</small> ${t}${page===1&&loss?`<em>${maskSteps[i]?'學習':'上下文'}</em>`:''}</button>`).join('')}</div>
   <div class="l-tools">${button('reset','↺ 重播')}${button('prev',k===0?(selected>=0?'返回總覽':'◀ 上一頁'):'◀ 上一步')}${button('play',auto?'Ⅱ 暫停':'▶ 播放',true)}${button('next',k===labels.length-1?(selected>=0?'返回總覽':'下一頁 ▶'):'下一步 ▶')}<b>${pad(k+1)} / ${pad(labels.length)}</b>
   <span>播放速度</span>${[0.5,1,2].map(v=>button('rate'+v,v+'×',speed===v)).join('')}
   <span>${page===3&&selected>=0?'單條回放 · Esc 返回':'← → 逐步播放　｜　點時間軸跳轉'}</span></div>`;
 }
 function pause(){clearTimeout(timer);auto=false}
 function schedule(){
   if(auto&&page===4&&((k===0&&!ch.show)||(k===1&&ch.local)||(k===2&&ch.yaw===42)||(k===3&&!ch.credit))){
     const index=k;
     timer=setTimeout(()=>{
       if(!auto)return;
       if(index===0)ch.show=true;
       if(index===1)ch.local=false;
       if(index===2)ch.yaw=90;
       if(index===3)ch.credit=true;
       schedule();draw();
     },4000/speed);return;
   }
   if(k===labels.length-1)pause();
   if(auto)timer=setTimeout(()=>{if(auto)seek(k+1,true)},(page===2||page===4?6500:2600)/speed);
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
       if(!auto&&k===labels.length-1&&page===4)ch=challengeState();
       if(auto){pause();draw();return}
       if(k===labels.length-1)return seek(0,true);
       auto=true;schedule();draw();return;
     }
     if(a==='reset'){rw=rewardState();ch=challengeState();mode=0;return seek(0,true)}
     if(a==='next'||a==='prev')return seek(k+(a==='next'?1:-1));
     if(a.startsWith('step'))return seek(n);
     if(a.startsWith('rate')){speed=n;clearTimeout(timer);schedule();draw();return}
     pause();
     if(a.startsWith('mode'))mode=n;
     if(a==='loss')loss=!loss;
     if(a==='maskR')maskR=!maskR;
     if(a==='valid'){rw.tem=rw.tem?0:1;custom=null}
     if(a.startsWith('tem')){rw.tem=n;custom=null}
     if(a.startsWith('gate'))rw.checks[n]=!rw.checks[n];

     if(a.startsWith('pick')&&!ch.show)ch.pick=n;
     if(a==='reveal'){if(ch.show)ch.pick=-1;ch.show=!ch.show}
     if(a==='local'||a==='global')ch.local=a==='local';
     if(a==='credit')ch.credit=!ch.credit;

     if(a==='tie'||a==='fail'){fixed=a==='fail'&&!fixed&&!tie;tie=a==='tie'&&!tie;return seek(Math.max(k,5))}
     if(a.startsWith('film')){selected=n;back=k;labels=replay;return seek(0)}
     if(a==='back')return exitFilm();
     draw();
   });
   root.addEventListener('input',e=>{
     const t=e.target;
     if(t.hasAttribute('data-rval')||t.hasAttribute('data-yaw')){
       pause();root.querySelector('[data-act=play]').textContent='▶ 播放';
       if(t.hasAttribute('data-yaw')){
         ch.yaw=+t.value;t.nextElementSibling.textContent=ch.yaw+'°';
         root.querySelectorAll('.p-angle-row svg:nth-child(3)').forEach((el,i)=>el.outerHTML=slabs(i?175:65,ch.yaw,16,0));
         return;
       }
       rw.vals[+t.dataset.rval]=+t.value/100;t.nextElementSibling.textContent=dec(+t.value/100);
       if(k===2)root.querySelector('.r-d').textContent=dec(depthScore(rw.vals[2]));
       root.querySelector('.r-result').outerHTML=resultHTML();return;
     }
     if(t.matches('.l-look select')){
       pause();custom=(custom||samples[rw.tem]).slice();custom[4]=t.value;draw(true);return;
     }
     if(!t.hasAttribute('data-param'))return;
     pause();custom=(custom||samples[rw.tem]).slice();custom[+t.dataset.param]=+t.value;
     if(t.dataset.param==='0')root.querySelectorAll('.l-knobs label').forEach((el,i)=>{
       if(i<2)return;
       const label=(+t.value===3?'右中層':'右上層')+(i===2?'寬度':'厚度');
       el.querySelector('span').textContent=label;el.querySelector('input').setAttribute('aria-label',label);
     });
     t.previousElementSibling.textContent=t.value+(+t.dataset.param?' px':'');draw(true);
   });
 });
 document.addEventListener('slide',()=>{pause();rw=rewardState();ch=challengeState();selected=-1;fixed=false;tie=false;mode=0;loss=true;maskR=false});
 document.addEventListener('step',e=>{
   if(!advancing)pause();
   page=ids.indexOf(e.detail.id);if(page<0)return;
   selected=-1;host=$(ids[page]).querySelector('.lab5');labels=steps[page];k=e.detail.st-1;custom=null;
   if(page===4)mode=0;
   if(page===2&&k>0)rw.checks.fill(true);
   if(page===3&&k<4){tie=false;fixed=false;maskR=false}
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
