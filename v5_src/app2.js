
/* ================= v5 demos · Part 3–6 ================= */
/* ---------- 流程圖小工具（SVG 字串） ---------- */
const FLH={'t-b':24,'t-m':21,'t-s':18};
function fnode(id,x,y,w,h,lines,cls=''){
  const L=lines.map(l=>typeof l==='string'?[l,'t-m']:l),tot=L.reduce((a,[,c])=>a+FLH[c.split(' ')[0]],0);let yy=y+h/2-tot/2;
  const tx=L.map(([t,c])=>{yy+=FLH[c.split(' ')[0]];return`<text x="${x+w/2}" y="${yy-5}" text-anchor="middle" class="${c}">${t}</text>`}).join('');
  return`<g class="nd ${cls}"${id?` data-n="${id}" tabindex="0" role="button"`:''}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>${tx}</g>`;
}
function fdia(id,cx,cy,w,h,lines,cls=''){
  const L=lines.map(l=>typeof l==='string'?[l,'t-m']:l),tot=L.reduce((a,[,c])=>a+FLH[c.split(' ')[0]],0);let yy=cy-tot/2;
  const tx=L.map(([t,c])=>{yy+=FLH[c.split(' ')[0]];return`<text x="${cx}" y="${yy-5}" text-anchor="middle" class="${c}">${t}</text>`}).join('');
  return`<g class="nd ${cls}"${id?` data-n="${id}" tabindex="0" role="button"`:''}><path class="shape" d="M${cx} ${cy-h/2}L${cx+w/2} ${cy}L${cx} ${cy+h/2}L${cx-w/2} ${cy}Z"/>${tx}</g>`;
}
const MK={'':'#8d9bab',hot:'#1f4fb5',warm:'#b3541e',bad:'#b3261e',good:'#1f7a4d'};
function defs(p){return'<defs>'+Object.entries(MK).map(([k,c])=>`<marker id="${p}-${k||'n'}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')+'</defs>'}
function fedge(p,id,d,cls=''){const k=cls.split(' ').find(c=>MK[c]!==undefined&&c)||'';return`<path class="ed ${cls}"${id?` data-e="${id}"`:''} d="${d}" marker-end="url(#${p}-${k||'n'})"/>`}
function setEdges(svg,p,hot,cls='hot'){svg.querySelectorAll('[data-e]').forEach(e=>{const on=hot.includes(e.dataset.e);e.classList.toggle(cls,on);const base=[...e.classList].find(c=>MK[c]!==undefined&&c&&c!==cls);e.setAttribute('marker-end',`url(#${p}-${on?cls:(base||'n')})`)})}
const lab=(x,y,t,cls='',a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" class="lab ${cls}">${t}</text>`;
function clickNodes(svg,f){
  svg.addEventListener('click',e=>{const g=e.target.closest('[data-n]');if(g)f(g.dataset.n,g)});
  svg.addEventListener('keydown',e=>{const g=e.target.closest('[data-n]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();f(g.dataset.n,g)}});
}
const selNode=(svg,id)=>svg.querySelectorAll('[data-n]').forEach(g=>g.classList.toggle('sel',g.dataset.n===id));
const pageNo=id=>S.findIndex(s=>s.id===id)+1;

/* ---------- 4-1 名字 ---------- */
SAFE('name',()=>{
  const svg=$('nm-svg'),P='nm';
  function draw(m){
    let s=defs(P);
    if(m==='dino'){
      s+=fnode('',20,160,130,80,[['一張圖','t-b']],'data');
      s+=fnode('',200,60,160,76,[['裁切 A','t-b'],['大範圍','t-s']],'data')+fnode('',200,264,160,76,[['裁切 B','t-b'],['局部＋色彩擾動','t-s']],'data');
      s+=fnode('',420,60,190,76,[['學生 encoder','t-b'],['被訓練','t-s']],'train')+fnode('',420,264,190,76,[['老師 encoder','t-b'],['學生的移動平均','t-s']],'frozen');
      s+=fnode('',670,160,170,80,[['兩邊特徵一致','t-b'],['self-distillation','t-s mono']],'model');
      s+=fedge(P,'','M150 185C175 170 175 110 198 100')+fedge(P,'','M150 215C175 230 175 290 198 300')+fedge(P,'','M360 98H418')+fedge(P,'','M360 302H418')+fedge(P,'','M610 98C650 98 650 160 690 165')+fedge(P,'','M610 302C650 302 650 240 690 235');
      s+=fedge(P,'','M700 160C690 20 560 20 520 58','warm dash')+lab(610,30,'梯度更新學生','c');
      s+=`<text x="430" y="388" text-anchor="middle" class="t-s">產出：特徵向量，給下游任務用</text>`;
    }else{
      s+=fnode('',20,40,140,70,[['目標影像','t-b']],'data');
      s+=fnode('',20,240,190,96,[['多模態模型','t-b'],['寫程式（被訓練）','t-s']],'train');
      s+=fnode('',260,250,150,76,[['程式','t-b'],['SVG・Three.js…','t-s']],'data')+fnode('',460,250,160,76,[['執行・渲染','t-b'],['畫出的影像','t-s']],'data');
      s+=fnode('',460,34,200,82,[['DINOv2・DINOv3','t-b'],['凍結，只負責打分','t-s']],'frozen')+fnode('',700,140,140,84,[['reward','t-b mono'],['像不像','t-s']],'model');
      s+=fedge(P,'','M90 110V238')+fedge(P,'','M210 288H258')+fedge(P,'','M410 288H458')+fedge(P,'','M160 75H458')+fedge(P,'','M540 250V118')+fedge(P,'','M660 80C700 80 730 100 755 138');
      s+=fedge(P,'','M770 224C770 390 160 390 120 338','warm dash')+lab(450,382,'reward 用來更新寫程式的模型','c');
    }
    svg.innerHTML=s;$('nm-btn').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===m)));
  }
  $('nm-btn').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b)draw(b.dataset.m)});draw('cd');
});

/* ---------- 4-1 補充：CodingDINO 與老師、未訓練基底的生成對比（論文附錄 Fig. 6–8 逐格裁切） ---------- */
SAFE('name-cmp',()=>{
  const COL=[['輸入影像','原圖','in'],['CodingDINO','27B · 訓練後','cd'],['DeepSeek-V4.1-Flash','老師','te'],['Qwen3.8-27B','同尺寸 · 未訓練','ba']];
  // [file key, domain, name, observation per column 1..3]
  const EX=[
    ['tj1','Three.js','划船隊',['船的斜向、八支槳的排列都保留','斜向畫反了','幾乎畫成側面']],
    ['tj0','Three.js','露營車',['同一個斜後方視角，梯子、側邊條紋、窗戶都在','視角和周圍場景都換了','只剩一個簡化的方盒']],
    ['tj2','Three.js','廚房',['中島、兩張高腳椅、吊燈和右側窗戶都在','元素大致在，高腳椅只剩一張','櫃子排成整面牆，中島只剩左下一角']],
    ['tj3','Three.js','圖書館走道',['左前方的書架和右側書架位置都對','變成左右對稱的走道','大半是空牆，書架稀疏']],
    ['bl0','Blender','植物',['細長尖葉向外放射','畫成扁平的蓮座','只有幾片大而平的葉子']],
    ['bl2','Blender','碗盤架',['底框和兩排直柱都在','有底框，直柱的數量和排法不同','直柱散開，底框沒有連起來']],
    ['bl3','Blender','掛鉤',['紫色長條在左，三個鉤子','三個鉤子的弧向不同','紫色長條跑到右邊，鉤子變四個']],
    ['hs0','HTML','部落格頁',['兩張無人機圖、右側欄的版面都保留','版面大致相同，無人機圖變小、位置偏移','內容擠在上半頁，下方留白']],
    ['hs2','SVG','流程圖',['四個色塊分區和方框位置都對','分區在，連線走法不同','方框擠到中間，連線變形']]];
  let cur=0;
  const pick=$('nmc-pick');
  const groups=[...new Set(EX.map(e=>e[1]))];
  pick.innerHTML=groups.map(g=>`<span class="nmc-g"><b>${esc(g)}</b>${EX.map((e,i)=>e[1]===g?`<button type="button" data-i="${i}" aria-pressed="false">${esc(e[2])}</button>`:'').join('')}</span>`).join('');
  function show(i){
    cur=i;const [k,d,n,obs]=EX[i];
    pick.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===i)));
    // Landscape examples read better as 2 × 2 (input vs ours on top, teacher vs base below).
    $('nmc-grid').className='nmc-grid'+(/^(tj[012]|bl[02])$/.test(k)?' wide':'');
    $('nmc-grid').innerHTML=COL.map(([t,sub,cls],c)=>`<figure class="nmc-c ${cls}"><figcaption><b>${esc(t)}</b><span>${esc(sub)}</span></figcaption><div class="nmc-img ${k.slice(0,2)}"><img src="img/cmp/${k}_${c}.jpg" alt="${esc(n)}：${esc(t)}${c?'重建':''}"></div></figure>`).join('');
    $('nmc-t').textContent='看哪裡 · '+n+'（'+d+'）';
    $('nmc-obs').innerHTML=obs.map((o,c)=>`<li class="${COL[c+1][2]}"><b>${esc(COL[c+1][0])}</b>${c?'✗':'✓'} ${esc(o)}</li>`).join('');
  }
  pick.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b)show(+b.dataset.i)});
  // Compact strip on the page: landscape examples only, so four cells fit under the table.
  const MINI=[0,1,2,4,5],mp=$('nmm-pick');let mc=0;
  mp.innerHTML=MINI.map(i=>`<button type="button" data-i="${i}" aria-pressed="false">${esc(EX[i][2])}</button>`).join('');
  function mini(i){
    mc=i;const [k,,n,obs]=EX[i];
    mp.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===i)));
    $('nmm-row').innerHTML=COL.map(([t,sub,cls],c)=>`<figure class="${cls}"><div><img src="img/cmp/${k}_${c}.jpg" alt="${esc(n)}：${esc(t)}${c?'重建':''}"></div><figcaption>${c===3?'Qwen3.8-27B · 未訓練':c===2?'DeepSeek · 老師':c===1?'CodingDINO · 27B':'輸入'}</figcaption></figure>`).join('');
    $('nmm-line').innerHTML=`<b>✓</b> ${esc(obs[0])}　<i>✗ 老師：${esc(obs[1])}　✗ 未訓練：${esc(obs[2])}</i>`;
  }
  mp.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b)mini(+b.dataset.i)});
  const ov=$('nmc-ov');
  const open=o=>{ov.hidden=!o;if(o)show(mc)};
  $('nmc-open').onclick=()=>open(true);$('nmc-close').onclick=()=>open(false);
  $('nmm-row').addEventListener('click',()=>open(true));
  ov.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();open(false)}});
  document.addEventListener('slide',e=>{open(false);if(e.detail==='name'){mini(0);show(0)}});
  mini(0);
  show(0);
});

/* ---------- 4-2 Agent 迴圈：實際跑一次 ---------- */
SAFE('harness',()=>{
  const svg=$('hn-svg'),P='hn';
  /* ---- 迴圈圖：帶圖示的節點 ---- */
  const IC={img:'<path d="M1 3h22v18H1z"/><circle cx="8" cy="9" r="2"/><path d="M2 19l7-7 5 5 3-3 6 6"/>',
    pen:'<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/>',
    play:'<path d="M7 4l13 8-13 8z"/>',
    eye:'<path d="M1 12C4 6 20 6 23 12C20 18 4 18 1 12z"/><circle cx="12" cy="12" r="3.2"/>',
    flag:'<path d="M5 22V3"/><path d="M5 4h13l-3 5 3 5H5"/>'};
  function inode(id,x,y,w,h,ic,lines,cls=''){
    const L=lines.map(l=>typeof l==='string'?[l,'t-m']:l),tot=L.reduce((a,[,c])=>a+FLH[c.split(' ')[0]],0),cx=x+44+(w-44)/2;let yy=y+h/2-tot/2;
    const tx=L.map(([t,c])=>{yy+=FLH[c.split(' ')[0]];return`<text x="${cx}" y="${yy-5}" text-anchor="middle" class="${c}">${t}</text>`}).join('');
    return`<g class="nd ${cls}" data-n="${id}" tabindex="0" role="button"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><g class="ic" transform="translate(${x+14} ${y+h/2-12})">${IC[ic]}</g>${tx}</g>`;
  }
  let s=defs(P);
  s+=inode('tgt',10,48,180,60,'img',[['任務','t-b'],['target.png＋類型','t-s']],'data');
  s+=inode('edit',250,48,250,60,'pen',[['讀／改程式','t-b'],['read_file · apply_patch','t-s mono']]);
  s+=inode('rend',560,48,170,60,'play',[['render','t-b mono'],['執行・渲染','t-s']]);
  s+=fdia('ok',805,78,130,76,[['成功？','t-b']]);
  s+=inode('view',910,48,200,60,'eye',[['view_image','t-b mono'],['看圖・放大比較','t-s']]);
  s+=fdia('good',1185,78,130,76,[['夠像？','t-b']]);
  s+=inode('fin',1290,48,180,60,'flag',[['finish','t-b mono'],['提交','t-s']],'good');
  s+=fedge(P,'tE','M190 78H248')+fedge(P,'eR','M500 78H558')+fedge(P,'rO','M730 78H738')+fedge(P,'oV','M870 78H908')+fedge(P,'vG','M1110 78H1118')+fedge(P,'gF','M1250 78H1288');
  s+=fedge(P,'oX','M805 40V18H400V46','dash')+fedge(P,'gE','M1185 116V140H330V110','dash');
  s+=lab(602,12,'否：錯誤訊息回到上下文','r')+lab(760,134,'還不像：回去再改','c')+lab(889,58,'是','')+lab(1269,52,'夠像','g');
  svg.innerHTML=s;
  const D={tgt:'<b>任務</b>：目標圖、要寫的程式類型（這裡是 Canvas）、需求與觀察條件（尺寸、視角、時間點）。',
    edit:'<b>原始碼檢視與編輯</b>：list_dir、grep_files、read_file 找檔讀檔，apply_patch 改程式；另有 shell_command 跑輔助腳本。',
    rend:'<b>render</b>：在指定條件下執行程式並渲染，回傳圖片或錯誤訊息。每條軌跡最多 6 次。',
    ok:'<b>成功？</b>失敗時錯誤訊息回到模型的上下文，成為下一步修改的依據。',
    view:'<b>view_image</b>：看目標圖和渲染圖，可以局部放大、並排比較。',
    good:'<b>夠像？</b>由模型自己決定要不要再改；render 額度用完就只能提交。',
    fin:'<b>finish</b>：提交。最後一次修改之後沒有重新 render，就不能交。'};
  const hot=on=>svg.querySelectorAll('[data-e]').forEach(e=>{const k=e.dataset.e,a=on.includes(k),b=k==='oX',w=k==='gE';
    e.classList.toggle('hot',a&&!b&&!w);e.classList.toggle('badhot',a&&b);e.classList.toggle('warmhot',a&&w);
    e.setAttribute('marker-end',`url(#${P}-${a?(b?'bad':w?'warm':'hot'):'n'})`)});
  clickNodes(svg,k=>{selNode(svg,k);$('hn-log').innerHTML=D[k]});

  /* ---- scene.js 的直譯器：頁面上顯示的程式就是被執行的程式 ---- */
  const FN={background:0,sun:3,house:3,tree:2,boat:4};
  function run(src){
    const p={sun:{x:0,y:0,r:1,off:1},house:{x:0,w:1,h:1,off:1},tree:{x:0,r:1,off:1},boat:{x:0,y:0,s:1,dir:1,off:1}};
    const L=src.split('\n');
    for(let i=0;i<L.length;i++){
      const t=L[i].replace(/\/\/.*$/,'').trim().replace(/;$/,'').trim();if(!t)continue;
      const m=/^([A-Za-z_$][\w$]*)\s*\((.*)$/.exec(t);
      if(!m)return{err:'SyntaxError: Unexpected token',line:i+1};
      if(!m[2].trim().endsWith(')'))return{err:'SyntaxError: missing ) after argument list',line:i+1};
      const f=m[1];if(!(f in FN))return{err:`ReferenceError: ${f} is not defined`,line:i+1};
      const raw=m[2].trim().slice(0,-1).trim(),a=raw?raw.split(',').map(v=>Number(v.trim())):[];
      if(a.length!==FN[f]||a.some(v=>!isFinite(v)))return{err:`TypeError: ${f}() 需要 ${FN[f]} 個數字參數`,line:i+1};
      if(f==='sun')p.sun={x:a[0],y:a[1],r:Math.max(1,Math.abs(a[2]))};
      if(f==='house')p.house={x:a[0],w:Math.max(4,a[1]),h:Math.max(4,a[2])};
      if(f==='tree')p.tree={x:a[0],r:Math.max(2,Math.abs(a[1]))};
      if(f==='boat')p.boat={x:a[0],y:a[1],s:Math.max(.2,Math.min(3,a[2])),dir:a[3]<0?-1:1};
    }
    return{p};
  }
  const sc=p=>gScore(lowres(p));
  const pad=(c,n)=>c+' '.repeat(Math.max(1,n-c.length));
  const ver=(sun,tree,dir)=>['// scene.js：畫布 480×320','background()',pad(`sun(${sun})`,24)+'// x, y, 半徑',pad('house(118, 92, 64)',24)+'// x, 寬, 高']
    .concat(tree?[pad(tree,24)+'// x, 樹冠半徑']:[]).concat([pad(`boat(318, 244, 1.0, ${dir})`,24)+'// 船頭 +1→ / -1←']).join('\n');
  const V1=ver('330, 84, 18',null,'-1'),V2x=ver('330, 84, 18','tree(236, 30','+1'),V2=ver('330, 84, 18','tree(236, 30)','+1'),V3=ver('386, 62, 29','tree(236, 30)','+1');
  const R_BOAT=[248,146,148,120],R_TREE=[198,82,78,70],R_SUN=[300,22,132,110];
  const ST=[
    {t:'view_image',a:'target.png',n:'tgt',e:[],tg:1,log:'<b>拿到任務</b>：把 target.png 寫成 Canvas 程式。先用 view_image 看目標：天空、海、房子、樹、太陽、一艘帆船。'},
    {t:'apply_patch',a:'新增 scene.js',n:'edit',e:['tE'],to:V1,log:'<b>寫初版</b>：先放太陽、房子和船。'},
    {t:'render',n:'rend',e:['eR','rO'],run:V1,log:'<b>第 1 次 render</b>：程式執行成功，回傳一張圖。'},
    {t:'view_image',a:'並排比對',n:'view',e:['oV','vG','gE'],look:[R_BOAT,R_TREE,R_SUN],log:'<b>並排看</b>：① 船頭方向反了 ② 少一棵樹 ③ 太陽太小、位置不對。還不像 → 回去改。'},
    {t:'apply_patch',a:'船頭、加樹',n:'edit',e:['gE'],to:V2x,log:'<b>修改</b>：船頭改成 +1、加上樹……但漏打了一個括號。'},
    {t:'render',n:'rend',e:['eR','rO','oX'],run:V2x,log:'<b>第 2 次 render</b>：<span class="bad">執行失敗</span>。錯誤訊息回到模型的上下文。'},
    {t:'apply_patch',a:'補括號',n:'edit',e:['oX'],to:V2,log:'<b>照錯誤訊息修</b>：第 5 行補上括號。'},
    {t:'render',n:'rend',e:['eR','rO'],run:V2,log:'<b>第 3 次 render</b>：成功，船頭和樹都對了。'},
    {t:'view_image',a:'放大太陽',n:'view',e:['oV','vG','gE'],look:[R_SUN],log:'<b>放大右上角</b>：太陽還是太小，而且偏左下。'},
    {t:'apply_patch',a:'太陽位置',n:'edit',e:['gE'],to:V3,log:'<b>修改</b>：太陽改成 (386, 62)，半徑 29。'},
    {t:'render',n:'rend',e:['eR','rO'],run:V3,log:'<b>第 4 次 render</b>：成功。'},
    {t:'view_image',a:'再看一次',n:'good',e:['oV','vG'],look:[],log:'<b>再看一次</b>：和目標幾乎一樣，夠像了，不必用完 6 次 render。'},
    {t:'finish',a:'提交',n:'fin',e:['gF'],log:'<b>提交</b>：最後一次修改之後 render 過、紀錄完整，所以有效：R = S。'}];
  // The 13 tool calls are shown in 8 steps; a step ends on its last call.
  const GR=[[0],[1,2],[3],[4,5],[6,7],[8],[9,10],[11,12]];
  let inited=false,free=false,skip=false,curI=0,curG=0;
  const RC=$('hn-r'),TC=$('hn-t');
  function init(){
    if(inited)return;inited=true;
    drawScene(TC,TRUE);
    ST.forEach(o=>{if(o.run){const r=run(o.run);o.res=r;if(r.p)o.S=sc(r.p)}});
    $('hn-tl').innerHTML=GR.map((g,i)=>{const os=g.map(j=>ST[j]),o=os[os.length-1];
      const sub=os.map(x=>x.t==='render'?(x.res.err?'✗ 失敗':'S '+x.S.toFixed(2)):x.a||'').join(' → ');
      return`<li><button type="button" data-k="${i+1}" class="tl-${o.t.replace('_','')}${o.res&&o.res.err?' tl-bad':''}"><span class="tl-t">${os.map(x=>os.length>1&&x.t==='apply_patch'?'patch':x.t).join(' → ')}</span><span class="tl-s">${sub}</span></button></li>`}).join('');
  }
  $('hn-tl').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b)go(cur,+b.dataset.k)});
  function marks(c,rs,col){c.setTransform(1,0,0,1,0,0);c.lineWidth=4;c.setLineDash([10,6]);c.strokeStyle=col;c.font='700 20px sans-serif';
    rs.forEach((r,j)=>{c.strokeRect(r[0],r[1],r[2],r[3]);if(rs.length>1){c.fillStyle=col;c.beginPath();c.arc(r[0]+2,r[1]+2,15,0,7);c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText('①②③'[j],r[0]+2,r[1]+3)}});c.setLineDash([])}
  function blank(msg){const c=RC.getContext('2d');c.setTransform(1,0,0,1,0,0);c.fillStyle='#f2f5f8';c.fillRect(0,0,480,320);c.fillStyle='#6a7888';c.font='24px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(msg,240,160)}
  function showErr(r,src){
    blank('');const ln=src.split('\n')[r.line-1]||'';
    $('hn-err').hidden=false;$('hn-err').innerHTML=`<b>${esc(r.err)}</b><span>at scene.js:${r.line}</span><code>${esc(ln.replace(/\s*\/\/.*$/,''))}</code>`;
  }
  function codeView(prev,next,errLine){
    if(next==null){$('hn-code').innerHTML='<span class="ln emp">（工作區只有 target.png，scene.js 還不存在）</span>';return}
    const A=prev?prev.split('\n'):[],B=next.split('\n');let out=[];
    if(prev==null){B.forEach((l,i)=>out.push(['',i+1,l]))}
    else{let i=0,j=0;while(i<A.length||j<B.length){if(i<A.length&&j<B.length&&A[i]===B[j]){out.push(['',j+1,B[j]]);i++;j++}
      else if(i<A.length&&!B.slice(j).includes(A[i])){out.push(['del','',A[i]]);i++}
      else{out.push(['add',j+1,B[j]]);j++}}}
    $('hn-code').innerHTML=out.map(([k,n,l])=>`<span class="ln ${k}${errLine&&n===errLine?' errl':''}"><i>${n}</i><u>${k==='add'?'+':k==='del'?'−':''}</u>${esc(l)}</span>`).join('');
  }
  function pips(k,badSet){$('hn-cnt').innerHTML=Array.from({length:6},(_,j)=>`<i class="${j<k?(badSet.has(j)?'b':'u'):''}"></i>`).join('')+`<span>${k} / 6</span>`}
  function Rbox(i){
    const done=i===ST.length-1,last=ST[10];
    if(!done){$('hn-R').innerHTML='<p><b>reward</b>：還沒提交。只有 finish 交出的程式才算分，中間的 render 不算。</p>';return}
    const ok=!skip;
    $('hn-R').innerHTML=`<div class="hn-rrow"><span class="hn-rv ${ok?'':'zero'}">R = ${ok?'S = '+last.S.toFixed(2):'0'}</span><button type="button" class="btn" id="hn-skip" aria-pressed="${skip}">改完沒 render 就交？</button></div><p class="hn-chk"><span class="y">有 finish</span><span class="${ok?'y':'n'}">${ok?'最後修改後 render 過':'最後修改後沒 render'}</span><span class="${ok?'y':'n'}">${ok?'執行成功、紀錄完整':'交出的版本沒被驗證'}</span></p>`;
  }
  $('hn-R').addEventListener('click',e=>{if(e.target.closest('#hn-skip')){skip=!skip;Rbox(curI)}});
  function setFree(on){free=on;$('hn-edit').setAttribute('aria-pressed',String(on));$('hn-code').hidden=on;$('hn-ta').hidden=!on;$('hn-runrow').hidden=!on;
    $('hn-edit').textContent=on?'回到軌跡':'自己改改看';
    if(on){let c=null;for(let j=curI;j>=0;j--)if(ST[j].to!=null){c=ST[j].to;break}$('hn-ta').value=c||V1;$('hn-call').textContent='自己改：scene.js（可直接編輯）';$('hn-log').innerHTML='改數字、刪一行、故意打錯字都可以，按 <b>▶ render</b> 真的執行。'}
    else show(curG)}
  $('hn-edit').addEventListener('click',()=>setFree(!free));
  $('hn-run').addEventListener('click',()=>{const src=$('hn-ta').value,r=run(src);$('hn-err').hidden=true;
    if(r.err){showErr(r,src);$('hn-rt').textContent='自己跑：執行失敗';$('hn-log').innerHTML=`<span class="bad">${esc(r.err)}</span>（第 ${r.line} 行）`;return}
    drawScene(RC,r.p);const S=sc(r.p);$('hn-rt').textContent=`自己跑的結果・S = ${S.toFixed(2)}`;$('hn-log').innerHTML=`執行成功，相似度 <b>S = ${S.toFixed(2)}</b>。`});
  function show(g){
    init();curG=g;const ops=GR[g],i=ops[ops.length-1],o=ST[i],patch=ops.find(j=>ST[j].t==='apply_patch');curI=i;
    if(free){free=false;$('hn-edit').setAttribute('aria-pressed','false');$('hn-edit').textContent='自己改改看';$('hn-code').hidden=false;$('hn-ta').hidden=true;$('hn-runrow').hidden=true}
    selNode(svg,o.n);hot(ops.flatMap(j=>ST[j].e));$('hn-log').innerHTML=ops.map(j=>ST[j].log).join('<br>');
    /* 程式欄 */
    let prev=null,curC=null;for(let j=0;j<=i;j++)if(ST[j].to!=null){prev=curC;curC=ST[j].to}
    const errHere=o.t==='render'&&o.res.err?o.res.line:0;
    $('hn-call').textContent=patch!=null?`apply_patch → render`:o.t==='render'?'render scene.js':o.t==='view_image'?`view_image（${o.a}）`:o.t==='finish'?'finish':'工作區 scene.js';
    codeView(patch!=null?prev:null,curC,errHere);
    /* render 欄 */
    let k=0,bad=new Set(),lastR=-1;for(let j=0;j<=i;j++)if(ST[j].t==='render'){if(ST[j].res.err)bad.add(k);k++;lastR=j}
    pips(k,bad);$('hn-err').hidden=true;
    drawScene(TC,TRUE);
    if(lastR<0){blank('還沒 render');$('hn-rt').textContent='render 輸出'}
    else{const L=ST[lastR];
      if(L.res.err){showErr(L.res,L.run);$('hn-rt').textContent=`第 ${k} 次 render：失敗`}
      else{drawScene(RC,L.res.p);$('hn-rt').textContent=`第 ${k} 次 render・S = ${L.S.toFixed(2)}`+(lastR<i&&o.t==='apply_patch'?'（改完還沒重跑）':'')}}
    if(o.look&&o.look.length){marks(RC.getContext('2d'),o.look,'#b3541e');marks(TC.getContext('2d'),o.look,'#b3541e')}
    $('hn-t').classList.toggle('look',!!o.tg||!!o.look);
    Rbox(i);
    $('hn-tl').querySelectorAll('button').forEach((b,j)=>{b.classList.toggle('on',j===g);b.classList.toggle('done',j<g)});
  }
  document.addEventListener('step',e=>{if(e.detail.id==='harness')show(e.detail.st-1)});
});

/* ---------- 港口場景（沿用 v4） ---------- */
function desc(a){
  const h=new Float32Array(64);const n=a.length/4;
  for(let i=0;i<a.length;i+=4)h[(a[i]>>6)*16+(a[i+1]>>6)*4+(a[i+2]>>6)]+=1/n;
  const gx=8,gy=6,t=new Float32Array(gx*gy*3);
  for(let y=0;y<LH;y++)for(let x=0;x<LW;x++){const cx=Math.floor(x/LW*gx),cy=Math.floor(y/LH*gy),i=(y*LW+x)*4;for(let ch=0;ch<3;ch++){t[(cy*gx+cx)*3+ch]+=a[i+ch]/255/(LW/gx*LH/gy)/2;t[(cy*gx+(gx-1-cx))*3+ch]+=a[i+ch]/255/(LW/gx*LH/gy)/2}}
  return[...h].map(v=>v*3).concat([...t])}
const dist=(u,v)=>Math.sqrt(u.reduce((s,x,i)=>s+(x-v[i])**2,0));
const HB={};
function hbInit(){if(HB.t)return HB;HB.t=lowres(TRUE);HB.e=lowres(EMPTY);HB.dT=desc(HB.t);HB.dBase=dist(HB.dT,desc(HB.e));HB.mBase=mse(HB.e,HB.t);return HB}
const gScore=a=>{const h=hbInit();return Math.max(0,1-dist(desc(a),h.dT)/h.dBase)};
const pScore=a=>{const h=hbInit();return Math.max(0,1-mse(a,h.t)/h.mBase)};
function shiftedTo(cv,dx){const src=document.createElement('canvas');src.width=cv.width;src.height=cv.height;drawScene(src,TRUE);const c=ctxFor(cv);drawBg(c);c.setTransform(1,0,0,1,0,0);c.drawImage(src,dx*cv.width/SW,0);return c}

/* ---------- 6-2 Takeaway ---------- */
SAFE('takeaway',()=>{
  const ic=[
    '<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="6" y="30" width="86" height="70" rx="6" fill="#e8edf3"/><circle cx="34" cy="70" r="14" fill="#1f4fb5"/><rect x="52" y="54" width="28" height="32" fill="#b3541e"/><path d="M98 65h30" stroke="#1f4fb5" stroke-width="3"/><path d="M128 65l-9-6v12z" fill="#1f4fb5"/><rect x="134" y="22" width="92" height="86" rx="6" fill="#17202b"/><text x="140" y="46" font-size="11" fill="#ffd28a" font-family="monospace">circle(r=14)</text><text x="140" y="66" font-size="11" fill="#ffd28a" font-family="monospace">box(w=28)</text><text x="140" y="86" font-size="11" fill="#9fb5e3" font-family="monospace">render()</text>'+['執行','比對','編輯'].map((t,i)=>`<path d="M226 65L250 ${30+i*36}" stroke="#9aa8b8" stroke-width="2"/><rect x="252" y="${18+i*36}" width="62" height="26" rx="13" fill="#e3ebfa"/><text x="283" y="${36+i*36}" text-anchor="middle" font-size="14" fill="#1f4fb5" font-weight="700">${t}</text>`).join('')+'</svg>',
    '<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="6" y="8" width="92" height="54" rx="6" fill="#fff3c4" stroke="#c99700"/><text x="52" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#17202b">原圖</text><text x="52" y="51" text-anchor="middle" font-size="13" fill="#17202b">＝答案卷</text><path d="M98 35h24" fill="none" stroke="#1f4fb5" stroke-width="3"/><path d="M130 35l-10-6v12z" fill="#1f4fb5"/><rect x="131" y="8" width="84" height="54" rx="6" fill="#e3ebfa" stroke="#1f4fb5"/><text x="173" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#1f4fb5">小模型</text><text x="173" y="51" text-anchor="middle" font-size="13" fill="#1f4fb5">27B</text><path d="M215 35h16" fill="none" stroke="#1f4fb5" stroke-width="3"/><path d="M239 35l-10-6v12z" fill="#1f4fb5"/><rect x="240" y="8" width="74" height="54" rx="6" fill="#17202b" stroke="#17202b"/><text x="277" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#ffd28a">程式</text><text x="277" y="51" text-anchor="middle" font-size="13" fill="#ffd28a">渲染</text><rect x="92" y="98" width="136" height="42" rx="6" fill="#e3f2ea" stroke="#1f7a4d"/><text x="160" y="125" text-anchor="middle" font-size="16" font-weight="700" fill="#1f7a4d">比對＝reward</text><path d="M52 62v57h30" fill="none" stroke="#1f4fb5" stroke-width="3"/><path d="M91 119l-10-6v12z" fill="#1f4fb5"/><path d="M277 62v57h-39" fill="none" stroke="#1f4fb5" stroke-width="3"/><path d="M229 119l10-6v12z" fill="#1f4fb5"/><path d="M173 98v-26" fill="none" stroke="#1f4fb5" stroke-width="3"/><path d="M173 63l-6 10h12z" fill="#1f4fb5"/></svg>',
    '<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="8" y="14" width="92" height="50" rx="6" fill="#e8edf3" stroke="#9aa8b8"/><text x="54" y="45" text-anchor="middle" font-size="16" font-weight="700" fill="#17202b">原圖</text><rect x="220" y="14" width="92" height="50" rx="6" fill="#e8edf3" stroke="#9aa8b8"/><text x="266" y="45" text-anchor="middle" font-size="16" font-weight="700" fill="#17202b">生成</text><path d="M104 39h112" stroke="#1f4fb5" stroke-width="3" stroke-dasharray="7 5"/><text x="160" y="30" text-anchor="middle" font-size="15" font-weight="700" fill="#1f4fb5">怎麼比？</text><rect x="8" y="88" width="96" height="46" rx="6" fill="#e3f2ea" stroke="#1f7a4d"/><text x="56" y="108" text-anchor="middle" font-size="14" font-weight="700" fill="#1f7a4d">外觀</text><text x="56" y="126" text-anchor="middle" font-size="12" font-weight="400" fill="#1f7a4d">reward 有看</text><rect x="112" y="88" width="96" height="46" rx="6" fill="#fdecea" stroke="#b3261e"/><text x="160" y="108" text-anchor="middle" font-size="14" font-weight="700" fill="#b3261e">結構</text><text x="160" y="126" text-anchor="middle" font-size="12" font-weight="400" fill="#b3261e">reward 沒直接量</text><rect x="216" y="88" width="96" height="46" rx="6" fill="#fdecea" stroke="#b3261e"/><text x="264" y="108" text-anchor="middle" font-size="14" font-weight="700" fill="#b3261e">可編輯</text><text x="264" y="126" text-anchor="middle" font-size="12" font-weight="400" fill="#b3261e">reward 沒直接量</text></svg>',
    '<div class="tk-slot"><b>Anatomy skill 例子</b><span>待補</span></div>'];
  const K=[
    ['把影像寫成程式，「理解」就變成可以執行、比對、編輯的東西。這是現在大模型的趨勢。','畫回去就能對答案、一份程式導出所有標註、改一行就換畫面。論文 Tables 1–6 裡，GPT、Claude、Gemini、Kimi、Qwen 等前沿模型都有成績。',['verify','labels','space','edit']],
    ['把影像本身當答案卷，小模型也能學會把圖片寫成程式（CodingDINO）。','Reward 只拿渲染結果和原圖比，不需人工標註。SFT → SFT＋RL：VFIG-Bench 渲染成功率 0.488 → 1.000，3D 外觀 SigLIP2 0.449 → 0.887。27B 的 CodingDINO 在 12 項主指標中有 10 項第一。',['name','harness','reward','reward3d']],
    ['生成圖片大家都會，關鍵在兩件事：訓練時 reward 獎勵什麼，訓練後 benchmark 量什麼。','RL 使 SSIM 由 0.860 升至 0.919，但 reward 未直接涵蓋的 TreeBLEU（0.370 → 0.353）、Clean（0.718 → 0.701）小幅下降。截面任務亦然：三個候選的外觀分數幾乎相同，右上層厚度卻差到 20 px。',['tem','reward','reward3d','hack']],
    ['生成出來的東西，如何符合物理規則，值得研究。','',[]]];
  $('tk').innerHTML=K.map(([t,ev,pg],i)=>`<div class="tkc" role="button" tabindex="0" aria-expanded="false" data-i="${i}"><span class="n">${'①②③④'[i]}</span><h3>${t}</h3>${ic[i]}${ev?`<div class="ev"><b>依據</b><span>${ev}</span><div class="pg">${pg.map(id=>`<span data-goid="${id}" role="link" tabindex="0" title="${esc(short(S[pageNo(id)-1]))}">第 ${pageNo(id)} 頁</span>`).join('')}</div></div>`:''}</div>`).join('');
  const tog=c=>{const o=!c.classList.contains('on');c.classList.toggle('on',o);c.setAttribute('aria-expanded',String(o))};
  $('tk').addEventListener('click',e=>{if(e.target.closest('[data-goid]'))return;const c=e.target.closest('.tkc');if(c)tog(c)});
  $('tk').addEventListener('keydown',e=>{const g=e.target.closest('[data-goid]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();goId(g.dataset.goid);return}const c=e.target.closest('.tkc');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();tog(c)}});
});

/* ---------- 6-1 回到截面：截面程式 → region mask → reward ---------- */
SAFE('tem',()=>{
  const GT=NS_TRUE,cur=nsClone(GT);
  cur.count=3;cur.gap=82;cur.stacks[1][1]={w:186,h:62};
  const T=nsFigure($('tm-t'),'目標影像：程式畫出的樣品截面',150,830),C=nsFigure($('tm-c'),'候選程式渲染出的截面',150,830);
  const sl={h:$('tm-h'),w:$('tm-w'),gp:$('tm-gp')};let tgtLow=null,shown=false,fr=0,tm=0;
  const gtOv=(fill)=>nsBoxes(GT,null,{color:NS_GT,fill:fill?NS_GT+'55':'none',sw:6,halo:true,dash:fill?'':'16 9',label:false});
  const Y1=830;
  function pull(){cur.stacks[1][1].h=+sl.h.value;cur.stacks[1][1].w=+sl.w.value;cur.gap=+sl.gp.value}
  function push(){sl.h.value=cur.stacks[1][1].h;sl.w.value=cur.stacks[1][1].w;sl.gp.value=cur.gap}
  const low=P=>NSX.render(null,P,{k:4,y0:NS_Y0,y1:NS_Y1});
  function gsim(P){if(!tgtLow)tgtLow=low(GT);const a=tgtLow,b=low(P),gx=4,gy=4,va=[],vb=[];
    for(let cy=0;cy<gy;cy++)for(let cx=0;cx<gx;cx++){let sa=0,sb=0,n=0;
      for(let y=Math.floor(cy*a.ih/gy);y<Math.floor((cy+1)*a.ih/gy);y++)for(let x=Math.floor(cx*a.iw/gx);x<Math.floor((cx+1)*a.iw/gx);x++){const q=(y*a.iw+x)*4;sa+=a.data[q];sb+=b.data[q];n++}
      va.push(sa/n);vb.push(sb/n)}
    const dot=va.reduce((s,x,i)=>s+x*vb[i],0);return dot/(Math.hypot(...va)*Math.hypot(...vb))}
  const metrics=P=>({iou:NSX.maskIoU(P,GT),bd:NSX.boundary(P,GT),cd:P.count>=2?Math.abs(P.stacks[1][1].h-GT.stacks[1][1].h):GT.stacks[1][1].h});
  function readout(){
    const m=metrics(cur),g=gsim(cur);
    $('tm-ho').textContent=cur.stacks[1][1].h+' px';$('tm-wo').textContent=cur.stacks[1][1].w+' px';$('tm-gpo').textContent=cur.gap+' px';
    $('tm-n').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===cur.count)));
    const L=cur.stacks[0],R=cur.stacks[1],n=cur.count,f=a=>a.slice(0,n).map(x=>`(${x.w},${x.h})`).join(', ');
    $('tm-code').innerHTML=[`count = <mark>${n}</mark>;  gap = <mark>${cur.gap}</mark>`,`left  = [${f(L)}]`,`right = [${R.slice(0,n).map((x,i)=>i===1?`<mark>(${x.w},${x.h})</mark>`:`(${x.w},${x.h})`).join(', ')}]`,'mask  = render(stacks).sheet_mask()','R     = score(mask, GT_mask)  <span class="cm"># IoU＋邊界＋CD</span>'].map(t=>`<span class="ln">${t}</span>`).join('');
    const put=(id,txt,good,bad)=>{const el=$(id);el.querySelector('b').textContent=txt;el.className=good?'good':bad?'bad':''};
    put('tm-sg',g.toFixed(3),false,false);
    put('tm-iou',m.iou.toFixed(3),m.iou>.985,m.iou<.9);
    put('tm-bd',m.bd.toFixed(1)+' px',m.bd<1,m.bd>8);
    put('tm-cd',m.cd.toFixed(0)+' px',m.cd<1,m.cd>5);
    const r=cur.stacks[1][1],g1=GT.stacks[1][1],sz=x=>`${x.w} × ${x.h}`;
    $('tm-qa').innerHTML=[['有幾層？',n,GT.count],['右邊上層多大？',n>1?sz(r):'沒有這層',sz(g1)],['層與層隔多遠？',cur.gap,GT.gap]].map(([q,a,t])=>`<tr><td>${q}</td><td class="n">${a}</td><td class="n">${t}</td><td class="${a===t?'ok':'no'}">${a===t?'✓':'✗'}</td></tr>`).join('');
    C.ov.innerHTML=nsBoxes(cur,null,{color:NS_PROG,fill:NS_PROG+'99',sw:3,label:false})+gtOv(false)+nsLegend(Y1,[['prog','程式的 mask'],['gtdash','GT mask']]);
    return m;
  }
  function paint(fast){if(!shown)return;cancelAnimationFrame(fr);clearTimeout(tm);
    fr=requestAnimationFrame(()=>{nsDraw(C.cv,cur,fast?2:1);if(fast)tm=setTimeout(()=>nsDraw(C.cv,cur,1),160)})}
  function update(fast){readout();paint(fast)}
  Object.values(sl).forEach(x=>x.addEventListener('input',()=>{stop();pull();update(true)}));
  $('tm-n').addEventListener('click',e=>{const b=e.target.closest('button[data-n]');if(!b)return;stop();cur.count=+b.dataset.n;update(false)});
  let timer=null;const btn=$('tm-go');
  function stop(){clearInterval(timer);timer=null;btn.textContent='照著誤差自動修正'}
  /* 搜尋只看 mask 的邊界誤差（相當於用 GT mask 當 reward），不看全域相似度 */
  const score=P=>-NSX.boundary(P,GT);
  btn.addEventListener('click',()=>{if(timer){stop();return}btn.textContent='修正中…（再按停止）';
    timer=setInterval(()=>{const base=score(cur);let best=null,bs=base;
      for(const dn of [-1,0,1])for(const dh of [-1,0,1])for(const dw of [-2,0,2])for(const dg of [-1,0,1]){
        if(!dn&&!dh&&!dw&&!dg)continue;const P=nsClone(cur);P.count+=dn;if(P.count<1||P.count>3)continue;
        const r=P.stacks[1][1];r.h+=dh;r.w+=dw;P.gap+=dg;if(r.h<22||r.h>80||r.w<90||r.w>320||P.gap<55||P.gap>90)continue;
        const sc=score(P);if(sc>bs+1e-9){bs=sc;best=P}}
      if(best){Object.assign(cur,best);push();update(true)}else{stop();btn.textContent='已對準答案';update(false)}},90)});
  document.addEventListener('slide',e=>{if(e.detail!=='tem'){stop();return}
    if(!shown){shown=true;setTimeout(()=>{nsDraw(T.cv,GT);T.ov.innerHTML=gtOv(true)+nsLegend(Y1,[['gtfill','GT mask']]);update(false)},30)}});
  push();readout();
});
