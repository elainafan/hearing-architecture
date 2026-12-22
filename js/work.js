// All points live in the image's native coordinate space. The SVG maps the
// image and the strokes together, including when the stage is enlarged.
function makeSegments(points){
 const steps=[0];
 for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1], [a,b]=points[i];
   steps.push(steps.at(-1)+Math.hypot(x-a,y-b));
 }
 const total=steps.at(-1);
 function at(t){
   const d=total*Math.min(1,Math.max(0,t));
   let i=1;
   while(i<steps.length-1 && steps[i]<d)i++;
   const r=(d-steps[i-1])/(steps[i]-steps[i-1]||1);
   return points[i-1].map((v,k)=>v+(points[i][k]-v)*r);
 }
 function near(x,y){
   let min={distance:Infinity,t:0};
   for(let i=1;i<points.length;i++){
     const [a,b]=points[i-1],dx=points[i][0]-a,dy=points[i][1]-b;
     const u=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
     const distance=Math.hypot(x-a-u*dx,y-b-u*dy);
     if(distance<min.distance) min={distance,t:(steps[i-1]+(steps[i]-steps[i-1])*u)/total};
   }
   return min;
 }
 return {at,near};
}
function scene(e,prefix=''){
  const [w,h]=e.size;
  return `<svg class="score" viewBox="0 0 ${w} ${h}" aria-label="${e.name}构件乐谱" style="--ratio:${w/h}" role="group">
    <image width="${w}" height="${h}" href="${e.image}" preserveAspectRatio="none"/>
    <g class="drawn">
    ${e.paths.map((p,i)=>`<g class="line-group" data-line="${i}">
       <polyline class="shadow-line" points="${p.points.join(' ')}"/>
       <polyline class="ink-line" points="${p.points.join(' ')}"/>
       <polyline class="lit-line" points="${p.points.join(' ')}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
       ${p.points.filter((a,i)=>p.points.length<15||!(i%12)).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${Math.max(w,h)*.0034}"/>`).join('')}
       <polyline class="hot-line" data-path="${i}" points="${p.points.join(' ')}"><title>${p.label}</title></polyline>
    </g>`).join('')}
    <g class="tracer" pointer-events="none"><circle r="${Math.max(w,h)*.017}" fill="#ffc866" opacity=".4"/><circle r="${Math.max(w,h)*.007}" stroke="#fff2c8" stroke-width="3" fill="#eea22f"/></g>
    </g></svg>`;
}
function stageButtons(e){
  return `<div class="stage-tools">
    <div class="modes"><button data-action="lines" aria-pressed="true">标注</button><button data-action="plain" aria-pressed="false">净图</button></div>
    <div>${e.original?`<button data-action="original">${icon('Image',16)} 原图</button>`:''}<button class="square" data-action="zoom" aria-label="放大建筑" title="放大建筑">${icon('Maximize2',17)}</button></div>
  </div>`;
}
function waveBars(values){
  let d='';
  for(let i=0;i<120;i++){
    const y=1+Math.max(values[i*2],values[i*2+1])*.22;
    d+=`M${i*4+2} ${24-y}v${2*y}`;
  }
  return `<path d="${d}" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>`;
}
function transportMarkup(e){
 const audio=!!e.tracks;
 return `<div class="player">
   <div class="song-row">
    <button class="play" data-action="play" aria-label="播放">${icon('Play',22,true)}</button>
    <div class="song-name"><h2>${e.title||'结构导览'}</h2>
      <span id="status" aria-live="polite">${e.rhythm||'结构导览'}</span></div>
    <div class="song-options">
     <button class="square" title="从头播放" aria-label="从头播放" data-action="restart">${icon('RotateCcw',18)}</button>
     <button class="square" title="循环" aria-label="循环" data-action="loop" aria-pressed="false">${icon('Repeat',18)}</button>
     ${audio?`<div class="volume"><button class="square" aria-label="静音" data-action="mute">${icon('Volume2',18)}</button>
       <label><input id="volume" aria-label="音量" type="range" min="0" max="100" value="${Math.round(volume*100)}"></label></div>`:''}
    </div>
   </div>
   <div class="waveform ${audio?'':'linear'}">
    <svg class="waves" viewBox="0 0 480 48" preserveAspectRatio="none" aria-hidden="true"></svg>
    <svg class="waves color" viewBox="0 0 480 48" preserveAspectRatio="none" aria-hidden="true"></svg>
    <i></i><input aria-label="播放进度" type="range" min="0" max="${e.duration}" value="0" step=".01" id="seek">
   </div>
   <div class="time"><time id="counter">00:00</time><span class="phrase"></span><time>${totalTime(e)}</time></div>
 </div>`;
}
function tracksMarkup(e){
 if(!e.tracks)return `<div class="paths-list"><h3>选择构件</h3>
    <div class="path-options">${e.paths.map((p,i)=>`<button data-action="line" data-num="${i}">${p.label}</button>`).join('')}</div></div>`;
 return `<div class="mix">
  <div class="mix-head"><h3>声部</h3>
  <div class="tabs"><button data-action="all">全曲</button><button data-action="solo">独奏</button><button data-action="mix">组合</button></div></div>
  <div class="parts">${e.tracks.slice(1).map((t,i)=>`<button data-action="instrument" data-num="${i+1}" aria-pressed="false">
     <span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>${t.alias?`<span class="instrument-name">${t.name}<small>${safeText(t.alias)}</small></span>`:t.name}<span class="select-dot"></span></button>`).join('')}</div>
  ${e.meter?'<button class="rest-link text-link" hidden data-action="next-note"></button>':''}
 </div>`;
}
function safeText(value){
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
// The source scores contain single-beat columns, grouped beats and a static
// pitch reference. Never treat pitch rows as a chronological sequence.
function notation(e){
  if(!e.score)return '';
  const {title,note,tables}=e.score, m=e.meter;
  const size=m.groups.reduce((a,b)=>a+b,0);
  return `<details class="sources notation">
    <summary>${safeText(title)} ${icon('ChevronDown',19)}</summary>
    <p>${safeText(note.replace('，精确位置见随附乐谱','').replace('̣ 为低八度','音符下方的点表示低八度'))}</p>
    ${tables.map((table,idx)=>{
      const t=(m.offset+idx*size)*60/m.bpm;
      const rows=table.rows.map((row,y)=>{
        let beat=0;
        return '<tr>'+row.map(([text,span],x)=>{
          const tag=x&&y>=table.headers?'td':'th';
          const cursor=(x && span===1 && tables.length>1)?` data-beat="${idx*size+beat}"`:'';
          if(x)beat+=span;
          return `<${tag} colspan="${span}"${cursor}>${safeText(text)}</${tag}>`;
        }).join('')+'</tr>';
      }).join('');
      return `<div class="music-table">
        ${table.title?`<button data-action="section" data-time="${t}" class="text-link">${icon('CirclePlay',17)} ${safeText(table.title)}</button>`:''}
        <div class="score-scroll" tabindex="0" role="region" aria-label="${safeText(title)}">
          <table aria-label="${safeText(table.title||title)}">${rows}</table>
        </div>
      </div>`;
    }).join('')}
  </details>`;
}
function meterMarkup(m){
  if(!m)return '';
  return `<div class="pulse-row" aria-hidden="true"><span class="cycle-text"></span>
    <div class="beat-groups">${m.groups.map(size=>`<span>${'<i></i>'.repeat(size)}</span>`).join('')}</div></div>`;
}
// Each row comes from one stem. Multiple architectural details can point to
// the same instrument. Their individual starting positions stay independent.
function voiceMap(e){
  if(!e.tracks)return '';
  const rows=new Map();
  e.paths.forEach(({track},i)=>{
    if(!rows.has(track))rows.set(track,[]);
    rows.get(track).push(i);
  });
  return `<div class="voice-map">
    <div class="voice-head">
      <span>建筑构件</span>
      <span class="voice-clock"><time id="guide-time">00:00</time><time>${totalTime(e)}</time></span>
      <span>声部独奏</span>
    </div>
    <div class="voice-body">
      ${Array.from(rows,([k,ids])=>{
        const t=e.tracks[k];
        return `<div class="voice-row" data-track="${k}">
          <div class="path-options">${ids.map(i=>{
            const label=safeText(e.paths[i].label);
            return `<button data-action="line" data-num="${i}" title="从${label}开始听" aria-label="从${label}开始听全曲">${label}</button>`;
          }).join('')}</div>
          <div class="voice-wave" aria-hidden="true">
            <svg viewBox="0 0 480 48" preserveAspectRatio="none">${waveBars(t.wave)}</svg>
          </div>
          <button class="voice-solo" data-action="voice" data-num="${k}" aria-pressed="false">
            <span>${safeText(t.name)}</span>${icon('Headphones',15)}
          </button>
        </div>`;
      }).join('')}
      <div class="voice-scrub">
        <i></i>
        <input id="guide-seek" type="range" aria-label="分轨波形播放进度" min="0" max="${e.duration}" step=".01" value="0">
      </div>
    </div>
  </div>`;
}
function listeningGuide(e){
  const parts=e.parts||e.paths.map((p,i)=>[i*5,p.label,'']);
  return `<section class="chapters">
    ${heading(e.parts?'乐段导赏':'路径导览',e.parts?'LISTENING GUIDE':'ROUTES')}
    <div class="chapter-list">
    ${parts.map(([s,name,text],i)=>`<button class="chapter" data-action="section" data-num="${i}" data-time="${s}">
      <time>${prettyTime(s)}</time>
      <span class="chapter-copy"><strong>${safeText(name)}</strong>${text?`<small>${safeText(text)}</small>`:''}</span>
      <span class="chapter-symbol" aria-hidden="true">${icon('Play',12,true)}${icon('Pause',12,true)}</span>
    </button>`).join('')}
    </div>
  </section>`;
}
function exhibitTemplate(e,idx){
  const u=e.id[0], prev=works[(idx+works.length-1)%works.length], next=works[(idx+1)%works.length];
  return `<article class="wrap work">
    <div class="work-nav"><div><a href="#${u}" class="crumb">${icon('ArrowLeft',17)} ${units[u].name}</a><i>/</i><b>${e.id}</b></div>
      <div class="work-step"><a href="#${prev.id}" aria-label="上一件 ${prev.name}" title="${prev.name}">${icon('ChevronLeft',18)}</a>
      <a href="#works" aria-label="${worksLabel}">${String(idx+1).padStart(2,'0')} <i>/</i> 09</a>
      <a href="#${next.id}" aria-label="下一件 ${next.name}" title="${next.name}">${icon('ChevronRight',18)}</a></div>
    </div>
    <div class="exhibit">
      <div class="stage">
        ${stageButtons(e)}
        <div class="viewport">${scene(e)}</div>
        <div class="stage-tail"><div class="pin"><i></i><span id="feature"></span>${e.tracks?'<button id="link-solo" data-action="link-solo"></button>':''}</div>
        ${e.id==='A1'?`<button class="pluck" data-action="gesture">${icon('Hand',15)} 沿檐抚奏</button>`:`<small>${icon('MousePointerClick',16)} 点击线条${e.tracks?'听对应乐段':'查看路径'}</small>`}</div>
      </div>
      <div class="work-title">
        <div class="kicker"><i></i>${e.place}</div>
        <h1>${e.name}</h1>
        <p>${e.intro}</p>
      </div>
      <div class="desk">${transportMarkup(e)}${tracksMarkup(e)}</div>
    </div>
    <div class="reading">
      <section class="essay">${heading('建筑与声音','COMPOSITION')}
        <p>${safeText(e.idea)}</p>
        ${voiceMap(e)}
        ${meterMarkup(e.meter)}
      </section>
      ${listeningGuide(e)}
    </div>
    ${notation(e)}
    <div class="next-work"><a href="#${prev.id}">${icon('ArrowLeft',18)}${prev.name}</a><a href="#map">${icon('Map',17)}<span>展厅导览</span></a><a href="#${next.id}">${next.name}${icon('ArrowRight',18)}</a></div>
  </article>`;
}
// Resolve the visible paths first. Adjacent cues on the same path share
// one continuous scan, while the original cue and chapter times stay intact.
function scanTimeline(e,selected){
  const candidates=selected.has(0)?[]:e.paths.flatMap((p,i)=>selected.has(p.track)?[i]:[]);
  const scans=[];
  e.motion.forEach(([start,path],i)=>{
    if(candidates.length && !selected.has(e.paths[path].track))path=candidates[i%candidates.length];
    if(scans.at(-1)?.[1]!==path)scans.push([start,path]);
  });
  return scans;
}
class Exhibit {
  constructor(e){
    this.e=e;
    this.mode='all';
    this.highlight=true;
    this.strokes=[];
    this.trace=-1;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.innerHTML=exhibitTemplate(e,works.indexOf(e));
    this.transport=new Transport(e,()=>this.update());
    this.segments=e.paths.map(p=>makeSegments(p.points));
    this.surface=$('.score');
    this.lines=$$('.line-group');
    this.timepoints=e.parts||e.motion;
    this.tracer=$('.tracer');
    this.stemButtons=$$('.parts button');
    this.seek=$('#seek');
    this.slider=$('.waveform');
    this.label=$('.phrase');
    this.counter=$('#counter');
    this.chapters=$$('.chapter');
    this.voices=$$('.voice-row');
    this.guide=$('.voice-map');
    this.guideTime=$('#guide-time');
    this.guideSeek=$('#guide-seek');
    if(e.meter){
      this.beats=$$('.beat-groups i');
      this.beatText=$('.cycle-text');
      this.notation=$('.notation');
      this.restLink=$('.rest-link');
      this.notation.ontoggle=()=>{this.lastBeat=null;this.draw()};
    }
    this.pathButtons=$$('.path-options button').sort((a,b)=>Number(a.dataset.num)-Number(b.dataset.num));
    this.setup();
    this.update();
    this.animate=()=>{
      this.transport.tick();
      if(this.transport.running)this.draw();
      this.frame=requestAnimationFrame(this.animate);
    };
    this.animate();
  }
  setup(){
    const tr=this.transport;
    for(const slider of [this.seek,this.guideSeek].filter(Boolean)){
      let resume=false;
      slider.addEventListener('pointerdown',()=>{
        resume=tr.active;
        if(resume)tr.pause();
      });
      const release=()=>{if(resume){resume=false;if(tr.time<tr.length)tr.play()}};
      slider.addEventListener('pointerup',release);
      slider.addEventListener('pointercancel',release);
      slider.addEventListener('lostpointercapture',release);
      slider.addEventListener('input',ev=>tr.seek(Number(ev.target.value)));
    }
    this.surface.addEventListener('click',ev=>{
      const hit=ev.target.closest('[data-path]');
      if(hit)this.jumpToPath(+hit.dataset.path);
    });
    if($('#volume'))$('#volume').oninput=ev=>{level(+ev.target.value/100);this.paintVolume()};
    this.paintVolume();
    this.pathButtons.forEach((b,i)=>{
      b.onpointerenter=()=>this.lines[i].classList.add('hover-line');
      b.onpointerleave=()=>this.lines[i].classList.remove('hover-line');
    });
  }
  paintVolume(){
    const b=$('[data-action="mute"]');
    if(!b)return;
    b.innerHTML=icon(volume?'Volume2':'VolumeX',18);
    b.setAttribute('aria-label',volume?'静音':'取消静音');
    $('#volume').value=volume*100;
  }
  update(){
    const tr=this.transport;
    if(this.scanSelection!==tr.selected){
      this.scanSelection=tr.selected;
      this.scans=scanTimeline(this.e,tr.selected);
    }
    const label=tr.active?'暂停':tr.silent?'开始导览':'播放';
    for(const b of $$('[data-action="play"]')){
      b.innerHTML=tr.waiting?'<i class="spin"></i>':icon(tr.running?'Pause':'Play',22,true);
      b.setAttribute('aria-label',label);b.title=label;
    }
    $('.listen').classList.toggle('is-on',tr.active&&!tr.silent);
    this.slider.classList.toggle('sounding',tr.active);
    if(!tr.silent){
      const keys=Array.from(tr.selected);
      this.envelope=-1;
      const status=tr.waiting?'正在载入乐曲…':this.mode==='all'?this.e.rhythm:
        keys.map(k=>this.e.tracks[k].name).join(' · ');
      if($('#status').textContent!==status)$('#status').textContent=status;
      for(const b of $$('.tabs button'))b.setAttribute('aria-pressed',b.dataset.action===this.mode);
      this.stemButtons.forEach((b,i)=>{
        const active=keys.includes(i+1);
        b.setAttribute('aria-pressed',active);
        b.setAttribute('aria-label',this.mode==='mix'?(active?'移除':'加入')+this.e.tracks[i+1].name:'独奏'+this.e.tracks[i+1].name);
      });
      for(const row of this.voices){
        const k=Number(row.dataset.track),b=row.querySelector('.voice-solo');
        const solo=this.mode==='solo'&&tr.selected.has(k);
        row.classList.toggle('quiet',!tr.selected.has(0)&&!tr.selected.has(k));
        b.setAttribute('aria-pressed',solo);
        b.title=solo?'回到全曲':'单听'+this.e.tracks[k].name;
        b.setAttribute('aria-label',b.title);
      }
      const key=keys.join(',');
      if(this.waveKey!==key){
        this.waveKey=key;
        const waves=keys.map(i=>this.e.tracks[i].wave);
        const paths=waveBars(waves[0].map((v,i)=>Math.max(...waves.map(a=>a[i]))));
        $$('.waves').forEach(el=>el.innerHTML=paths);
      }
    }
    this.draw();
  }
  draw(){
    const e=this.e,tr=this.transport,t=tr.time;
    this.seek.value=t;
    this.slider.style.setProperty('--progress',(100*t/tr.length)+'%');
    if(this.guide){
      this.guideSeek.value=t;
      this.guide.style.setProperty('--position',(100*t/tr.length)+'%');
    }
    const time=prettyTime(t===tr.length?Math.round(t):t);
    if(time!==this.lastTime){
      this.counter.textContent=time;this.lastTime=time;
      this.seek.setAttribute('aria-valuetext',time+' / '+totalTime(e));
      if(this.guideTime){
        this.guideTime.textContent=time;
        this.guideSeek.setAttribute('aria-valuetext',time+' / '+totalTime(e));
      }
    }
    const k=this.scans.findLastIndex(a=>a[0]<=t);
    const section=this.timepoints.findLastIndex(a=>a[0]<=t);
    const now=tr.active?'playing':t>0&&t<tr.length?'paused':'idle';
    if(section!==this.section||now!==this.guideState){
      this.section=section;
      this.guideState=now;
      this.chapters.forEach((b,i)=>{
        const here=i===section&&now!=='idle';
        b.classList.toggle('present',here);
        b.classList.toggle('playing',here&&now==='playing');
        if(here)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
        const verb=here?(now==='playing'?'暂停':'继续播放'):'播放';
        b.setAttribute('aria-label',verb+'，'+b.textContent.trim().replace(/\s+/g,' '));
        b.title=verb+this.timepoints[i][1];
      });
      this.label.textContent=this.chapters[section].querySelector('strong').textContent;
    }
    const startTime=this.timepoints[section][0],endTime=this.timepoints[section+1]?.[0]??tr.length;
    this.chapters[section].style.setProperty('--elapsed',100*(t-startTime)/(endTime-startTime)+'%');
    if(e.meter)this.markBeat(t);
    const [start,index]=this.scans[k],end=this.scans[k+1]?.[0]??e.motionEnd??e.duration;
    const q=Math.min(1,Math.max(0,(t-start)/(end-start)));
    // The recording can outlast the last scored bar. Keep its reverb audible
    // without suggesting that a new instrument is playing.
    const path=e.motionEnd!=null && t>=e.motionEnd?null:index;
    const feature=e.paths[path],track=feature?.track,label=feature?.label??'余音';
    if(this.trace!==path){
      this.trace=path;
      this.voices.forEach(row=>row.classList.toggle('linked',Number(row.dataset.track)===track));
      this.lines.forEach((line,i)=>line.classList.toggle('current',i===path));
      this.pathButtons.forEach((b,i)=>b.setAttribute('aria-pressed',i===path));
      this.trail=this.lines[path]?.querySelector('.lit-line');
      this.tracer.style.display=feature?'':'none';
      $('#feature').textContent=label;
    }
    const [x,y]=feature?this.segments[path].at(q):[null,null];
    if(feature){
      this.trail.style.strokeDashoffset=1-q;
      this.tracer.setAttribute('transform',`translate(${x} ${y})`);
    }
    if(e.tracks && this.linkMode!==this.mode+'-'+path){
      this.linkMode=this.mode+'-'+path;
      const link=$('#link-solo');
      link.hidden=!track && this.mode!=='solo';
      link.textContent=this.mode==='solo'?'回到全曲':track?'单听'+e.tracks[track].name:'';
    }
    const envelope=Math.floor(t*20);
    if(envelope!==this.envelope||!tr.running){
      this.envelope=envelope;
      if(this.restLink)this.showRest(envelope);
      this.stemButtons.forEach((b,i)=>{
        const audible=tr.selected.has(0)||tr.selected.has(i+1);
        const v=audible&&tr.running?(tr.envelopes[i+1][envelope]||0)/255:0;
        b.style.setProperty('--amp',v.toFixed(2));
        b.classList.toggle('lit',v>.1);
      });
      if(!this.reduced && e.tracks){
        this.lines.forEach((line,i)=>{
          const key=e.paths[i].track;
          const amplitude=tr.running&&(tr.selected.has(0)||tr.selected.has(key))?(tr.envelopes[key]?.[envelope]||0)/255:0;
          line.style.setProperty('--signal',amplitude.toFixed(2));
          if(path===i)this.tracer.firstElementChild.setAttribute('r',Math.max(...e.size)*(.014+.013*amplitude));
        });
      }
    }
    if(this.zoomed)$('#zoom-label').textContent=label+' · '+time;
    window.dispatchEvent(new CustomEvent('gallery:position',{detail:{id:e.id,path,layer:path,x,y,progress:q,playing:tr.running,time:t,mode:label,track:e.title||null,samples:null}}));
  }
  showRest(frame){
    // Isolated gong strikes can be separated by long rests. Let the listener
    // skip the gap on request, without ever moving the other stems out of sync.
    const tr=this.transport;
    const button=this.restLink;
    button.hidden=true;
    if(this.mode!=='solo'||tr.waiting||tr.time>=tr.length)return;
    const track=[...tr.selected][0],energy=tr.envelopes[track];
    const strikes=this.e.meter.strikes?.[track];
    if(strikes){
      const nextBeat=strikes.find(beat=>beat*60/this.e.meter.bpm>tr.time);
      const nextTime=nextBeat*60/this.e.meter.bpm;
      if(nextBeat!==undefined && nextTime-tr.time<1.5)return;
      button.hidden=false;
      button.dataset.time=nextBeat===undefined?this.e.tracks[track].start:Math.max(0,nextTime-.08);
      button.textContent=nextBeat===undefined?'已到最后一声，重听独奏 ↺':'跳至下一次落锣 · '+prettyTime(nextTime)+' →';
      return;
    }
    let next=frame;
    while(next<energy.length && energy[next]<36)next++;
    if(next-frame<30)return;
    button.hidden=false;
    const ended=next===energy.length;
    button.dataset.time=ended?this.e.tracks[track].start:Math.max(0,next/20-.08);
    button.textContent=ended?'该声部已收尾，重听独奏 ↺':'休止中，跳到下一声 →';
  }
  markBeat(t){
    const meter=this.e.meter;
    const beat=Math.floor(t*meter.bpm/60+.00002)-meter.offset;
    if(this.lastBeat===beat)return;
    this.lastBeat=beat;
    const cycle=Math.floor(beat/this.beats.length);
    const within=cycle>=0&&cycle<meter.count;
    this.beatText.textContent=within?`${meter.unit} ${cycle+1} / ${meter.count}`:
      beat<0?'引子':this.e.id==='C2'&&t<60?'收束':'余韵';
    this.beats.forEach((b,i)=>b.classList.toggle('hit',within&&i===beat%this.beats.length));
    this.lastCells?.forEach(el=>el.classList.remove('hit'));
    this.lastCells=within&&this.notation.open?this.notation.querySelectorAll(`[data-beat="${beat}"]`):null;
    this.lastCells?.forEach(el=>el.classList.add('hit'));
    const cell=this.lastCells?.[0];
    if(cell && this.transport.running){
      const scroll=cell.closest('.score-scroll'), box=scroll.getBoundingClientRect();
      const x=cell.getBoundingClientRect(), head=cell.parentElement.firstElementChild.getBoundingClientRect();
      if(x.right>box.right || x.left<head.right){
        scroll.scrollLeft+=x.left-head.right-8;
      }
    }
  }
  mark(on){
    this.highlight=on;
    this.surface.classList.toggle('plain',!on);
    for(const b of $$('[data-action="lines"],[data-action="plain"]'))b.setAttribute('aria-pressed',(b.dataset.action==='lines')===on);
    $('.pin').style.visibility=on?'visible':'hidden';
  }
  all(){
    this.mode='all';
    this.transport.select([0]);
  }
  jumpToPath(index){
    const e=this.e, tr=this.transport;
    this.mark(true);
    const t=e.motion.find(a=>a[1]===index)?.[0]||0;
    this.all();
    tr.seek(t);tr.play();
  }
  playSolo(k){
    const tr=this.transport,now=tr.time,first=this.e.tracks[k].start;
    const energy=tr.envelopes[k],frame=Math.floor(now*20);
    // On entry only, skip a rest of at least 750 ms and keep the note's attack.
    let start=now;
    if(now<first||now>=tr.length-.01)start=first;
    else if((energy[frame]||0)<36){
      let next=frame;
      while(next<energy.length&&energy[next]<36)next++;
      if(next>=energy.length)start=first;
      else if(next-frame>=15)start=Math.max(first,next/20-.08);
    }
    this.mode='solo';
    tr.select([k]);
    if(start!==now)tr.seek(start);
    tr.play();
  }
  chooseInstrument(k){
    const tr=this.transport,t=tr.time;
    if(this.mode!=='mix'){
      if(this.mode==='solo'&&tr.selected.has(k)&&tr.active)tr.pause();
      else this.playSolo(k);
      return;
    }
    const keys=[...tr.selected].filter(i=>i!==0);
    if(keys.includes(k))keys.splice(keys.indexOf(k),1);else keys.push(k);
    if(!keys.length){this.all();return}
    tr.select(keys);
    const first=Math.min(...keys.map(i=>this.e.tracks[i].start));
    if(t<first || t>=tr.length-.01)tr.seek(first);
    tr.play();
  }
  enlarge(){
    popup('zoom',this.e.name,`<div id="zoom-area"></div><div class="zoom-foot"><button class="play" data-action="play"></button>
      <span id="zoom-label"></span><button data-action="toggle-lines">${icon('Eye',17)} 切换标注</button></div>`);
    $('#zoom-area').append(this.surface);
    this.zoomed=true;
    modalCleanup=()=>{this.zoomed=false;$('.viewport')?.append(this.surface)};
    this.update();
  }
  action(b){
    const e=this.e,tr=this.transport,k=+b.dataset.num;
    switch(b.dataset.action){
      case 'lines':this.mark(true);break;
      case 'plain':this.mark(false);break;
      case 'toggle-lines':this.mark(!this.highlight);break;
      case 'original':picture(e.name+' · 原始照片',e.original);break;
      case 'zoom':this.enlarge();break;
      case 'play':tr.toggle();break;
      case 'restart':tr.seek(0);tr.play();break;
      case 'loop':tr.loop=!tr.loop;b.setAttribute('aria-pressed',tr.loop);break;
      case 'mute':if(volume){this.volume=volume;level(0)}else level(this.volume||.86);this.paintVolume();break;
      case 'all':this.all();tr.play();break;
      case 'link-solo':{
        if(this.mode==='solo'){this.all();tr.play()}
        else if(this.trace!=null)this.playSolo(e.paths[this.trace].track);
        break;
      }
      case 'solo':if(this.mode!=='solo') {
        const first=[...tr.selected].find(i=>i)||1;
        this.playSolo(first);
      }break;
      case 'mix':this.mode='mix';this.update();break;
      case 'instrument':this.chooseInstrument(k);break;
      case 'voice':{
        if(this.mode==='solo'&&tr.selected.has(k)){this.all();tr.play();break}
        this.playSolo(k);break;
      }
      case 'next-note':tr.seek(+b.dataset.time);tr.play();break;
      case 'line':this.jumpToPath(k);break;
      case 'section':
        if(b.classList.contains('present')){tr.toggle();break}
        this.all();this.mark(true);tr.seek(+b.dataset.time);tr.play();break;
      case 'gesture':this.transport.pause();playEaves(this);break;
    }
  }
  escape(){}
  close(){
    cancelAnimationFrame(this.frame);
    this.transport.dispose();
    window.dispatchEvent(new CustomEvent('gallery:leave',{detail:{id:this.e.id}}));
  }
}

// The original six-eave gestures are stored as relative positions rather
// than pixel coordinates. A prior gallery-visual-v1 JSON can also be replayed here.
function playEaves(work){
  const e=work.e, unscaled=e.paths.slice(0,6);
  popup('instrument','沿檐抚奏',`
    <div class="plucked">
      <div class="fingerboard">${scene({...e,paths:unscaled})}</div>
      <div class="guidance">
        <div class="kicker"><i></i> A1　应县木塔</div>
        <h3>在六道檐上走一笔</h3>
        <p>从檐角划向另一端，经过金点会拨响一个音。试着往回划，或换到高一层。这里的拨弦音由浏览器实时合成。</p>
        <label><input id="answer" type="checkbox" checked> 邻檐应答</label>
        <div class="eave-actions">
          <button id="demo-gesture">${icon('CirclePlay',16)}听示范</button>
          <button id="again">${icon('History',16)}回放</button>
          <button id="undo-gesture">${icon('Undo2',16)}撤销</button>
          <button id="export-gesture">${icon('Download',16)}保存轨迹</button>
          <button id="import-gesture">${icon('FileJson',16)}读入轨迹</button>
          <input type="file" accept=".json" id="read-gesture" hidden>
        </div>
        <p class="gesture-status" role="status"></p>
      </div>
    </div>`);
  const svg=$('.fingerboard svg'),head=svg.querySelector('.tracer');
  const all=Array.from(svg.querySelectorAll('.line-group'));
  const echo=head.cloneNode(true);head.after(echo);
  echo.lastElementChild.setAttribute('fill','#65edda');
  echo.firstElementChild.setAttribute('fill','#68ead8');
  const answer=$('#answer'),state=$('.gesture-status');
  const storage='tingjian-eaves-v2';
  let strokes=work.strokes,stroke,pressed,begin,tick,auto=false,last=-1,released=false,notes=[];
  const pending=new Set();
  const valid=a=>Array.isArray(a)&&a.length<501&&a.every(s=>Array.isArray(s)&&s.length>0&&s.length<50001&&s.every((p,j)=>p&&Number.isInteger(p.path)&&p.path>=0&&p.path<6&&Number.isFinite(p.t)&&p.t>=0&&p.t<=1&&Number.isFinite(p.ms)&&p.ms>=0&&p.ms<1800000&&(!j||p.ms>=s[j-1].ms)));
  try{const s=JSON.parse(localStorage.getItem(storage));if(!strokes.length&&valid(s))strokes.push(...s)}catch{}
  function sync(text){
    state.textContent=text||`已记录 ${strokes.length} 笔`;
    for(const b of [$('#again'),$('#undo-gesture'),$('#export-gesture')])b.disabled=!strokes.length;
    try{localStorage.setItem(storage,JSON.stringify(strokes))}catch{}
  }
  function silence(){
    cancelAnimationFrame(tick);
    auto=false; last=-1;
    for(const id of pending)clearTimeout(id);
    pending.clear();
    for(const g of notes)if(ctx)g.gain.setTargetAtTime(.00001,ctx.currentTime,.014);
    notes=[];
    echo.setAttribute('visibility','hidden');
    $('#demo-gesture').innerHTML=icon('CirclePlay',16)+'听示范';
  }
  function strike(n,amp){
    const tone=eaveTone(n,amp);
    if(tone)notes.push(tone);
    if(notes.length>48)notes.shift();
  }
  function move(p,t){
    const [x,y]=work.segments[p].at(t);
    all.forEach((g,i)=>g.classList.toggle('current',i===p));
    head.setAttribute('transform',`translate(${x} ${y})`);
    all[p].querySelector('.lit-line').style.strokeDashoffset=1-t;
    const list=unscaled[p].points;
    let idx=0;
    for(let i=1;i<list.length;i++)if(Math.abs(x-list[i][0])<Math.abs(x-list[idx][0]))idx=i;
    const q=p===5?4:p+1, [a,b]=work.segments[q].at(t);
    echo.setAttribute('transform',`translate(${a} ${b})`);
    echo.setAttribute('visibility',answer.checked?'visible':'hidden');
    if(idx===last)return;
    const step=last<=idx?1:-1;
    for(let i=last<0?idx:last+step; ;i+=step){
      const degree=Math.min(i,list.length-1-i)+p+1;
      const tone=50+Math.floor(degree/5)*12+[0,2,4,7,9][degree%5];
      strike(tone,1);
      if(answer.checked){
        const id=setTimeout(()=>{pending.delete(id);strike(tone+7,.38)},280);
        pending.add(id);
      }
      if(i===idx)break;
    }
    last=idx;
  }
  const local=ev=>new DOMPoint(ev.clientX,ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
  function drag(ev){
    if(ev.pointerId!==pressed)return;
    const pt=local(ev),p=stroke[0].path;
    const t=work.segments[p].near(pt.x,pt.y).t;
    stroke.push({path:p,t,ms:Math.round(performance.now()-begin)});
    move(p,t);
  }
  svg.onpointerdown=ev=>{
    if(pressed!==undefined||ev.button!==0)return;
    const {x,y}=local(ev);
    const best=work.segments.slice(0,6).map((seg,i)=>({...seg.near(x,y),i})).sort((a,b)=>a.distance-b.distance)[0];
    if(best.distance>134)return;
    silence();unlock();
    pressed=ev.pointerId; begin=performance.now();
    svg.setPointerCapture(pressed);stroke=[{path:best.i,t:best.t,ms:0}];
    move(best.i,best.t); state.textContent=unscaled[best.i].label;
  };
  svg.onpointermove=drag;
  svg.onlostpointercapture=ev=>{
    if(pressed!==ev.pointerId)return;
    pressed=undefined;
    if(stroke.length)strokes.push(stroke);sync();
  };
  function run(seq){
    silence();unlock();auto=true;
    state.textContent='正在演奏，轻触檐线可接着弹。';
    $('#demo-gesture').innerHTML=icon('Pause',16)+'停止';
    let p=0,i=0,start=performance.now();
    function next(now){
      if(released)return;
      const s=seq[p];
      while(i<s.length && now-start>=s[i].ms){move(s[i].path,s[i].t);i++}
      if(i===s.length){
        p++;last=-1;i=0;
        start=now+345;
        if(p===seq.length){auto=false;sync();$('#demo-gesture').innerHTML=icon('CirclePlay',16)+'听示范';return}
      }
      tick=requestAnimationFrame(next);
    }
    tick=requestAnimationFrame(next);
  }
  $('#demo-gesture').onclick=()=>{
    if(auto){silence();sync();return}
    run([0,1,3,5,2].map((path,i)=>Array.from({length:65},(_,k)=>({ms:k*25,path,t:i%2?1-k/64:k/64}))));
  };
  $('#again').onclick=()=>{if(strokes.length)run(strokes)};
  $('#undo-gesture').onclick=()=>{silence();strokes.pop();sync()};
  $('#export-gesture').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'gallery-visual-v1',strokes})],{type:'application/json'}));
    a.download='应县木塔-沿檐轨迹.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  };
  $('#import-gesture').onclick=()=>$('#read-gesture').click();
  $('#read-gesture').onchange=async ev=>{
    const f=ev.target.files[0];ev.target.value='';
    if(!f)return;
    try{
      if(f.size>8e6)throw new Error();
      const data=JSON.parse(await f.text());
      if(data.format!=='gallery-visual-v1'||!valid(data.strokes)||!data.strokes.length)throw new Error();
      if(released)return;
      silence();strokes.push(...data.strokes);sync();run(data.strokes);
    }catch{state.textContent='无法识别，请选择保存过的木塔轨迹 JSON。'}
  };
  answer.onchange=()=>echo.setAttribute('visibility',answer.checked?'visible':'hidden');
  const [a,b]=unscaled[0].points[0];head.setAttribute('transform',`translate(${a} ${b})`);
  modalCleanup=()=>{released=true;silence()};
  silence();sync();
}
