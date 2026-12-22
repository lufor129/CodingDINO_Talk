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
