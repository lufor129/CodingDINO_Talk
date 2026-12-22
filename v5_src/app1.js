
/* ================= v5 demos · Part 1–2 ================= */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SAFE=(name,f)=>{try{f()}catch(e){console.error('[demo '+name+']',e)}};

/* ---------- nanosheet 截面程式：改寫自 Codex 的 Nanosheet.html（Canvas＋距離函數模擬 TEM；單位 px，原圖無比例尺） ---------- */
const NSX=(()=>{
  const W=1331,H=1452,B=2,GW=Math.ceil(W/B),GH=Math.ceil(H/B);
  const {abs,min,max,sqrt,floor}=Math;
  const clamp=t=>max(0,min(t,1)),mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const step=(d,r)=>smooth(.5+d/(2*r));
  function box(x,y,w,h,r){const u=abs(x)-w+r,v=abs(y)-h+r;return min(max(u,v),0)+sqrt(max(u,0)**2+max(v,0)**2)-r}
  function merge(a,b,k){const q=max(0,k-abs(a-b));return min(a,b)-q*q/(4*k)}
  let seed=112922;const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296-.5};
  const tex=new Float32Array(65536).map(random);
  function noise(x,y){const i=floor(x),j=floor(y),fx=smooth(x-i),fy=smooth(y-j),a=(i+j*256)&65535;
    return mix(mix(tex[a],tex[a+1&65535],fx),mix(tex[a+256&65535],tex[a+257&65535],fx),fy)}
  let dx,dy,grain,cloud;
  function texture(){
    if(dx)return;dx=new Float32Array(GW*GH);dy=dx.slice();grain=dx.slice();cloud=dx.slice();
    for(let gy=0,p=0;gy<GH;gy++)for(let gx=0;gx<GW;gx++,p++){const x=gx*B,y=gy*B,n=noise(x/23,y/24),m=noise(x/7,y/9);
      dx[p]=9*noise(x/84,y/87)+4*n+2*m+random();dy[p]=8*noise(y/76,x/72)+4*noise(y/22,x/25)+1.7*m+random();
      cloud[p]=noise(x/100,y/110)+.48*noise(x/46,y/40)+.28*n+.16*m;grain[p]=(random()+random()+random())*1.35+noise(x*.75,y*.74)*1.8+noise(x/3,y/3)*1.03}
  }
  function geometry(P){return P.stacks.map((stack,s)=>{let edge=s?679:674;return stack.slice(0,P.count).map(({w,h},i)=>{edge-=i?P.gap:(s?70:79);const cy=edge-h/2;edge-=h;return{x:s?1044:418,y:cy,w,h,r:min(h*.37,w*.17)}})})}
  const pillarTop=P=>{const t=geometry(P)[0][P.count-1];return t.y-t.h/2-(P.count===3?90:191)};
  /* 每個像素：基板、外膜、liner、sheet 核心、中央直柱，用距離函數組合 */
  function render(cv,P,o={}){
    texture();
    const k=o.k||1,st=B*k,y0=o.y0||0,y1=o.y1||H,iw=Math.ceil(W/st),ih=Math.ceil((y1-y0)/st);
    const geo=geometry(P),count=P.count,gap=P.gap,withPost=P.pillar!==false,withNoise=P.grain===false?0:1;
    const top=geo[0][count-1],cap=top.y-top.h/2-(count===3?90:191);
    const tmp=document.createElement('canvas');tmp.width=iw;tmp.height=ih;const tc=tmp.getContext('2d');
    const buf=tc.createImageData(iw,ih),data=buf.data;
    for(let j=0,q=0;j<ih;j++){const yy=y0+j*st,gy=min(GH-1,floor(yy/B));
      for(let i=0;i<iw;i++,q+=4){const xx=i*st,p=gy*GW+min(GW-1,floor(xx/B)),x=xx+dx[p],y=yy+dy[p],c=cloud[p],n=grain[p]*withNoise;
        const s=x>802?1:0,rows=geo[s],cx=s?1044:418,u=x-cx,ax=abs(u),base=s?679:674,half=s?105:222,floorY=x<410?893:827;
        const deck=box(u,y-base-600,half,600,30);
        const otherDeck=abs(x-795)<150?box(x-(s?418:1044),y-(s?674:679)-600,s?227:105,600,30):1000;
        const body=merge(merge(s?otherDeck:deck,floorY-y,166),s?deck:otherDeck,166);
        let d=body,outer=body,sheet=1000,Hedge=1;
        for(let l=0;l<count;l++){const a=rows[l],v=y-a.y;if(abs(v)>185)continue;const t=box(u,v,a.w/2,a.h/2,a.r);
          if(t<sheet){sheet=t;Hedge=step(a.w/2-ax-8,16)}d=min(d,t);outer=merge(outer,t,28)}
        let post=1000;
        if(!s&&withPost){const px=x-414+5*clamp((y-400)/550),pw=82-8*smooth((y-408)/408)-19*smooth((y-759)/154);
          post=max(box(px,y-cap-520,pw,520,19),box(px,y-420,pw,616,53));d=merge(d,post,13);outer=merge(outer,post,36)}
        if(abs(x-800)<80)for(const a of geo[1-s]){const t=box(x-a.x,y-a.y,a.w/2,a.h/2,a.r);outer=merge(outer,t,28);d=min(d,t)}
        const dark=13+19*c+3.5*n;let val=dark;
        if(outer<104){
          const liner=60+14*c+7*n;
          const film=161+23*c+17*n-49*smooth((outer-49)/31)+16*(1-smooth(abs(outer-46)/5))
            +min(90,60+42*n)*(1-smooth(abs(d-(y>rows[0].y?(s?35:39.5):gap/2))/4))*Hedge*step(base-y,15)*step(y-rows[count-1].y,10)*step(post-48,16);
          val=mix(liner,film,step(d-21,10));val=mix(val,dark,step(outer-74,15));
          if(body<15){const bottom=x>1045?1415:1246,depth=clamp((y-680)/560),bevel=76*(1-sqrt(max(0,1-clamp((y-bottom+80)/80)**2)));
            const edge=half+depth*(s?22:36)+bevel,trench=step(min(ax-edge,bottom-y),s?14:16),silicon=73+22*c+8*n+3*Math.sin(y*2.45+x*.13);
            let bulk=mix(silicon,206+14*c+20*n,trench);bulk+=62*(1-smooth(abs(deck+1)/4))*step(744-y,56);val=mix(val,bulk,step(-body,7))}
          if(sheet<10){const rim=(1-smooth(abs(sheet+1)/6))*(.17+.83*Hedge),core=90+19*c+9*n+4*Math.sin(y*2.45+x*.13)+rim*(82+26*n);val=mix(val,core,step(3-sheet,9))}
          if(post<14)val=mix(val,192+14*c+20*n+14*(1-smooth(abs(post+6)/6)),step(-post,11));
        }
        data[q]=data[q+1]=data[q+2]=val;data[q+3]=255}}
    tc.putImageData(buf,0,0);
    if(cv){const g=cv.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(tmp,0,0,cv.width,cv.height)}
    return{data,iw,ih};
  }
  /* 只看 sheet 核心的 mask、邊界與層數：給 reward 用 */
  function edges(P){return geometry(P).map(st=>st.map(a=>[a.x-a.w/2,a.x+a.w/2,a.y-a.h/2,a.y+a.h/2]))}
  function maskIoU(A,B){
    const ga=geometry(A).flat(),gb=geometry(B).flat(),all=ga.concat(gb);
    const x0=min(...all.map(a=>a.x-a.w/2)),x1=max(...all.map(a=>a.x+a.w/2)),yA=min(...all.map(a=>a.y-a.h/2)),yB=max(...all.map(a=>a.y+a.h/2));
    const inn=(g,x,y)=>g.some(a=>box(x-a.x,y-a.y,a.w/2,a.h/2,a.r)<=0);let I=0,U=0;
    for(let y=yA;y<=yB;y+=2)for(let x=x0;x<=x1;x+=3){const a=inn(ga,x,y),b=inn(gb,x,y);if(a&&b)I++;if(a||b)U++}
    return U?I/U:1;
  }
  function boundary(A,B){
    const ea=edges(A),eb=edges(B);let s=0,n=0;
    for(let st=0;st<2;st++)for(let l=0;l<3;l++){const a=ea[st][l],b=eb[st][l];if(!a&&!b)continue;
      if(a&&b)for(let e=0;e<4;e++){s+=abs(a[e]-b[e]);n++}else{const h=(a||b)[3]-(a||b)[2];s+=4*h;n+=4}}
    return n?s/n:0;
  }
  return{W,H,geometry,pillarTop,render,texture,maskIoU,boundary};
})();
const NS_Y0=120,NS_Y1=1080;
const nsClone=P=>JSON.parse(JSON.stringify(P));
/* 「樣品」：2 層；右側上層比下層窄、厚 */
const NS_TRUE={count:2,gap:76,pillar:true,grain:true,stacks:[[{w:416,h:62},{w:416,h:62},{w:416,h:62}],[{w:186,h:62},{w:170,h:74},{w:186,h:62}]]};
/* GT 一律用黃色粗框＋深色描邊；程式畫出的用藍色 */
const NS_GT='#ffd84d',NS_PROG='#5b8cff';
function nsBoxes(P,pick,o={}){
  const col=o.color||'#81ffdd',sw=o.sw||5,G=NSX.geometry(P),da=o.dash?` stroke-dasharray="${o.dash}"`:'';let s='';
  G.forEach((st,si)=>st.forEach((a,li)=>{if(pick&&!pick(si,li))return;
    const x=a.x-a.w/2,y=a.y-a.h/2,geo=`x="${x}" y="${y}" width="${a.w}" height="${a.h}" rx="${a.r}"`;
    if(o.halo)s+=`<rect ${geo} fill="none" stroke="#0b0d10" stroke-opacity=".9" stroke-width="${sw+7}"${da}/>`;
    s+=`<rect ${geo} fill="${o.fill||col+'22'}" stroke="${col}" stroke-width="${sw}"${da}/>`;
    if(o.label!==false){const t=o.text?o.text(a,si,li):a.w+'×'+a.h,fs=o.fs||34;
      if(o.pill){const tw=[...t].length*fs*.62+22;s+=`<rect x="${a.x-tw/2}" y="${y-fs-20}" width="${tw}" height="${fs+12}" rx="9" fill="#0b0d10" fill-opacity=".88" stroke="${col}" stroke-width="2.5"/>`}
      s+=`<text x="${a.x}" y="${y-(o.pill?17:14)}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${col}" style="font-family:var(--font-mono);paint-order:stroke;stroke:#101214;stroke-width:${o.pill?0:7}px">${t}</text>`}}));
  return s;
}
const nsGT=(P,pick,o={})=>nsBoxes(P,pick,Object.assign({color:NS_GT,fill:'none',sw:6,halo:true,pill:true,fs:36,text:a=>'GT '+a.w+'×'+a.h},o));
/* 圖例：放在左下角；items=[[樣式,文字]]，樣式 gt / gtdash / prog / plain */
function nsLegend(y1,items){
  const fs=30,h=items.length*(fs+16)+18,w=Math.max(...items.map(([,t])=>[...t].length))*fs*1.02+110;
  let s=`<rect x="16" y="${y1-16-h}" width="${w}" height="${h}" rx="10" fill="#0b0d10" fill-opacity=".82"/>`;
  items.forEach(([k,t],i)=>{const yy=y1-16-h+18+i*(fs+16),c=k==='prog'?NS_PROG:k==='plain'?'#81ffdd':NS_GT;
    s+=k==='prog'?`<rect x="34" y="${yy+3}" width="54" height="${fs-6}" rx="6" fill="${c}" fill-opacity=".75" stroke="${c}" stroke-width="3"/>`
      :`<rect x="34" y="${yy+3}" width="54" height="${fs-6}" rx="6" fill="${k==='gtfill'?c+'55':'none'}" stroke="${c}" stroke-width="5"${k==='gtdash'?' stroke-dasharray="10 6"':''}/>`;
    s+=`<text x="104" y="${yy+fs-5}" font-size="${fs}" font-weight="700" fill="#fff" style="font-family:var(--font-cjk)">${t}</text>`});
  return s;
}
function nsFigure(host,label,y0=NS_Y0,y1=NS_Y1){
  host.classList.add('nsfig');
  host.innerHTML=`<canvas width="666" height="${Math.round((y1-y0)/2)}" style="aspect-ratio:${NSX.W}/${y1-y0}" aria-label="${esc(label)}"></canvas><svg viewBox="0 ${y0} ${NSX.W} ${y1-y0}" preserveAspectRatio="none" aria-hidden="true"></svg><span class="nsbadge">Codex 程式渲染 · 模擬 TEM</span>`;
  const cv=host.querySelector('canvas');cv._y=[y0,y1];return{cv,ov:host.querySelector('svg')};
}
const nsDraw=(cv,P,k=1)=>NSX.render(cv,P,{k,y0:(cv._y||[NS_Y0])[0],y1:(cv._y||[0,NS_Y1])[1]});

/* ---------- 1-1 追問 ---------- */
SAFE('ask',()=>{
  const R0=(s,l)=>s===1,ALL=()=>true;
  const Q=[
    {q:'這張圖是什麼？',v:'奈米片電晶體的 TEM 截面：左右兩組堆疊的 sheet，外圍包著介電層與閘極；左邊中間有一根直柱把 sheet 分成兩半。',t:'左：sheet＋中央直柱；右：sheet 堆疊；外圍有 liner 與外膜：<b>描述正確</b>。',r:'ok',pick:null},
    {q:'每邊有幾層 sheet？',v:'左右各三層。',t:'左右各 <b>2 層</b>：最下面那條像 sheet 的是 fin 頂部（基板），不是 sheet。',r:'ng',pick:ALL},
    {q:'右邊上下兩層一樣大嗎？',v:'兩層尺寸相同。',t:'上層 <b>170×74 px</b>、下層 <b>186×62 px</b>：上層厚 19%、窄 9%。',r:'ng',pick:R0},
    {q:'左邊 sheet 是右邊的幾倍寬？',v:'大約 1.5 倍。',t:'左 <b>416 px</b>（含中央直柱）、右下層 <b>186 px</b>：約 <b>2.2 倍</b>。',r:'ng',pick:(s,l)=>l===0},
    {q:'能把它畫回來嗎？',v:'（只能再描述一次：「兩組堆疊、外有閘極包覆……」）',t:'文字沒有可以執行、渲染、和原圖比對的東西：<b>對錯無從檢查</b>。',r:'na',pick:ALL},
    {q:'改成 3 層，哪裡跟著變？',v:'整體會變高一點。',t:'程式裡層數是全域參數：左右<b>同時</b>多一層、疊在最上面，外膜重新包覆、<b>中央直柱頂端跟著移</b>（左圖就是改完重跑的結果）。文字答案說不清這些連動。',r:'na',pick:ALL,P3:true}];
  const VD={ok:['✓','描述正確'],ng:['✗','和 GT 不符'],na:['?','無法核對']};
  const {cv,ov}=nsFigure($('nano1'),'程式模擬的 nanosheet TEM 截面',170,880),chips=$('n1-q'),asked=new Set();let cur=-1,all=false,shown=null,inited=false;
  const P3=nsClone(NS_TRUE);P3.count=3;
  chips.innerHTML=Q.map((q,i)=>`<button type="button" data-i="${i}" aria-pressed="false"><i>${i+1}</i>${esc(q.q)}</button>`).join('');
  function paint(P){if(shown===P)return;shown=P;nsDraw(cv,P)}
  function dims(){const q=cur>=0?Q[cur]:null,P=q&&q.P3?P3:NS_TRUE;if(inited)paint(P);
    const pick=all?()=>true:q&&q.pick,y1=cv._y[1];
    ov.innerHTML=!pick?'':q&&q.P3?nsBoxes(P,pick,{color:'#81ffdd',fill:'none',sw:5,halo:true,pill:true,fs:36})+nsLegend(y1,[['plain','改成 3 層後的程式尺寸（不是 GT）']]):nsGT(P,pick)+nsLegend(y1,[['gt','GT：程式參數（寬×高，px）']]);
    $('n1-cap').innerHTML=q&&q.P3?'改一個參數 <b>count = 3</b> 重新執行的結果（青框＝新尺寸，不是 GT）':'<b style="color:#9a7400">GT</b>：程式畫出的「樣品」，2 層 sheet，右側上層較窄、較厚。按「顯示 GT 尺寸」看黃框'}
  function show(i){
    cur=i;asked.add(i);const q=Q[i];
    $('n1-qt').textContent='Q'+(i+1)+'　'+q.q;$('n1-va').textContent=q.v;$('n1-ta').innerHTML=q.t;
    const vd=$('n1-vd');vd.className='verdict '+q.r;vd.textContent=VD[q.r][0]+'　'+VD[q.r][1];
    chips.querySelectorAll('button').forEach(b=>{const k=+b.dataset.i;b.setAttribute('aria-pressed',String(k===i));const ic=b.querySelector('i');ic.className=asked.has(k)?Q[k].r:'';ic.textContent=asked.has(k)?VD[Q[k].r][0]:k+1});
    const c={ok:0,ng:0,na:0};asked.forEach(k=>c[Q[k].r]++);
    $('n1-c-ok').textContent=c.ok;$('n1-c-ng').textContent=c.ng;$('n1-c-na').textContent=c.na;$('n1-c-n').textContent=asked.size;
    dims();
  }
  chips.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b)show(+b.dataset.i)});
  $('n1-dim').addEventListener('click',e=>{all=!all;e.currentTarget.setAttribute('aria-pressed',String(all));dims()});
  $('n1-qt').textContent='點下面的追問開始';$('n1-va').textContent='—';$('n1-ta').textContent='—';$('n1-vd').className='verdict';$('n1-vd').textContent='';
  document.addEventListener('slide',e=>{if(e.detail!=='ask'||inited)return;inited=true;setTimeout(dims,30)});
});

/* ---------- 1-2 表示形式 ---------- */
SAFE('reps',()=>{
  const COLS=['物件','位置座標','空間關係','重複規律','可調參數','能畫回去比'];
  const G=()=>NSX.geometry(NS_TRUE),pt=()=>NSX.pillarTop(NS_TRUE);
  const pillar=(o)=>`<rect x="${414-78}" y="${pt()}" width="156" height="${NS_Y1-pt()}" rx="40" ${o}/>`;
  const R=[
    {k:'emb',n:'DINO embedding',m:['p','n','n','n','n','n'],
     ov:()=>'',out:()=>{let h='';for(let i=0;i<48;i++){const v=(Math.sin(i*12.9898)*43758.5453)%1,a=Math.abs(v);h+=`<i style="background:hsl(${v>0?220:22} 60% ${88-a*45}%)"></i>`}return`<b>一個 1024 維向量</b><div class="vec">${h}</div><p>知道「像什麼」，能拿來比相似度；看不出東西在哪、多大、幾層。</p>`}},
    {k:'mask',n:'SAM mask',m:['p','y','n','n','n','n'],
     ov:()=>nsBoxes(NS_TRUE,null,{color:'#4f7bff',fill:'#1f4fb5aa',sw:2,label:false})+pillar('fill="#b3541e" fill-opacity=".55"'),
     out:()=>'<b>每個像素一個類別</b><p>邊界很清楚；但「兩層一樣大嗎」「左右差幾倍」要另外量，mask 也不知道它們是同一種結構重複兩次。</p>'},
    {k:'box',n:'偵測框',m:['y','p','n','n','n','n'],
     ov:()=>nsBoxes(NS_TRUE,null,{color:'#ffd28a',fill:'none',sw:5,text:(a,s,l)=>'sheet '+[.93,.91,.88,.9][s*2+l]}),
     out:()=>'<b>物件名稱＋矩形框</b><p>知道「有四個 sheet、大概在哪」；框貼不齊圓角與外膜，也沒有層與層的關係。</p>'},
    {k:'text',n:'VLM 文字',m:['y','p','p','p','n','n'],
     ov:()=>'',out:()=>'<div class="bubble">奈米片電晶體的 TEM 截面：左右兩組 sheet 堆疊，外圍有介電層與閘極，左側中間有一根直柱。</div><p>語意最完整；但數字是「大概」，而且<b>沒有東西可以拿來和原圖比</b>。</p>'},
    {k:'pix',n:'影像生成',m:['n','n','n','n','n','p'],
     ov:()=>'',out:()=>'<b>另一張像素圖</b><p>看起來很像，可以和原圖比；但裡面沒有任何可讀、可改的參數。</p>'},
    {k:'code',n:'程式',m:['y','y','y','y','y','y'],
     ov:()=>nsBoxes(NS_TRUE,null,{color:'#81ffdd',fill:'none',sw:4,dash:'14 9'}),
     out:()=>'<pre class="code" style="font-size:13.5px;background:#fff;padding:8px 10px">count = 2;  gap = 76\nleft  = [(416,62), (416,62)]\nright = [(186,62), (170,74)]\npillar = True\nrender() → 和原圖比</pre><p><b>層數、尺寸、位置都是可讀的數字</b>，執行後能畫回去比對。</p>'}];
  const sym={y:'✓',p:'△',n:'✗'};
  $('rp-mat').innerHTML='<thead><tr><th>輸出</th>'+COLS.map(c=>`<th>${c}</th>`).join('')+'</tr></thead><tbody>'+R.map((r,i)=>`<tr data-i="${i}"${r.k==='code'?' class="code"':''}><td>${r.n}</td>${r.m.map(v=>`<td class="${v}">${sym[v]}</td>`).join('')}</tr>`).join('')+'</tbody>';
  $('rp-btn').innerHTML=R.map((r,i)=>`<button type="button" data-i="${i}" aria-pressed="false">${r.n}</button>`).join('');
  const {cv,ov}=nsFigure($('rp-img'),'同一張模擬 TEM 截面');let drawn=false,cur=3;
  function sel(i){cur=i;const r=R[i];
    ov.innerHTML=r.ov();cv.style.filter=r.k==='pix'?'blur(2.5px) contrast(1.15)':'';
    $('rp-out').innerHTML=r.out();
    $('rp-btn').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===i)));
    $('rp-mat').querySelectorAll('tbody tr').forEach(t=>t.classList.toggle('on',+t.dataset.i===i));
  }
  $('rp-btn').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b)sel(+b.dataset.i)});
  $('rp-mat').addEventListener('click',e=>{const t=e.target.closest('tr[data-i]');if(t)sel(+t.dataset.i)});
  sel(3);
  document.addEventListener('slide',e=>{if(e.detail!=='reps'||drawn)return;drawn=true;setTimeout(()=>nsDraw(cv,NS_TRUE),30)});
});

/* ---------- 1-3 痛點 ---------- */
SAFE('pains',()=>{
  const ico={
    v:'<svg viewBox="0 0 300 96" aria-hidden="true"><rect x="8" y="14" width="80" height="58" rx="4" fill="#fff" stroke="#1f4fb5" stroke-width="2"/><text x="48" y="48" text-anchor="middle" font-size="14" fill="#3e4b5b">原圖</text><rect x="112" y="14" width="80" height="58" rx="4" fill="#fff" stroke="#b3541e" stroke-width="2"/><text x="152" y="48" text-anchor="middle" font-size="14" fill="#3e4b5b">渲染</text><text x="100" y="48" text-anchor="middle" font-size="18" fill="#1f4fb5" font-weight="700">↔</text><rect x="210" y="30" width="80" height="12" rx="3" fill="#e3ebfa"/><rect x="210" y="30" width="62" height="12" rx="3" fill="#1f4fb5"/><text x="250" y="62" text-anchor="middle" font-size="14" fill="#1f4fb5" font-weight="700">分數 0.78</text></svg>',
    l:'<svg viewBox="0 0 300 96" aria-hidden="true"><rect x="8" y="22" width="88" height="50" rx="4" fill="#17202b"/><text x="52" y="52" text-anchor="middle" font-size="15" fill="#ffd28a" font-family="monospace">scene()</text>'+['名稱','框','mask','深度'].map((t,i)=>`<path d="M96 47L170 ${14+i*22}" stroke="#1f4fb5" stroke-width="1.6"/><rect x="172" y="${4+i*22}" width="70" height="19" rx="3" fill="#e3ebfa"/><text x="207" y="${18+i*22}" text-anchor="middle" font-size="13" fill="#1f4fb5">${t}</text>`).join('')+'</svg>',
    s:'<svg viewBox="0 0 300 96" aria-hidden="true"><path d="M30 80H160M30 80V8" stroke="#6a7888" stroke-width="2"/><path d="M30 80L120 30" stroke="#1f4fb5" stroke-width="4"/><path d="M120 30l-14 1 7 11z" fill="#1f4fb5"/><text x="176" y="40" font-size="15" fill="#1f4fb5" font-family="monospace">x=1.2, y=0.4</text><text x="176" y="64" font-size="15" fill="#1f4fb5" font-family="monospace">θ = 29°</text></svg>',
    e:'<svg viewBox="0 0 300 96" aria-hidden="true"><rect x="10" y="42" width="110" height="6" rx="3" fill="#d3dbe4"/><circle cx="84" cy="45" r="11" fill="#1f4fb5"/><text x="64" y="24" font-size="14" fill="#1f4fb5" font-family="monospace">w = 2.79</text><path d="M134 45h30" stroke="#b3541e" stroke-width="2.5"/><path d="M164 45l-9-6v12z" fill="#b3541e"/><rect x="178" y="34" width="26" height="22" fill="#d3dbe4" stroke="#9aa8b8"/><rect x="214" y="34" width="78" height="22" fill="#f8e9df" stroke="#b3541e" stroke-width="2"/></svg>'};
  const P=[
    ['①','驗不了','VLM 回答一段文字：對不對，只能靠人再看一次。開場的 6 個追問，有 2 題根本無從核對。','v','程式能畫回去','執行後和原圖並排比：差多少、差在哪，都算得出來。','verify'],
    ['②','標不起','名稱 → 框 → 輪廓 → 深度 → 3D，越細越貴：COCO 實例分割約每 1,000 個物件 22 工時、Cityscapes 精細標註每張超過 1.5 小時。','l','程式就是全部標註','場景寫成程式，框、mask、深度、新視角都能直接導出。','labels'],
    ['③','看不準','認得出是什麼，方向卻畫反；VLM 常把「是什麼」講對、把「在哪裡、朝哪邊」講錯。','s','方向寫成座標','位置與朝向是程式裡的數字，畫錯一眼就看得出來，也能換視角重算。','space'],
    ['④','改不動','文字描述不能換視角、不能改尺寸、不能問「如果」：輸出是終點，不是起點。','e','改參數就重畫','改一行再執行，就是新的畫面：拉開鏡頭、抬高攝影機、紙箱加寬。','edit']];
  $('pg').innerHTML=P.map(([n,t,d,ic,ft,fd,go],i)=>`<div class="pcard" role="button" tabindex="0" aria-expanded="false" data-i="${i}">
    <div class="pain"><span class="k">痛點 ${n}</span><h3>${t}</h3><p>${d}</p></div>
    <div class="ar" aria-hidden="true">→</div>
    <div class="fix"><span class="k">程式的解法</span><h3>${ft}</h3><p>${fd}</p>${ico[ic]}<span class="go" data-goid="${go}">看示範 →</span></div></div>`).join('');
  const tog=c=>{const o=!c.classList.contains('open');c.classList.toggle('open',o);c.setAttribute('aria-expanded',String(o))};
  $('pg').addEventListener('click',e=>{if(e.target.closest('[data-goid]'))return;const c=e.target.closest('.pcard');if(c)tog(c)});
  $('pg').addEventListener('keydown',e=>{const c=e.target.closest('.pcard');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();tog(c)}});
});

/* ---------- 2-0 成果拼貼 ---------- */
SAFE('gallery',()=>{
  const T=[['g_cactus',480,242,'Three.js','仙人掌盆栽 → Three.js'],['g_hall',408,230,'Three.js','酒館室內 → Three.js'],['g_living',570,195,'Three.js','客廳 → Three.js'],
    ['g_bus',512,192,'Three.js','高架道路與巴士 → Three.js'],['g_marmot',685,230,'SVG','土撥鼠 → SVG'],['g_surf',648,208,'SVG','衝浪 → SVG'],
    ['g_html',490,142,'HTML','網頁截圖 → HTML'],['g_cabinet',423,256,'Blender','抽屜櫃 → Blender'],['g_icecream',502,268,'Blender','冰淇淋甜點 → Blender']];
  $('gal').innerHTML=T.map(([f,w,h,tag,cap],i)=>`<button type="button" class="tile" data-i="${i}" aria-label="${cap}，點擊放大"><img src="img/${f}.jpg" width="${w}" height="${h}" alt="${cap}：左為輸入、右為程式渲染"><span>${tag}</span></button>`).join('');
  const lb=$('gal-lb');
  $('gal').addEventListener('click',e=>{const b=e.target.closest('.tile');if(!b)return;const t=T[+b.dataset.i];$('gal-lbi').src='img/'+t[0]+'.jpg';$('gal-lbi').alt=t[4];$('gal-lbc').textContent=t[4]+'（左：輸入；右：程式執行後的畫面）';lb.hidden=false});
  lb.addEventListener('click',()=>{lb.hidden=true});
  document.addEventListener('slide',()=>{lb.hidden=true});
  let url=null;
  $('dv-f').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(!f)return;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);const v=$('dv');v.src=url;v.hidden=false;$('dv-ph').hidden=true;try{const p=v.play();p&&p.catch&&p.catch(()=>{})}catch(err){}});
  document.addEventListener('slide',e=>{if(e.detail!=='gallery'){const v=$('dv');try{v.pause()}catch(err){}}});
});

/* ---------- 3D：沿用 Codex v3 的 Three.js 場景 ---------- */
let LIB=null,libP=null;
function need3D(){
  if(libP)return libP;
  libP=new Promise(res=>{
    const ok=()=>{try{LIB=studioLib(window.THREE)}catch(e){console.warn('3D 初始化失敗',e);LIB=null}res(LIB)};
    if(window.THREE){ok();return}
    const add=(src,next)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=next;document.head.appendChild(s)};
    add('lib/three.min.js',()=>add('https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js',()=>{LIB=null;res(null)}));
  });
  return libP;
}
function dragView(cv,view,onChange,lim={p0:.12,p1:1.25}){
  let d=null;
  cv.addEventListener('pointerdown',e=>{d={x:e.clientX,y:e.clientY,yaw:view.yaw,pitch:view.pitch};try{cv.setPointerCapture(e.pointerId)}catch(err){}});
  cv.addEventListener('pointermove',e=>{if(!d)return;const r=cv.getBoundingClientRect(),k=cv.width/r.width;
    view.yaw=d.yaw-(e.clientX-d.x)*k*.006;view.pitch=Math.max(lim.p0,Math.min(lim.p1,d.pitch+(e.clientY-d.y)*k*.004));onChange()});
  const end=()=>{d=null};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
}
const raf1=f=>{let q=false;return()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;f()})}};

/* ---------- 2-1 畫回去對答案 ---------- */
SAFE('verify',()=>{
  const W=672,H=434,cT=$('vf-t'),cC=$('vf-c'),cH=$('vf-h'),sl=$('vf-s');
  const frames=[];let ref=null,timer=null,mae=new Array(11).fill(null),swept=false,live=false;
  $('vf-bars').innerHTML=Array.from({length:11},(_,i)=>`<i data-i="${i}" title="位置 ${i}" style="height:2%"></i>`).join('');
  const frame=n=>{if(!frames[n]){const a=new Image();a.src='media/book'+n+'.jpg';frames[n]=a}return frames[n]};
  function draw(ctx,n){if(live&&LIB)ctx.drawImage(LIB.render('desk',W,H,{yaw:.24,pitch:.57,shift:.08*n}),0,0);else{const f=frame(n);if(f.complete&&f.naturalWidth)ctx.drawImage(f,0,0,W,H)}}
  function setRef(){const t=cT.getContext('2d',{willReadFrequently:true});draw(t,0);ref=t.getImageData(0,0,W,H).data}
  function update(){
    const n=+sl.value;$('vf-so').textContent=(2.93+.08*n).toFixed(2);
    if(!ref)return;
    const c=cC.getContext('2d',{willReadFrequently:true});draw(c,n);
    const p=c.getImageData(0,0,W,H).data,o=cH.getContext('2d'),m=o.createImageData(W,H);let sum=0;
    for(let i=0;i<p.length;i+=4){const e=(Math.abs(p[i]-ref[i])+Math.abs(p[i+1]-ref[i+1])+Math.abs(p[i+2]-ref[i+2]))/3;sum+=e;const v=Math.min(e/98,1);m.data[i]=15+240*v;m.data[i+1]=33+157*v;m.data[i+2]=57-28*v;m.data[i+3]=255}
    o.putImageData(m,0,0);const v=sum/(W*H);mae[n]=v;$('vf-m').textContent=v.toFixed(3);bars(n);return v;
  }
  function bars(n){
    const mx=Math.max(...mae.filter(x=>x!==null),1),valid=mae.map((v,i)=>[v,i]).filter(a=>a[0]!==null),best=swept&&valid.length?valid.reduce((a,b)=>b[0]<a[0]?b:a)[1]:-1;
    $('vf-bars').querySelectorAll('i').forEach((b,i)=>{b.style.height=mae[i]===null?'2%':Math.max(2,mae[i]/mx*100)+'%';b.className=i===best?'best':i===n?'cur':''});
  }
  function stop(){clearInterval(timer);timer=null;$('vf-go').textContent='自動試 11 個位置'}
  function sweep(){stop();let k=10,best=1e9,pos=0;const ch=$('vf-chain').querySelectorAll('span');
    timer=setInterval(()=>{sl.value=k;const v=update();ch.forEach((s,j)=>s.classList.toggle('hl',j===(10-k)%5));if(v<best){best=v;pos=k}$('vf-go').textContent=`評估中 ${11-k} / 11`;
      if(--k<0){stop();swept=true;sl.value=pos;update();ch.forEach(s=>s.classList.remove('hl'));$('vf-best').textContent=best.toFixed(3);$('vf-go').textContent='再試一次'}},150)}
  $('vf-go').addEventListener('click',sweep);
  sl.addEventListener('input',()=>{stop();update()});
  let inited=false;
  function init(){if(inited)return;inited=true;
    need3D().then(L=>{live=!!L;$('vf-mode').textContent=live?'Three.js 即時渲染':'預先渲染的圖版';
      const go=()=>{setRef();update()};
      if(live)go();else{let n=0;for(let i=0;i<11;i++){const f=frame(i);if(f.complete)n++;else f.onload=()=>{if(++n>=11)go()}}if(n>=11)go()}});
  }
  document.addEventListener('slide',e=>{if(e.detail==='verify')init();else stop()});
});

/* ---------- 2-2 標註一次導出 ---------- */
const OBJ_NAMES=['相機','杯子','鏡頭蓋','筆記本','筆'];
const OBJ_COL=['#1f4fb5','#1f7a4d','#6a4fb5','#b3541e','#c28a12'];
function sceneLayers(W,H,view){
  const T=window.THREE,L=LIB,out={};
  const el=L.render('desk',W,H,{yaw:view.yaw,pitch:view.pitch});
  const img=document.createElement('canvas');img.width=W;img.height=H;img.getContext('2d').drawImage(el,0,0);out.img=img;
  const cam=L.cam(),desk=L.desk,o=L.objs,groups=[o.camera,o.mug,o.cap,o.book,o.pen];
  const map=new Map();groups.forEach((g,k)=>g.traverse(m=>{if(m.isMesh)map.set(m,k)}));
  const saved=[];desk.traverse(m=>{if(m.isMesh)saved.push([m,m.material,m.visible])});
  const bg=desk.background,PAL=[0xff0000,0x00ff00,0x0000ff,0xffff00,0xff00ff].map(c=>new T.MeshBasicMaterial({color:c}));
  desk.background=new T.Color(0x000000);
  saved.forEach(([m])=>{const k=map.get(m);if(k===undefined||m.material.transparent){m.visible=false;return}m.material=PAL[k]});
  L.renderer.render(desk,cam);
  const mc=document.createElement('canvas');mc.width=W;mc.height=H;const mx=mc.getContext('2d',{willReadFrequently:true});mx.drawImage(L.renderer.domElement,0,0);
  const px=mx.getImageData(0,0,W,H).data,ids=new Int8Array(W*H).fill(-1),REF=[[255,0,0],[0,255,0],[0,0,255],[255,255,0],[255,0,255]];
  for(let i=0,j=0;i<px.length;i+=4,j++){const r=px[i],g=px[i+1],b=px[i+2];if(r+g+b<120)continue;let bk=-1,bd=1e9;for(let k=0;k<5;k++){const d=(r-REF[k][0])**2+(g-REF[k][1])**2+(b-REF[k][2])**2;if(d<bd){bd=d;bk=k}}if(bd<26000)ids[j]=bk}
  out.ids=ids;
  const bb=REF.map(()=>[1e9,1e9,-1,-1,0]);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=ids[y*W+x];if(k<0)continue;const b=bb[k];if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;b[4]++}
  out.bb=bb;
  /* depth */
  const dm=new T.MeshDepthMaterial();saved.forEach(([m])=>{if(m.visible)m.material=dm});
  const c2=cam.clone();c2.near=12.5;c2.far=23.5;c2.updateProjectionMatrix();L.renderer.render(desk,c2);
  const dc=document.createElement('canvas');dc.width=W;dc.height=H;const dx=dc.getContext('2d',{willReadFrequently:true});dx.drawImage(L.renderer.domElement,0,0);out.depth=dx.getImageData(0,0,W,H);
  saved.forEach(([m,mat,v])=>{m.material=mat;m.visible=v});desk.background=bg;dm.dispose();PAL.forEach(p=>p.dispose());
  return out;
}
const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`};
function chipAt(c,x,y,t,col){c.font='600 22px "PingFang TC","Noto Sans TC",sans-serif';const w=c.measureText(t).width+16;x=Math.max(2,Math.min(c.canvas.width-w-2,x));y=Math.max(2,Math.min(c.canvas.height-32,y));c.fillStyle=col;c.fillRect(x,y,w,30);c.fillStyle='#fff';c.fillText(t,x+8,y+22)}
SAFE('labels',()=>{
  const cv=$('lb-c'),W=cv.width,H=cv.height,ctx=cv.getContext('2d'),view={yaw:.45,pitch:.48};let layer='img',data=null,ready=false;
  const NM={img:'影像',name:'名稱',box:'框',mask:'Mask',depth:'深度'};
  function paint(){
    if(!ready)return;data=sceneLayers(W,H,view);const d=data;
    ctx.clearRect(0,0,W,H);
    if(layer==='depth'){const im=ctx.createImageData(W,H),s=d.depth.data;for(let i=0;i<s.length;i+=4){const v=s[i]/255;if(v<.02){im.data[i]=27;im.data[i+1]=36;im.data[i+2]=48}else{im.data[i]=Math.round(255*Math.min(1,Math.max(0,1.6*v-.35)));im.data[i+1]=Math.round(255*Math.min(1,.25+.9*v*(1.2-v)*1.6));im.data[i+2]=Math.round(255*Math.max(0,.95-1.1*v))}im.data[i+3]=255}ctx.putImageData(im,0,0);
      ctx.fillStyle='rgba(23,32,43,.8)';ctx.fillRect(W-250,H-44,240,34);const g=ctx.createLinearGradient(W-200,0,W-60,0);g.addColorStop(0,'rgb(0,64,242)');g.addColorStop(.5,'rgb(64,245,140)');g.addColorStop(1,'rgb(255,190,0)');ctx.fillStyle=g;ctx.fillRect(W-200,H-36,140,18);ctx.fillStyle='#fff';ctx.font='15px sans-serif';ctx.fillText('遠',W-240,H-21);ctx.fillText('近',W-50,H-21);}
    else{ctx.drawImage(d.img,0,0);
      if(layer==='mask'){ctx.fillStyle='rgba(251,252,253,.55)';ctx.fillRect(0,0,W,H);const im=ctx.getImageData(0,0,W,H);for(let j=0;j<d.ids.length;j++){const k=d.ids[j];if(k<0)continue;const n=parseInt(OBJ_COL[k].slice(1),16),i=j*4;im.data[i]=(n>>16)*.85+im.data[i]*.15;im.data[i+1]=(n>>8&255)*.85+im.data[i+1]*.15;im.data[i+2]=(n&255)*.85+im.data[i+2]*.15}ctx.putImageData(im,0,0)}
      if(layer==='box'||layer==='name'||layer==='mask'){d.bb.forEach((b,k)=>{if(b[4]<40)return;if(layer==='box'){ctx.strokeStyle=OBJ_COL[k];ctx.lineWidth=4;ctx.strokeRect(b[0]-3,b[1]-3,b[2]-b[0]+6,b[3]-b[1]+6)}chipAt(ctx,layer==='name'?(b[0]+b[2])/2-30:b[0]-3,layer==='name'?(b[1]+b[3])/2-15:b[1]-36,OBJ_NAMES[k]+(layer==='box'?`  ${b[2]-b[0]}×${b[3]-b[1]}`:''),OBJ_COL[k])})}
    }
    $('lb-badge').textContent=NM[layer]+' · 視角 '+Math.round(view.yaw*57.3)+'°';
  }
  const rp=raf1(paint);
  dragView(cv,view,rp);
  $('lb-btn').addEventListener('click',e=>{const b=e.target.closest('button[data-l]');if(!b)return;layer=b.dataset.l;$('lb-btn').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));rp()});
  document.addEventListener('slide',e=>{if(e.detail!=='labels')return;need3D().then(L=>{if(!L){$('lb-msg').textContent='這台電腦無法啟動 WebGL，3D 場景無法顯示。';return}$('lb-msg').hidden=true;ready=true;rp()})});
});

/* ---------- 2-3 空間：座標算關係 ---------- */
SAFE('space',()=>{
  const cv=$('sp-c'),W=cv.width,H=cv.height,ctx=cv.getContext('2d'),view={yaw:.45,pitch:.5};let ready=false;
  const PAIRS=[['筆記本','相機',3,0],['杯子','相機',1,0],['鏡頭蓋','杯子',2,1]];
  function center(g){const T=window.THREE,b=new T.Box3();g.updateWorldMatrix(true,true);g.traverse(m=>{if(m.isMesh&&!m.material.transparent){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))}});return b.getCenter(new T.Vector3())}
  function paint(){if(!ready)return;
    ctx.drawImage(LIB.render('desk',W,H,{yaw:view.yaw,pitch:view.pitch}),0,0);
    const cam=LIB.cam(),o=LIB.objs,G=[o.camera,o.mug,o.cap,o.book],P=G.map(g=>center(g).applyMatrix4(cam.matrixWorldInverse));
    $('sp-rel').innerHTML=PAIRS.map(([a,b,i,j])=>{const dx=P[i].x-P[j].x,dz=P[i].z-P[j].z,lr=dx>0?'右':'左',fb=dz>0?'前':'後';
      return`<li><span>${a} 在 ${b} 的 <b style="color:var(--accent-2);font-family:var(--font-cjk)">${lr}${fb}方</b></span><b>Δx ${dx>=0?'+':''}${dx.toFixed(1)}　Δz ${dz>=0?'+':''}${dz.toFixed(1)}</b></li>`}).join('')+`<li><span>目前視角（yaw）</span><b>${Math.round(((view.yaw*57.3)%360+360)%360)}°</b></li>`;
  }
  const rp=raf1(paint);dragView(cv,view,rp);
  document.addEventListener('slide',e=>{if(e.detail!=='space')return;need3D().then(L=>{if(!L){$('sp-msg').textContent='這台電腦無法啟動 WebGL，3D 場景無法顯示。';return}$('sp-msg').hidden=true;ready=true;rp()})});
});

/* ---------- 2-4 改一行 ---------- */
SAFE('edit',()=>{
  const cv=$('ed-c'),W=cv.width,H=cv.height,ctx=cv.getContext('2d'),sl=$('ed-s'),view={yaw:.62,pitch:.34};let ready=false,live=false,fl=0;
  const frames=Array.from({length:9},(_,i)=>{const a=new Image();a.src='media/lens'+i+'.jpg';return a});
  function code(sp){return[
    ['const optics = cameraModel().lensGroups;      <span class="cm">// 7 節鏡筒</span>',''],
    [`lens.spread = <mark>${sp.toFixed(2)}</mark>;              <span class="cm">// ← 只改這一行</span>`,'flash'],
    ['optics.forEach((ring, i) =>',''],['  ring.position.z = ring.z0 + lens.spread * (0.36 + 0.39 * i));',''],['render(scene, view);','']]
    .map(([t,k],i)=>`<span class="ln${k&&fl?' '+k:''}"><span class="no">${i+1}</span>${t}</span>`).join('')}
  function paint(){const sp=+sl.value/100;$('ed-so').textContent=sp.toFixed(2);$('ed-code').innerHTML=code(sp);
    if(!ready)return;
    if(live)ctx.drawImage(LIB.render('camera',W,H,{yaw:view.yaw,pitch:view.pitch,spread:sp}),0,0);
    else{const f=frames[Math.round(sp*8)];if(f.complete&&f.naturalWidth){ctx.fillStyle='#eef2f7';ctx.fillRect(0,0,W,H);const r=Math.min(W/f.naturalWidth,H/f.naturalHeight);ctx.drawImage(f,(W-f.naturalWidth*r)/2,(H-f.naturalHeight*r)/2,f.naturalWidth*r,f.naturalHeight*r)}}
  }
  const rp=raf1(paint);dragView(cv,view,()=>{if(live)rp()});
  let ft=null;sl.addEventListener('input',()=>{fl=1;clearTimeout(ft);ft=setTimeout(()=>{fl=0;rp()},700);rp()});
  paint();
  document.addEventListener('slide',e=>{if(e.detail!=='edit')return;need3D().then(L=>{live=!!L;ready=true;$('ed-msg').hidden=true;if(!live)cv.classList.remove('drag');rp()})});
});
setTimeout(()=>{need3D()},2500);
