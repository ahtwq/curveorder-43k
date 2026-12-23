'use strict';
// Use the versioned release for hosted copies. Local builds can use the matching ZIPs on disk.
const RELEASE_BASE = 'https://github.com/ahtwq/curveorder-43k/releases/download/v1.0.0/';
const $=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const svgPaths={
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-5.5 5-5.5 15 0 20 5.5-5 5.5-15 0-20Z',
  quote:'M3 12C3 6 6 4 11 4v3c-3 .5-4 2-4 4h4v9H3ZM14 12c0-6 3-8 8-8v3c-3 .5-4 2-4 4h4v9h-8Z',
  menu:'M3 5h18M3 12h18M3 19h18',close:'M5 5l14 14M19 5 5 19',
  right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',up:'M12 20V4m-7 7 7-7 7 7',down:'m5 9 7 7 7-7',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  layers:'m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5',
  curve:'M4 17C4 6 12 18 19 6M4 15a2.1 2.1 0 1 1 0 4.2A2.1 2.1 0 0 1 4 15ZM20 2a2.1 2.1 0 1 1 0 4.2A2.1 2.1 0 0 1 20 2ZM4 12V4h10M10 4a1.3 1.3 0 1 1-2.6 0A1.3 1.3 0 0 1 10 4Z',
  points:'M3 19Q10 1 21 6M4 20h16M4 15h.1M8 10h.1M12 7h.1M16 6h.1M21 6h.1',
  branch:'M5 17V8M8 19c9 0 2-14 9-14M8 19h9M5 17a2.4 2.4 0 1 1-.01 0M5 3a2.4 2.4 0 1 1-.01 0M19 3a2.4 2.4 0 1 1-.01 0M19 17a2.4 2.4 0 1 1-.01 0',
  filter:'M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  reset:'M4 4v6h6m-6 0a8.5 8.5 0 1 1 1 7',
  expand:'M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4',
  shield:'m12 2 9 4v6q-1 7-9 10-8-3-9-10V6Zm-4 10 3 3 5-6',
  copy:'M9 9h12v12H9ZM5 15H3V3h12v2',
  file:'M5 2h10l5 5v15H5Zm9 0v6h6M9 13h6m-6 4h6',
  pack:'m12 2 10 5v10l-10 5-10-5V7Zm0 20V12L2 7m10 5 10-5M7 4.5l10 5',
  check:'m4 12 5 5L20 6'
};
function icon(key) {
  const content=key==='points' ?
    Array.from({length:16},(_,i)=>'<circle cx="'+(3+6*(i%4))+'" cy="'+(3+6*Math.floor(i/4))+'" r="1.35" stroke="none" fill="currentColor"/>').join(''):
    '<path d="'+svgPaths[key]+'"/>';
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+content+'</svg>';
}
all('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const curves=window.CURVES, files=window.PACKAGES;
let zh=false;
try{zh=localStorage.getItem('curve-language')==='zh'}catch{}
const tr=(en,cn)=>zh?cn:en;
const names={
  spiral:['Spiral','螺旋线'],fourier:['Fourier series','傅里叶曲线'],hairpin:['Hairpin bend','发夹弯'],
  highwave:['High-frequency wave','高频波'],arc_open:['Open arc','近闭合开弧'],zigzag:['Zigzag','锯齿线'],
  gaussian:['Gaussian peaks','高斯峰'],spline:['Cubic spline','三次样条'],piecewise:['Piecewise linear','分段线性曲线']
};
const sampleNames={
  3300693:['Two-gap spiral','双缺口螺旋线'],3300005:['High-frequency wave','高频波'],
  3500271:['Larger point set','大点集'],3600366:['Higher noise','高噪声']
};
const sampleLabel=m=>tr(...(sampleNames[m.id]||names[m.family]));
const schemes={gap:['Gap sampling','缺口采样'],density:['Variable density','变密度采样'],uniform:['Uniform grid','均匀网格'],random:['Independent random','独立随机采样'],stratified:['Stratified parameter','参数域分层'],arc:['Stratified arc length','弧长分层']};
const splitNames={
  train:['Training','训练集'],val:['Validation','验证集'],test:['In-distribution test','分布内测试'],
  ood_family:['OOD · New family','分布外 · 曲线族'],ood_size:['OOD · More points','分布外 · 点数'],ood_noise:['OOD · Higher noise','分布外 · 噪声'],
  preview:['Preview examples','预览算例']
};
const number=n=>n.toLocaleString('en-US');
const ids=['family','sampler','n','noise'];
const categories=m=>[m.family,m.sampler,m.n<110?'0':m.n<=128?'1':'2',m.noise_ratio>.5?'high':String(m.noise_ratio)];
let group='all', index=0, shown=[], zoom=1, center=[340,180], answer=null, layers={points:true,order:false,clean:false};
function makeFilters(){
  const options=[names,schemes,{'0':['100–109','100–109'],'1':['110–128','110–128'],'2':['> 128','> 128']},
    {'0':['0','0'],'0.1':['0.1','0.1'],'0.25':['0.25','0.25'],'0.5':['0.5','0.5'],high:['> 0.5','> 0.5']}];
  ids.forEach((key,i)=>{
    const s=$('#'+key), prev=s.value;
    s.innerHTML='<option value="">'+tr('All','全部')+'</option>'+Object.entries(options[i]).map(([v,label])=>'<option value="'+v+'">'+tr(...label)+'</option>').join('');
    s.value=prev;
  });
}
// Undo just the random rotation. Each layer uses the same isotropic projection.
function project(row,w,h,pad,undoRotation=true) {
  const theta=undoRotation?row.meta.theta:0,c=Math.cos(theta),s=Math.sin(theta);
  const orient=([x,y])=>[c*x+s*y,s*x-c*y];
  const clean=row.clean_dense.map(orient), observations=row.points.map(orient);
  const both=clean.concat(observations);
  const bounds=[0,1].map(k=>{const u=both.map(p=>p[k]);return [Math.min(...u),Math.max(...u)]});
  const [[x0,x1],[y0,y1]]=bounds;
  const a=Math.min((w-2*pad)/(x1-x0),(h-2*pad)/(y1-y0));
  const map=([x,y])=>[w/2+a*(x-(x1+x0)/2),h/2+a*(y-(y1+y0)/2)];
  return {points:observations.map(map),clean:clean.map(map),ideal:row.clean_ordered.map(orient).map(map)};
}
function line(points,stroke,width,attr=''){
  return '<polyline points="'+points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ')+'" fill="none" stroke-linejoin="round" stroke="'+stroke+'" stroke-width="'+width+'" '+attr+'/>';
}
function dots(points,r,color,attr=''){
  return '<g fill="'+color+'" '+attr+'>'+points.map(([x,y])=>'<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="'+r+'"/>').join('')+'</g>';
}
function gallery(){
  const values=ids.map(id=>$('#'+id).value);
  shown=curves.map((row,i)=>i).filter(i=>{
    const m=curves[i].meta;
    if(group!=='all' && (group==='test')!==(m.split==='test'))return false;
    return categories(m).every((v,j)=>!values[j] || v===values[j]);
  });
  const f=values.filter(Boolean).length;
  $('#filterN').textContent=f||'';
  $('#total').textContent=shown.length+tr(shown.length===1?' sample':' samples',' 个样本');
  all('[data-group]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.group===group));
  $('#nothing').hidden=shown.length!==0;
  $('#detail').hidden=$('.rail').hidden=!shown.length;
  const rail=$('#gallery');
  rail.innerHTML=shown.map(i=>{
    const row=curves[i],{clean,points}=project(row,156,74,6);
    const name=sampleLabel(row.meta);
    return '<button data-i="'+i+'" title="'+name+' · '+row.meta.id+'"><svg viewBox="0 0 156 74" aria-hidden="true">'+
      (i===0?'':line(clean,'#02a17d',1.7))+dots(points,row.meta.n>150?1.03:1.36,'#163d46')+'</svg>'+name+'</button>';
  }).join('');
  if(!shown.length)return;
  if(!shown.includes(index))choose(shown[0]);else{mark();inspect()}
  requestAnimationFrame(()=>{centerThumb();arrows()});
}
function mark(){
  all('[data-i]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.i)===index));
}
function centerThumb(){
  const rail=$('#gallery'), item=$('[data-i="'+index+'"]');
  if(!item)return;
  const r=rail.getBoundingClientRect(),v=item.getBoundingClientRect();
  if(v.left<r.left||v.right>r.right)rail.scrollLeft+=v.left-r.left+(v.width-r.width)/2;
}
function arrows(){
  const rail=$('#gallery');
  $('.prev').disabled=rail.scrollLeft<3;
  $('.next').disabled=rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-3;
}
function choose(i){
  index=i;zoom=1;center=[340,180];answer=null;
  layers={points:true,order:false,clean:index!==0};
  mark();inspect();centerThumb();
}
let minimumWidth=680;
function showView(){
  const plot=$('#plot');
  const width=Math.min(680,Math.max(minimumWidth,360*plot.clientWidth/Math.max(1,plot.clientHeight)))/zoom;
  const height=360/zoom;
  center=center.map((v,i)=>{const half=(i?height:width)/2,total=i?360:680;return Math.min(total-half,Math.max(v,half))});
  $('#plot').setAttribute('viewBox',[center[0]-width/2,center[1]-height/2,width,height].join(' '));
  $('#plot').classList.toggle('grab',zoom>1);
  $('#scale').textContent=Math.round(zoom*100)+'%';
  $('#minus').disabled=zoom===1;$('#plus').disabled=zoom===4;
}
function renderPlot(){
  const row=curves[index],{points:p,clean}=project(row,680,360,31);
  minimumWidth=Math.max(index===0?410:300,...p.concat(clean).map(([x])=>2*Math.abs(x-340)+54));
  const wide=$('#plot').clientWidth>420;
  let html='';
  const r=(row.meta.n>150?2.15:3.45)*(wide||minimumWidth<480?1:1.23);
  if(layers.order)html+=line(row.order.map(k=>p[k]),'#df752a',2.5);
  if(layers.clean)html+=line(clean,'#00aa7c',layers.order?1.9:2.6);
  if(layers.points)html+=dots(p,r,'#173949','stroke="white" stroke-width=".75"');
  if(index===0 && layers.points) {
    for(const [k,label,dx,dy] of [[1,'P',45,-22],[7,'A',45,24],[60,'B',-40,30]]){
      const [x,y]=p[k],a=x+dx,b=y+dy;
      const fill=label==='P'||(label==='A'&&layers.order)?'#00866c':'#b7530a';
      html+='<g '+(k===1?'':'class="candidate" data-pick="'+label+'"')+'>'+
        (layers.order || layers.clean ? '' : line([p[1],p[k]],'#bb793b',1.6,'stroke-dasharray="5 5"'))+line([p[k],[a,b]],fill,1.4)+
        dots([p[k]],7,fill,'stroke="white" stroke-width="2"')+dots([[a,b]],wide?14:18,fill)+
        '<text x="'+a+'" y="'+(b+.5)+'" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="'+(wide?15:21)+'" font-weight="650">'+label+'</text></g>';
    }
  }
  const active=all('[data-layer]').filter(el=>layers[el.dataset.layer]);
  all('[data-layer]').forEach(el=>{
    const on=layers[el.dataset.layer];el.setAttribute('aria-pressed',on);el.disabled=on&&active.length===1;
  });
  $('#plot').innerHTML=html;
  $('#plot').setAttribute('aria-label',sampleLabel(row.meta)+' · '+active.map(el=>el.textContent).join(', '));
  showView();
}
let url;
function inspect(){
  renderPlot();
  const row=curves[index],m=row.meta;
  $('#sample-title').textContent=sampleLabel(m);
  $('#sample-code').textContent=m.split+' / '+m.id;
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(new Blob([JSON.stringify(row)],{type:'application/json'}));
  $('#json').download=m.id+'.json';$('#json').href=url;
  const details=[
    [tr('Family','曲线族'),tr(...names[m.family])],
    [tr('Input points','输入点数'),m.n],
    [tr('Sampling','采样方式'),tr(...schemes[m.sampler])+(m.gap_count?' · '+m.gap_count+tr(m.gap_count===1?' gap':' gaps',' 个缺口'):'')],
    [tr('Nominal noise ratio','名义噪声比'),m.noise_ratio.toFixed(m.noise_ratio>.5?4:2)],
    [tr('Effective noise ratio','实测噪声比'),m.effective_noise_ratio.toFixed(4)]
  ];
  $('#sample-data').innerHTML=details.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');
  const hint=$('#insight');
  const quiz=index===0;
  if(quiz&&!layers.order&&!layers.clean){
    hint.innerHTML='<strong>'+tr('Which point is adjacent to P?','沿曲线与 P 相邻的是哪个点？')+'</strong><div class="row"><button class="btn small" data-pick="A">'+tr('Point A','点 A')+'</button><button class="btn small" data-pick="B">'+tr('Point B','点 B')+'</button></div>';
  }else if(quiz){
    const text=answer==='A'?tr('Correct. ','选对了。'):answer==='B'?tr('B is closer, but on another turn. ','B 更近，但在另一圈上。'):'';
    hint.innerHTML='<strong>'+text+tr('A is adjacent to P.','A 与 P 相邻。')+'</strong><p>'+tr('The gap makes PA longer. PB is only 59.4% as long, yet B is 59 positions away in the true order.','采样缺口拉长了 PA。PB 长度只有 PA 的 59.4%，但 B 与 P 在真实点序中相隔 59 个位置。')+'</p>';
  }else{
    hint.textContent=m.family==='highwave'?
      tr('The three waves use stratified arc-length sampling. Each is an independently generated curve.','三条高频波均按弧长分层采样，每条曲线独立生成。'):
      m.family==='piecewise'?tr('This family is held out of training. Straight segments connect nodes at random heights.','该曲线族未参与训练，由不同随机高度的节点线性插值得到。'):
      tr('Compare the ordered observations with the clean curve to see how spacing and noise affect the path.','将真实点序折线与参考曲线叠加，观察点间距与噪声对路径的影响。');
  }
  hint.insertAdjacentHTML('beforeend',layers.order?
    '<button data-action="reset" class="link" style="margin-top:12px">'+icon('reset')+tr('Reset view','重置视图')+'</button>':
    '<button data-action="show" class="btn solid">'+tr('Reveal order','显示真实点序')+icon('right')+'</button>');
}
function pick(choice){
  answer=choice;layers={points:true,order:true,clean:true};inspect();
}

function explain(){
  const stages=[
    [tr('Generate a curve','生成曲线'),tr('Draw shape parameters for one of five function graphs or three parametric curves. Save the dense, noise-free reference.','训练分布涵盖五类函数图像和三类参数曲线。随机生成形状并保存稠密无噪参考曲线。')],
    [tr('Sample points','沿曲线采样'),tr('Draw 100–128 points on a grid, randomly, in strata, at variable density, by arc length or with one or two gaps.','常规点数为 100–128。六种方式包括均匀、随机、分层、变密度、按弧长分层和一至两个缺口采样。')],
    [tr('Add noise','添加噪声'),tr('Scale Gaussian perturbations by the median spacing of adjacent clean points. Preserve the open path and add no outliers.','按相邻无噪点间距的中位数缩放高斯扰动。保持开放路径，不添加离群点。')],
    [tr('Transform and shuffle','变换并打乱'),tr('Apply the same rotation, scale and translation to all layers. Shuffle the observations and keep the reference permutation.','对各层同步旋转、缩放和平移。打乱观测点，保留恢复真实点序所需的排列。')]
  ];
  const row=curves.find(r=>r.meta.id===3300571);
  const {clean,points,ideal}=project(row,240,98,10);
  const finalPoints=project(row,240,98,10,false).points;
  $('#steps').innerHTML=stages.map(([title,desc],i)=>{
    let graph=i<3?line(clean,i===0?'#00846b':'#79bfb0',2.2):'';
    if(i)graph+=dots(i===1?ideal:i===2?points:finalPoints,2.1,i===2?'#d97430':'#103f46');
    if(i===3)graph+=finalPoints.slice(0,3).map(([x,y],j)=>dots([[x,y]],6.6,'#008467')+'<text x="'+x+'" y="'+(y+3)+'" fill="white" font-size="9" text-anchor="middle">'+(j+1)+'</text>').join('');
    return '<article><svg viewBox="0 0 240 98" aria-hidden="true">'+graph+'</svg><h3><span>0'+(i+1)+'</span>'+title+'</h3><p>'+desc+'</p></article>';
  }).join('');
  const metrics=[
    [tr('Point ordering','点序恢复'),tr('Compare the n − 1 undirected edges of the predicted path with the reference. Their overlap divided by n − 1 is adjacency F1. Exact recovery requires every edge, allowing either orientation. Report mean F1 and the percentage of exact recoveries.','比较预测路径与真实路径的 n − 1 条无向边。共有边数除以 n − 1 即邻接 F1。全部边都正确时，点序完整恢复，允许整体反转。报告平均 F1 和完整恢复率。')],
    [tr('Geometric accuracy','几何精度'),tr('Use a clamped cubic B-spline with 16 control points and uniform interior knots. Evaluate at 512 uniform parameters and resample at 384 equally spaced arc-length positions. Average the two directed mean squared nearest-point distances between fit and dense clean reference. Take the square root and report it as a percentage of the input bounding-box diagonal.','使用 16 个控制点、均匀内节点的夹持三次 B 样条。均匀取 512 个参数值，再按弧长等距重采样为 384 点。求拟合曲线和稠密无噪参考曲线两个方向的平均最近点距离平方，取均值后开方，报告其占输入包围盒对角线长度的百分比。')],
    [tr('Self-intersections','自交率'),tr('Report the fraction of curves with at least one self-intersection separately for the ordered polyline and the spline. For the latter, subsample 256 of the 512 spline points. Count only transverse intersections inside nonadjacent segments. Tangencies and very small loops can be missed.','分别报告点序折线与拟合样条至少出现一次自交的比例。样条检测从 512 个点中选取 256 点连成折线，只统计不相邻线段内部的横截相交。该检测会忽略相切，也可能漏掉极小的环。')]
  ];
  $('#metrics').innerHTML=metrics.map(([name,desc],i)=>'<details><summary><b>0'+(i+1)+'</b><span>'+name+'</span>'+icon('down')+'</summary><div><p>'+desc+'</p></div></details>').join('');
}

function distribution(){
  const parts=[['train','#007960'],['val','#65cba9'],['test','#499abc'],['ood','#e69c52']];
  const bars=parts.map(([key,color])=>{
    const count=key==='ood'?1000:files[key].count;
    const label=key==='ood'?tr('OOD tests','分布外测试'):tr(...splitNames[key]);
    return {count,label:label+' · '+number(count),color};
  });
  $('#distribution-bar').innerHTML='<div class="track" aria-hidden="true">'+bars.map(b=>'<span style="--color:'+b.color+';flex:'+b.count+'"></span>').join('')+'</div><div class="key">'+bars.map(b=>'<span><b style="--color:'+b.color+'"></b>'+b.label+'</span>').join('')+'</div>';
  const splits=['train','val','test','ood_family','ood_size','ood_noise'];
  $('#splits').innerHTML=splits.map((key,i)=>{
    const count=files[key].count;
    const columns=[tr(...splitNames[key]),number(count),key==='ood_size'?'150–500':'100–128',
      key==='ood_family'?tr('Piecewise linear','分段线性'):tr('All eight','全部八族'),
      ['5,000','125','125','300',tr('37 or 38','37 或 38'),'50'][i],
      key==='ood_noise'?tr('400 strata in [0.5, 1]','[0.5, 1] 内分 400 层'):tr(number(count/4)+' per level','每档 '+number(count/4))];
    return '<tr>'+columns.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
  }).join('');
}

function downloads(){
  const local=location.protocol==='file:'||['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  const base=local && !new URLSearchParams(location.search).has('release')?'downloads/':RELEASE_BASE;
  const groups=['preview','test','ood_family','ood_size','ood_noise','train','val'];
  $('#packages').innerHTML=groups.map(key=>{
    const {name,sha256,bytes,count}=files[key];
    const preview=key==='preview';
    const href=preview?'assets/'+name:base+name;
    const size=bytes<1048576?(bytes/1024).toFixed(1)+' KiB':bytes>1073741824?(bytes/1073741824).toFixed(2)+' GiB':(bytes/1048576).toFixed(2)+' MiB';
    const button='<a download class="btn '+(preview?'solid':'small')+'" href="'+href+'">'+icon('download')+tr('Download','下载')+'</a>';
    return '<div class="package">'+icon(preview?'file':'pack')+'<div><h3>'+tr(...splitNames[key])+'</h3><p>'+number(count)+tr(' curves',' 条曲线')+' · '+key+'</p></div><span>'+(preview?'JSON':'NPZ + JSONL')+'</span><span>'+size+'</span><button class="hash" data-hash="'+key+'" title="'+sha256+'" aria-label="'+tr('Copy SHA-256','复制 SHA-256')+' '+key+'">SHA-256 '+icon('copy')+'</button>'+button+'</div>';
  }).join('');
  $('#release-note').textContent=(base==='downloads/'?tr('Local files','本地文件'):'GitHub Releases')+' · v1.0.0 · '+tr('The preview examples are included in the test splits.','预览算例已包含在测试集中。');
}
function translate(){
  document.documentElement.lang=zh?'zh-CN':'en';
  for(const [key,en,cn] of [
    ['#filter','Filters','筛选'],['#menu','Menu','菜单'],['.prev','Previous examples','上一组算例'],['.next','Next examples','下一组算例'],
    ['#minus','Zoom out','缩小'],['#plus','Zoom in','放大'],['#expand','Expand plot','放大视图'],['.close','Close','关闭'],
    ['#gallery','Examples','算例'],['#nav','Navigation','导航']
  ]) $(key).setAttribute('aria-label',tr(en,cn));
  document.title='CurveOrder-43K · '+tr('Point ordering and curve reconstruction','点序恢复与平面开放曲线重建');
  all('[data-zh]').forEach(el=>{if(!el.dataset.en)el.dataset.en=el.textContent;el.textContent=zh?el.dataset.zh:el.dataset.en});
  makeFilters();gallery();explain();distribution();downloads();
}
$('#language').onclick=()=>{zh=!zh;try{localStorage.setItem('curve-language',zh?'zh':'en')}catch{}translate()};
function menu(open){
  $('#nav').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
  $('#menu').innerHTML=icon(open?'close':'menu');
}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{
  if(!e.composedPath().includes($('#menu'))&&$('#nav').classList.contains('open'))menu(false);
});
function activeSection(){
  const links=all('nav a');
  const last=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4;
  const current=last?links.at(-1):links.filter(el=>$(el.hash).getBoundingClientRect().top<=120).at(-1);
  links.forEach(el=>{el.classList.toggle('active',el===current);if(el===current)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')});
}
window.addEventListener('scroll',activeSection,{passive:true});
window.addEventListener('resize',()=>{activeSection();arrows();centerThumb()});
new ResizeObserver(()=>{if(shown.length)renderPlot()}).observe($('.plotbox'));
$('#filter').onclick=()=>{$('#filters').hidden=!$('#filters').hidden;$('#filter').setAttribute('aria-expanded',!$('#filters').hidden)};
all('.reset').forEach(b=>b.onclick=()=>{group='all';ids.forEach(k=>$('#'+k).value='');gallery()});
all('[data-group]').forEach(b=>b.onclick=()=>{group=b.dataset.group;gallery()});
$('#filters').onchange=gallery;
$('#gallery').onscroll=arrows;
for(const [elt,dir] of [['.prev',-1],['.next',1]]){
  $(elt).onclick=()=>{
    const rail=$('#gallery');
    rail.scrollBy({left:dir*(rail.clientWidth-24),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
}
$('#gallery').onclick=e=>{const t=e.target.closest('[data-i]');if(t)choose(Number(t.dataset.i))};
all('[data-layer]').forEach(el=>el.onclick=()=>{const k=el.dataset.layer;layers[k]=!layers[k];if(!layers.clean&&!layers.order)answer=null;inspect()});
$('#detail').addEventListener('click',e=>{
  const b=e.target.closest('[data-pick],[data-action]');
  if(!b)return;
  if(b.dataset.pick)pick(b.dataset.pick);
  else if(b.dataset.action==='reset')choose(index);
  else{layers.order=true;inspect()}
});
$('#plus').onclick=()=>{zoom=Math.min(4,zoom*1.5);showView()};
$('#minus').onclick=()=>{zoom=Math.max(1,zoom/1.5);showView()};
$('#scale').onclick=()=>{zoom=1;showView()};
let drag;
$('#plot').onpointerdown=e=>{
  if(zoom===1||e.target.closest('.candidate'))return;
  $('#plot').setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,...center];
};
$('#plot').onpointermove=e=>{
  if(!drag)return;
  const unit=$('#plot').getScreenCTM().a;
  center=[drag[2]-(e.clientX-drag[0])/unit,drag[3]-(e.clientY-drag[1])/unit];showView();
};
$('#plot').onpointerup=$('#plot').onpointercancel=()=>{drag=null};
function expand(state){
  $('#chart').classList.toggle('big',state);
  $('#expand').innerHTML=icon(state?'close':'expand');
  $('#expand').setAttribute('aria-label',state?tr('Close','关闭'):tr('Expand','放大'));
  all('header,footer,main>section:not(#examples),#examples .wrap>*:not(#detail),#inspector').forEach(e=>e.inert=state);
  $('#expand').focus({preventScroll:true});
}
$('#expand').onclick=()=>expand(!$('#chart').classList.contains('big'));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){menu(false);if($('#chart').classList.contains('big'))expand(false)}
});
$('#cite').onclick=$('#cite2').onclick=()=>$('#citation').showModal();
$('.close').onclick=()=>$('#citation').close();
$('#citation').onclick=e=>{if(e.target===$('#citation') && (e.clientX<e.target.getBoundingClientRect().left||e.clientX>e.target.getBoundingClientRect().right||e.clientY<e.target.getBoundingClientRect().top||e.clientY>e.target.getBoundingClientRect().bottom))e.target.close()};
async function copy(value,button){
  try{await navigator.clipboard.writeText(value)}
  catch{
    const field=document.createElement('textarea');field.value=value;
    ($('#citation').open?$('#citation'):document.body).append(field);
    field.select();const ok=document.execCommand('copy');field.remove();
    if(!ok){window.prompt(tr('Copy this text','复制下列内容'),value);return}
  }
  const old=button.innerHTML;
  button.disabled=true;button.innerHTML=icon('check')+tr('Copied','已复制');
  setTimeout(()=>{button.innerHTML=old;button.disabled=false},1400);
}
$('#copy').onclick=()=>copy($('#bib').textContent,$('#copy'));
$('#packages').onclick=e=>{const btn=e.target.closest('[data-hash]');if(btn)copy(files[btn.dataset.hash].sha256,btn)};
translate();activeSection();
