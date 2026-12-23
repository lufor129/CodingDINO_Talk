import os
import re, sys, json, base64
# Project root = the folder above v5_src, so the build works from any checkout.
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ROOT + '/v5_src'
v4 = open(ROOT + '/site_v4/index.html', encoding='utf-8').read().split('\n')
L = lambda a, b: '\n'.join(v4[a-1:b])  # 1-based inclusive
rd = lambda p: open(p, encoding='utf-8').read()

# sanity anchors in v4
assert v4[10].strip() == '<style>', v4[10]
assert v4[406].strip() == '</style>', v4[406]
assert v4[1235].strip() == '<script>', v4[1235]
assert v4[1465].startswith('/* ===== shared harbour'), v4[1465]
assert v4[1530].startswith('/* ===== Demo A'), v4[1530]

head = L(1, 10) + '\n<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%226%22 fill=%22%231f4fb5%22/%3E%3Cpath stroke=%22%23ffda55%22 stroke-width=%225%22 stroke-linecap=%22round%22 d=%22M8 10H24M8 22H24%22/%3E%3C/svg%3E">'
meta_new = ('<meta name="claude:search" content="一份 25 頁的互動式組會簡報，固定 16:9 畫布：每頁有標題、一句結論、可操作的圖與重點卡，'
            '數字旁的小標號可點開出處。內容從影像理解的四個痛點（驗不了、標不起、看不準、改不動）談起，示範把影像寫成可執行程式的四種能力，'
            '並用一張奈米片元件截面貫穿全場：先示範製程模擬與 region mask、CD 驗收，再說明 CodingDINO 如何用 SFT 與 agentic RL（GRPO）、以凍結 DINO 的重建相似度當 reward 訓練，'
            '最後談 reward 的侷限。內含截面追問、渲染比對、3D 標註導出、製程模擬、post-training 流程圖、GRPO 排序長條與 region mask 重算等即時 demo，'
            '也可稱為論文導讀投影片。">')
head = re.sub(r'<meta name="claude:search" content="[^"]*">', meta_new, head)
head = head.replace('<title>Image as Executable Code</title>', '<title>Image as Executable Code · v6</title>', 1)
assert '· v6</title>' in head
assert meta_new in head

css = L(11, 406) + '\n' + rd(SRC + '/new.css') + '\n' + rd(SRC + '/lab.css') + '\n</style>'
body_open = L(408, 411)
# v6 order: the process lab sits right after the edit demo, as the fourth pain point applied to our cross-section.
slides = '\n'.join(rd(SRC + f) for f in ['/s1_cover_p1_p2.html', '/tem_lab_slide.html', '/s2_p3_p4_p5.html', '/s3_p6.html', '/s4_compare.html', '/s5_metrics.html', '/s6_bench.html'])
assert slides.count('<section class="slide') == 25

# notes.md is the single source of the talk script: '## slide-id', then one paragraph per line.
import html as H
notes = {k: [p for p in v.strip().split('\n') if p.strip()] for k, v in re.findall(r'^## (\S+)\n(.*?)(?=^## |\Z)', rd(SRC + '/notes.md'), re.S | re.M)}
ids = re.findall(r'<section class="slide[^"]*" id="([^"]+)"', slides)
assert set(ids) == set(notes), set(ids) ^ set(notes)
# {{slide-id}} in slides and notes becomes that slide's page number.
page = lambda t: re.sub(r'\{\{([\w-]+)\}\}', lambda m: str(ids.index(m[1]) + 1), t)
slides = page(slides); notes = {k: [page(p) for p in v] for k, v in notes.items()}
# A note line starting with '|' is a table row. The panel reads <p> only, so a row is a grid inside a paragraph.
def para(p):
    if not p.startswith('|'): return H.escape(p, quote=False)
    cells = [H.escape(c.strip(), quote=False) for c in p.strip('| ').split('|')]
    return f'<span class="ntr" style="display:inline-grid;grid-template-columns:repeat({len(cells)},9.5em)">' + ''.join(f'<span>{c}</span>' for c in cells) + '</span>'
script_md = ['# Image as Executable Code · 逐頁講稿\n', '由 `v5_src/notes.md` 產生；要改講稿請改那個檔，再執行 `python3 -I v5_src/build_v5.py`。\n']
for n, sid in enumerate(ids, 1):
    i = slides.index(f'id="{sid}"')
    a0 = slides.index('<aside class="nt">', i); a1 = slides.index('</aside>', a0)
    slides = slides[:a0] + '<aside class="nt">' + ''.join(f'<p>{para(p)}</p>' for p in notes[sid]) + slides[a1:]
    # Suggested minutes: spoken text at about 240 characters a minute, plus 8 seconds per live action.
    said = sum(len(re.sub(r'^【.+?】', '', p)) for p in notes[sid] if not re.match(r'\||【(操作|備查|Q&A)】', p))
    acts = sum(p.startswith('【操作】') for p in notes[sid])
    part = re.search(r'data-part="(\d)"', slides[i:]).group(1)
    mins = 0 if part == '6' or sid == 'refs' else max(.5, round((said / 240 + acts * 8 / 60) * 2) / 2)
    slides = slides[:i] + re.sub(r'data-min="[^"]*"', f'data-min="{mins:g}"', slides[i:], count=1)
    total = (0 if n == 1 else total) + mins
    short = re.search(r'data-short="([^"]+)"', slides[i:]).group(1)
    script_md += [f'\n## {n}. {short}' + (f'（約 {mins:g} 分）' if mins else '') + '\n'] + [
        p + ('\n' + '|---' * (p.count('|') - 1) + '|' if not notes[sid][j - 1].startswith('|') else '\n' if not notes[sid][j + 1].startswith('|') else '') if p.startswith('|')
        else re.sub(r'^【(.+?)】', r'**【\1】** ', p) + '\n' for j, p in enumerate(notes[sid])]
print('talk minutes', total)
open(ROOT + '/講稿.md', 'w', encoding='utf-8').write('\n'.join(script_md))
chrome = L(1226, 1236)
assert '1 / 22' in chrome
chrome = chrome.replace('1 / 22', '1 / 25')

engine = L(1237, 1465)
a = engine.index('const PARTS=')
b = engine.index('const stage=$(\'stage\')')
old_src = engine[a:b]
# keep reusable SRC entries from v4
def grab(key):
    m = re.search(r"\n  " + re.escape(key) + r":(.*?),?\n(?=  [\w'\"]+:|\};)", old_src, re.S)
    assert m, key
    return m.group(1).rstrip(',')
keep = {k: grab(k) for k in ['mazda', 'coco', 'city', 'nyu']}
new_src = """const PARTS=['開場','第一部分 · 影像理解的痛點','第二部分 · Image as Code 的四種能力','第三部分 · CodingDINO','第四部分 · Post-training 細節','第五部分 · Takeaway ＆ Future','Backup · 備用頁'];
const CH=[[1,'痛點'],[2,'四種能力'],[3,'CodingDINO'],[4,'Post-training'],[5,'總結']];
const ax=id=>`<a href="https://arxiv.org/abs/${id}">arXiv:${id}</a>`;
const CD='Yu et al. Learning to Represent What We See as Code with Agentic Reinforcement Learning（CodingDINO）. '+ax('2611.40817')+', 2026. ';
const SRC={
  cdf1:CD+'Fig. 1：玫瑰照片 → Blender 程式（N = 26 片花瓣）；棒球照片 → 207 行 SVG。圖片 CC BY 4.0。',
  cdf6:CD+'Fig. 6：同一張划船照片，CodingDINO、DeepSeek-V4.1-Flash、Qwen3.8-27B 寫出的 Three.js 重建。',
  cdq:CD+'附錄 Fig. 6–8（qual-threejs、qual-blender、qual-html-svg）：同一張輸入，CodingDINO、DeepSeek-V4.1-Flash、Qwen3.8-27B 分別寫出的 Three.js、Blender、HTML／SVG 重建。圖片 CC BY 4.0，本頁逐格裁切。',
  cdf9:CD+'Fig. 9 與 §9：影片 → Three.js 後由作者手改一行程式（三個例子）。',
  cdm:CD+'§3 方法與附錄 B：harness 工具、terminal reward 定義、SFT 與 GRPO 設定（Tables 10–11）。',
  cdr:CD+'<a href="https://arxiv.org/pdf/2611.40817v2#page=6">§3.3，頁 6</a> 提交有效性。<a href="https://arxiv.org/pdf/2611.40817v2#page=23">附錄 B.3，頁 23</a> 外觀、相對深度正規化與式 (3)。',
  cda:CD+'<a href="https://arxiv.org/pdf/2611.40817v2#page=18">附錄 A.1，頁 18–19</a>：六個 benchmark 的指標定義；Table 8：訓練各階段對照。',
  cdt:CD+'Tables 1–6：六個 benchmark 的完整結果；每個 benchmark 取一項外觀、一項結構或動態指標作主指標。只有 DeepSeek-V4.1-Flash、Qwen3.8-27B 與 CodingDINO 系列由作者自行評測，其餘數字引自各 benchmark 原文。',
  cd3:CD+'Table 3 與 §4.2：VFIG-Bench render 成功率 Qwen3.8-27B 0.650、CodingDINO-SFT 0.488、CodingDINO 1.000。',
  cd7:CD+'<a href="https://arxiv.org/pdf/2611.40817v2#page=13">Table 7</a> 與 §4.3：只換 reward 的 encoder，各自從同一個 SFT checkpoint 重訓 RL。Betti L1 mean：DINOv2 28.272、DINOv3 10.558、v2＋v3 12.930、＋深度 7.034。其餘「加深度」數字都是 v2＋v3 對 v2＋v3＋深度。',
  cmpp:'像素類。Wang & Bovik, <a href="https://ece.uwaterloo.ca/~z70wang/publications/SPM09.pdf">Mean Squared Error: Love It or Leave It?</a>, IEEE SPM 2009（MSE、SSIM 對平移、縮放、旋轉敏感）。Rodriguez et al. RLRF, '+ax('2505.20793')+', 2025（L2、Canny、DreamSim reward）。',
  cmpf:'特徵類。LPIPS '+ax('1801.03924')+'；DISTS '+ax('2004.07728')+'；CLIP '+ax('2103.00020')+'；Eyes Wide Shut '+ax('2401.06209')+'（CLIP > 0.95 但 DINOv2 < 0.6 的圖片對）；DreamSim '+ax('2306.09344')+'；StarVector '+ax('2312.11556')+'（DinoScore）；Design2Code '+ax('2403.03163')+'。',
  cmpv:'VLM 評審類。RRVF '+ax('2507.20766')+', 2025；ReLook '+ax('2510.11498')+', 2025；Visual-ERM '+ax('2603.13224')+', 2026。',
  cmpg:'幾何類。cadrille '+ax('2505.22914')+', 2025（IoU reward，無效輸出扣分）；SegSEM '+ax('2602.20471')+', 2026（mask IoU＋edge placement error）；SAM 微調量 CD '+ax('2409.13951')+', 2024。',
""" + ''.join(f"  {k}:{v},\n" for k, v in keep.items()) + "};\n"
engine = engine[:a] + new_src + engine[b:]

wm = ' · 標 LIVE 的 demo 為自製示意'
assert engine.count(wm) == 1
engine = engine.replace(wm, '')
# Stage directions, reference facts and Q&A stay in the presenter script, not in the on-screen narration.
filt = '/^【(提示|可略)】/'
assert engine.count(filt) == 1
engine = engine.replace(filt, '/^(<span class="ntr"|【(提示|可略|操作|備查|Q&(amp;)?A)】)/')
harbour = L(1466, 1530)

lib = rd(SRC + '/v3_tail.js').split('\n')
end = next(i for i, l in enumerate(lib) if l.strip() == 'return {render}')
assert lib[end+1].strip() == '}', lib[end+1]
studio = '\n'.join(lib[:end+2])
studio = studio.replace(' function render(type,w,h,opts={}){', ' let lastCam=null\n function render(type,w,h,opts={}){', 1)
studio = studio.replace(' cam.lookAt(target);renderer.render(auto?road:desk,cam)', ' cam.lookAt(target);lastCam=cam;renderer.render(auto?road:desk,cam)', 1)
studio = studio.replace(' return {render}', ' return {render,renderer,desk,objs:{camera:camBody,mug,cap,book,pen},cam:()=>lastCam}', 1)
assert 'lastCam=cam' in studio and 'objs:{camera' in studio and 'let lastCam=null' in studio

app = rd(SRC + '/app1.js') + '\n' + rd(SRC + '/app2.js') + '\n' + rd(SRC + '/lab.js')

# Embed the latest packaged tool, including its own Three.js and mesh exporter.
lab_root = ROOT + '/TEM_Lab/'
lab = rd(lab_root + 'TEM_Lab.html')
assert 'id=apply' in lab and 'TEMLab' in lab
lab = lab.replace('</style>', rd(SRC + '/tem_lab_embed.css') + '</style>', 1)
with open(lab_root + 'Preview.png', 'rb') as preview:
    png = 'data:image/png;base64,' + base64.b64encode(preview.read()).decode('ascii')
embed = rd(SRC + '/tem_lab_embed.js').replace('/*PREVIEW*/', json.dumps(png))
app += '\n' + embed.replace('/*EMBED*/', json.dumps(lab, ensure_ascii=False).replace('<', r'\u003c'))

tail_start = next(i for i, l in enumerate(v4) if l.startswith('/* ===== 開始 ===== */'))
tail = '\n'.join(v4[tail_start:])
assert tail.rstrip().endswith('</html>')

out = '\n'.join([head, css, body_open, slides, chrome, engine, harbour, studio, app, tail])
open(ROOT + '/site/index.html', 'w', encoding='utf-8').write(out)
print('written', len(out.encode('utf-8')), 'bytes,', out.count('<section class="slide'), 'slides')
