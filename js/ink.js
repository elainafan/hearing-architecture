// Layered ink landscape. Each rise, wash and stipple is drawn at the viewport's resolution.
function drawRanges(canvas) {
  let seed=6281;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const w=canvas.clientWidth, h=canvas.clientHeight;
  if(!w || !h)return;
  const scale=Math.min(window.devicePixelRatio||1.4,2);
  canvas.width=w*scale; canvas.height=h*scale;
  const g=canvas.getContext('2d');
  g.scale(scale,scale);
  function noise(n) {
    let samples=Array.from({length:n+2},()=>rnd()*2-1);
    return t=>{const i=Math.floor(n*t),r=t*n-i;return samples[i]*(1-r)+samples[i+1]*r};
  }
  const distance=Math.min(1.3,w/1200);
  function range(start,slope,amplitude,color,fade,scatter) {
    const knots=[8,15,30,75,180,410,800].map(n=>noise(Math.ceil(n*distance)));
    const yAt=t=>{
      const wave=knots.reduce((r,n,i)=>r+n(t)*Math.pow(.62,i),0);
      const edge=Math.pow(Math.abs(t-.43)*1.74,1.9);
      return (start-slope*edge+amplitude*(.34+edge)*wave)*h;
    };
    const paint=g.createLinearGradient(0,h*(start-slope-.07),0,h*(start+fade));
    paint.addColorStop(0,'rgba('+color+',.96)');
    paint.addColorStop(.66,'rgba('+color+',.42)');
    paint.addColorStop(1,'rgba('+color+',0)');
    g.beginPath();g.moveTo(0,h);
    for(let i=0;i<=w;i+=.75)g.lineTo(i,yAt(i/w));
    g.lineTo(w,h);g.closePath();g.fillStyle=paint;g.fill();
    g.save();g.clip();
    for(let i=0;i<Math.floor(w*7);i++){
      const x=rnd()*w, y=yAt(x/w)+rnd()**2*h*.15;
      g.globalAlpha=rnd()*.15;
      g.strokeStyle='rgb('+color+')';g.lineWidth=.25+rnd()*1.3;
      g.beginPath();g.moveTo(x,y);
      const m=3+rnd()*h*.07;
      g.quadraticCurveTo(x-m*.08,y+m*.32,x+m*(rnd()-.5),y+m);
      g.stroke();
    }
    g.restore();
    if(scatter)for(let i=0;i<Math.floor(w*.9);i++){
      const x=rnd()*w,y=yAt(x/w);
      g.fillStyle='rgba('+color+','+(rnd()*.31)+')';
      const size=.45+rnd()*2;
      g.beginPath();g.ellipse(x,y-rnd()*3,size,size*1.25,0,0,Math.PI*2);g.fill();
    }
  }
  const k=w<700?.68:1;
  range(.91,.36*k,.072,'172,180,159',.09,false);
  range(.955,.295*k,.07,'149,168,150',.07,false);
  range(.99,.24*k,.075,'122,148,132',.09,true);
  range(1.054,.28*k,.062,'94,123,109',.16,true);
  range(1.1,.185*k,.045,'69,105,91',.17,true);
}
function observeInk(el){
  let timer=0;
  drawRanges(el);
  const observer=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>drawRanges(el),110)});
  observer.observe(el);
  return ()=>{clearTimeout(timer);observer.disconnect()};
}
function scoreLines(){
  return `<svg class="staves" viewBox="0 0 1500 560" preserveAspectRatio="none" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width=".86">
    ${[0,1,2,3,4].map((_,k)=>`<path d="M-30 ${300+21*k} C185 ${375+14*k} 359 ${645-4*k} 680 ${425+9*k} S1030 ${25+15*k} 1245 ${240+11*k} Q1380 ${374+19*k} 1550 ${218+24*k}"/>`).join('')}
    </g>
    <g fill="currentColor"><circle cx="77" cy="395" r="3.3"/><circle cx="686" cy="439" r="3.1"/><circle cx="1396" cy="329" r="3.1"/></g>
  </svg>`;
}
