// An abstract bundle of open cubic paths. The real measurements are plotted below.
(() => {
  const canvas = document.querySelector('#art');
  const ctx = canvas.getContext('2d');
  const {sin,cos,PI} = Math;
  function draw() {
    let seed=17;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=W*dpr; canvas.height=H*dpr;
    ctx.setTransform(dpr*W/820,0,0,dpr*H/460,0,0);
    const dot=(x,y,r,fill)=>{
      ctx.fillStyle=fill;
      ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
    };
    for(let x=16;x<820;x+=48)for(let y=13;y<460;y+=48) {
      const size=random()<.085?3:0.8;
      ctx.fillStyle='rgba(142,231,210,.22)';
      ctx.fillRect(x-size,y-.48,size*2,.96);ctx.fillRect(x-.48,y-size,.96,size*2);
    }
    // Vary control polygons across the bundle to form two twisting lobes.
    const knots=s=>[
      [[-40,283-75*s],[162,452+102*s],[320-48*s,77-39*s],[545-24*s,82-37*s]],
      [[545-24*s,82-37*s],[782-68*s,87-35*s],[245+154*s,499+38*s],[314+78*s,291+64*s]],
      [[314+78*s,291+64*s],[368+20*s,128+84*s],[568,180-109*s],[906,356-107*s]]
    ];
    function cubic(points,t){
      const a=1-t;
      return [0,1].map(i=>a*a*a*points[0][i]+3*t*a*a*points[1][i]+3*t*t*a*points[2][i]+t*t*t*points[3][i]);
    }
    const pos=(k,t)=>cubic(k[Math.floor(t)],t%1);
    const color=ctx.createLinearGradient(90,120,820,325);
    [[0,'#25f2b8'],[.36,'#49fabb'],[.61,'#7dffda'],[1,'#32bad1']].forEach(([a,b])=>color.addColorStop(a,b));
    for(let i=0;i<1450;i++){
      const [x,y]=pos(knots(2.45*random()-1.15),random()*3);
      ctx.globalAlpha=.1+random()*.36;
      dot(x+(random()-.5)*100,y+(random()-.5)*110,random()*1.05+.15,color);
    }
    ctx.globalCompositeOperation='lighter';
    for(let j=0;j<47;j++){
      const s=j/23-1, k=knots(s);
      ctx.lineWidth=j%9===0?.82:.46;
      ctx.strokeStyle=color;ctx.globalAlpha=.11+random()*.18;
      ctx.beginPath();ctx.moveTo(...k[0][0]);k.forEach(p=>ctx.bezierCurveTo(...p[1],...p[2],...p[3]));ctx.stroke();
      for(const p of k){
        let prev=p[0], step=0;
        for(let l=1;l<=370;l++) {
          const v=cubic(p,l/370);step+=Math.hypot(v[0]-prev[0],v[1]-prev[1]);prev=v;
          if(step>5.2){
            step=0;ctx.globalAlpha=.24+random()*.60;
            dot(...v,.38+random()*.68,color);
          }
        }
      }
    }
    for(const s of [-.83,.03,.87]){
      const k=knots(s);
      ctx.lineWidth=s===.03?1.7:1.05;ctx.strokeStyle='#79ffdc';ctx.globalAlpha=s===.03?.92:.55;
      ctx.beginPath();ctx.moveTo(...k[0][0]);k.forEach(p=>ctx.bezierCurveTo(...p[1],...p[2],...p[3]));ctx.stroke();
      let step=2,prev=k[0][0];
      for(let i=1;i<2200;i++){
        const a=pos(k,i/2200*3);step+=Math.hypot(a[0]-prev[0],a[1]-prev[1]);prev=a;
        if(step<25+15*Math.sin(i/91))continue;
        step=0;
        const r=(1.4+random()*2.3)*(s===.03?1.15:.69);
        ctx.globalAlpha=.17;dot(...a,r*2.3,'#5fffd1');
        ctx.globalAlpha=.96;dot(...a,r,s===.03?'#defff6':'#6fffd2');
      }
    }
  }
  new ResizeObserver(draw).observe(canvas);
})();
