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
  s+=lab(602,12,'否：錯誤訊息回到上下文','r')+lab(760,134,'還不像：回去再改','c')+lab(889,70,'是','')+lab(1269,70,'夠像','g');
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
  const ICO={view_image:'eye',apply_patch:'pen',render:'play',finish:'flag'};
  let inited=false,free=false,skip=false,curI=0;
  const RC=$('hn-r'),TC=$('hn-t');
  function init(){
    if(inited)return;inited=true;
    drawScene(TC,TRUE);
    ST.forEach(o=>{if(o.run){const r=run(o.run);o.res=r;if(r.p)o.S=sc(r.p)}});
    $('hn-tl').innerHTML=ST.map((o,i)=>{const sub=o.t==='render'?(o.res.err?'✗ 失敗':'S '+o.S.toFixed(2)):o.a||'';
      return`<li><button type="button" data-k="${i+1}" class="tl-${o.t.replace('_','')}${o.res&&o.res.err?' tl-bad':''}"><span class="tl-t">${o.t}</span><span class="tl-s">${sub}</span></button></li>`}).join('');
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
    $('hn-code').innerHTML=out.map(([k,n,l])=>`<span class="ln ${k}${errLine&&n===errLine&&!k?' errl':''}"><i>${n}</i><u>${k==='add'?'+':k==='del'?'−':''}</u>${esc(l)}</span>`).join('');
  }
  function pips(k,badSet){$('hn-cnt').innerHTML=Array.from({length:6},(_,j)=>`<i class="${j<k?(badSet.has(j)?'b':'u'):''}"></i>`).join('')+`<span>render 已用 ${k} / 6</span>`}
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
    else show(curI)}
  $('hn-edit').addEventListener('click',()=>setFree(!free));
  $('hn-run').addEventListener('click',()=>{const src=$('hn-ta').value,r=run(src);$('hn-err').hidden=true;
    if(r.err){showErr(r,src);$('hn-rt').textContent='自己跑：執行失敗';$('hn-log').innerHTML=`<span class="bad">${esc(r.err)}</span>（第 ${r.line} 行）`;return}
    drawScene(RC,r.p);const S=sc(r.p);$('hn-rt').textContent=`自己跑的結果・S = ${S.toFixed(2)}`;$('hn-log').innerHTML=`執行成功，相似度 <b>S = ${S.toFixed(2)}</b>（示意）。`});
  function show(i){
    init();curI=i;const o=ST[i];
    if(free){free=false;$('hn-edit').setAttribute('aria-pressed','false');$('hn-edit').textContent='自己改改看';$('hn-code').hidden=false;$('hn-ta').hidden=true;$('hn-runrow').hidden=true}
    selNode(svg,o.n);hot(o.e);$('hn-log').innerHTML=o.log;
    /* 程式欄 */
    let prev=null,curC=null;for(let j=0;j<=i;j++)if(ST[j].to!=null){prev=curC;curC=ST[j].to}
    const errHere=o.t==='render'&&o.res.err?o.res.line:0;
    $('hn-call').textContent=o.t==='apply_patch'?`apply_patch scene.js（${o.a}）`:o.t==='render'?'render scene.js':o.t==='view_image'?`view_image（${o.a}）`:o.t==='finish'?'finish':'工作區 scene.js';
    codeView(o.t==='apply_patch'?prev:null,curC,errHere);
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
    $('hn-tl').querySelectorAll('button').forEach((b,j)=>{b.classList.toggle('on',j===i);b.classList.toggle('done',j<i)});
  }
  document.addEventListener('step',e=>{if(e.detail.id==='harness')show(e.detail.st-1)});
});

