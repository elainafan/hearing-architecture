const units = {
 A:{name:'檐下有声',eng:'Under the Eaves',theme:'中国木构与传统器乐',cover:'001',intro:'从木塔的层檐，到祈年殿的圆弧，再到太和殿的中轴。听拨弦沿屋檐回转，听鼓声一步步登上石阶。'},
 B:{name:'立面成章',eng:'Façades in Rhythm',theme:'欧洲建筑与古典音乐',cover:'004',intro:'双塔彼此应答，镜廊反复映照，舞曲在金色的柱列间展开。走进立面深处，听一段旋律如何重现。'},
 C:{name:'多元回响',eng:'Echoes Across Cultures',theme:'圆台、窗格与穹顶',cover:'005',intro:'圆台层层收拢，窗格疏密相间，穹顶沿着中轴渐次升起。听锣声绕塔回荡，听琴声在拱廊间回旋。'}
};
const artImage = (id)=>'art/gallery-'+id+'.png';
const ids=Object.keys(units);
const getWork=id=>works.find(x=>x.id===id);
const group=code=>works.filter(w=>w.id.startsWith(code));
const icon=(name,size=18,fill=false)=>`<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${symbols[name]}</svg>`;
const prettyTime=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
const totalTime=w=>prettyTime(Math.round(w.duration));
const heading=(title,eng)=>`<div class="heading"><h2>${title}</h2><span class="caps">${eng}</span></div>`;
const logo=()=>`<a href="#hall" class="logo" aria-label="听见建筑 · 首页"><img src="art/rose.svg" alt="">听见建筑</a>`;
const worksLabel='作品一览';
const nav=[['hall','展览首页'],['map','展厅导览'],['works',worksLabel]];
function masthead(){
  return `<div class="wrap mast-inner">
    ${logo()}
    <nav id="nav" aria-label="网站导航">${nav.map(([k,v])=>`<a href="#${k}" data-page="${k}">${v}</a>`).join('')}</nav>
    <div class="tools">
      <button class="listen" data-action="playlist" aria-label="打开音乐列表">${icon('Headphones',19)}<span>音乐随听</span></button>
      <span class="vert"></span>
      <button class="square fullscreen" data-action="screen" aria-label="进入全屏" title="全屏">${icon('Maximize',18)}</button>
      <button id="navToggle" class="square" data-action="nav" aria-expanded="false" aria-controls="nav" aria-label="导航菜单">${icon('Menu',24)}</button>
    </div></div>`;
}
function footer(){
  return `<div class="wrap foot-inner">${logo()}<span>建筑结构的音乐转译</span><button class="back-up" data-action="top" aria-label="回到顶部">${icon('ArrowUp',18)}</button></div>`;
}
function home(){
  return `<section class="hero">
    <canvas class="mountains" aria-hidden="true"></canvas>${scoreLines()}
    <div class="hero-inner wrap">
      <div class="hero-type">
        <div class="kicker"><i></i>ARCHITECTURE <b>/</b> SOUND</div>
        <h1 class="wordmark" aria-label="听见建筑"><span class="sr-only">听见建筑</span>${[0,1,2,3].map(i=>`<i class="char char-${i}" aria-hidden="true"></i>`).join('')}</h1>
        <p class="subtitle">建筑结构的音乐转译</p>
        <div class="details"><span>${icon('CalendarDays',16)} 2026.12.16 – 12.22</span><span>${icon('MapPin',16)} 北京 · 燕园展馆</span></div>
        <div class="hero-links">
          <a class="ink-btn" href="#A1" data-start="A1" title="从应县木塔的《晋北回声》开始">${icon('Play',15,true)}开始聆听</a>
          <a class="map-btn" href="#map">${icon('Map',18)}探索展厅</a>
        </div>
      </div>
      <button class="hero-art" data-action="poster" aria-label="查看完整展览海报" title="查看完整海报">
        <svg class="orbit" viewBox="0 0 768 768" aria-hidden="true">
          <g transform="translate(388 424)" stroke="currentColor" fill="none">
          <circle r="309" stroke-dasharray="1 6"/><circle r="325" stroke-width=".7"/>
          <g class="turn"><circle r="316" stroke-dasharray="24 384" stroke-width="1"/>
           <path fill="currentColor" d="M0 -335L5 -325 0 -315 -5 -325ZM0 335L5 325 0 315 -5 325Z"/>
           <circle cx="-325" r="4.5" fill="currentColor"/><circle cx="325" r="4.5" fill="currentColor"/></g></g>
        </svg>
        <img src="art/emblem.svg" alt="木塔、玫瑰窗与佛塔叠成一枚环绕五线谱的圆章">
      </button>
      <div class="verse" aria-hidden="true">你可曾听到，建筑的乐声？</div>
    </div>
    <button data-action="poster" class="see-poster">${icon('Image',15)}展览海报</button>
  </section>
  <section class="wrap atlas" id="map">
    <div class="section-title">${heading('展厅导览','EXHIBITION MAP')}
      <div class="meta"><span>${icon('Clock3',15)} 建议参观 20–25 分钟</span>
        <button class="text-link" data-action="plan">${icon('Expand',15)} 查看动线图</button>
      </div>
    </div>
    ${floorMap()}
  </section>
  <section class="wrap halls">
    <div class="section-title">${heading('展览单元','EXHIBITION SECTIONS')}</div>
    <div class="hall-grid">${ids.map(u=>`<a class="room" href="#${u}"><div class="cover"><img loading="lazy" src="${artImage(units[u].cover)}" alt="${units[u].name}展区效果图"></div><div><small>${u}</small><h3>${units[u].name}</h3></div><p>${units[u].theme}</p></a>`).join('')}</div>
  </section>`;
}
function floorMap(){
  const points=[[214,228],[310,89],[427,89],[670,93],[799,93],[927,93],[1044,94],[1159,94],[1164,239]];
  return `<div class="floor">
    <div class="floor-links">${ids.map(u=>`<a data-zone="${u}" class="zone zone-${u}" href="#${u}"><b>${u}</b> ${units[u].name}</a>`).join('')}</div>
    <div class="drawing">
      <svg viewBox="0 0 1240 363" width="1240" height="363" aria-hidden="true">
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="currentColor" stroke-width=".8" opacity=".35"/></pattern>
          <marker id="arr" orient="auto" markerWidth="5" markerHeight="6" refX="2" refY="3"><path d="M0 0L4 3L0 6Z" fill="#986637"/></marker>
        </defs>
        <path d="M28 296V26H268L121 166V296Z" fill="#e4dfcb" opacity=".36"/>
        <path class="area A" d="M121 164L267 26H454Q501 24 522 76L555 157H454V208H369V300H145Q121 300 121 276Z"/>
        <path class="area B" d="M568 162H602V47Q602 26 624 26H983V194H739V300H617Q600 300 600 279V213H569Z"/>
        <path class="area C" d="M983 26H1187Q1214 26 1214 55V279Q1214 300 1194 300H1114V194H983Z"/>
        <g fill="url(#hatch)" opacity=".85"><path d="M369 208H454V300H369Z M472 208H570V300H472Z M761 221H1100V299H761Z"/></g>
        <g stroke="currentColor" fill="none" stroke-linejoin="round">
          <g stroke-width="3">
            <path d="M28 296V26H175M195 26H456Q500 26 514 58 M516 62C543 3 619 22 592 93Q582 120 538 119M613 26H842V38H871V26H1014M1038 26H1188Q1214 26 1214 52V277Q1214 300 1192 300H1114V194H747V300H617Q600 300 600 285"/>
            <path d="M88 300H122V167L179 113M216 79L271 26 M122 268Q122 300 152 300H352 M319 181Q359 219 413 181L388 205H346Z M369 205V300H444V204M472 212V300H570V204M760 301V221H1100V300Z"/>
          </g>
          <path stroke-width="1" d="M26 34H171 M198 34H450 M622 34H834V45H878V34H1014 M1038 34H1184Q1206 34 1206 55V280Q1206 292 1187 292H1122V186H743 M120 308H445M470 308H570M606 308H748 M760 308H1099 M787 221V300 M807 221V300 M865 221V300 M932 221V300 M989 221V300 M1068 221V300 M760 244H807M990 244H1067"/>
          <path d="M27 298V262L67 298M161 116L141 90L188 89M250 30Q249 66 210 63M745 300V266L706 300M602 28Q602 56 626 56"/>
          <g opacity=".55"><path d="M10 8H1228 M10 2V14 M249 2V14 M494 2V14 M739 2V14 M985 2V14 M1228 2V14 M10 353H1228 M10 347V359 M1228 347V359"/></g>
        </g>
        <g fill="none" stroke="#996530" stroke-width="1.65" stroke-dasharray="5 6" marker-mid="url(#arr)" class="trail">
          <path d="M61 330V213L105 166L161 133L214 163L279 144L314 166H385H497L528 157H610L671 166H795H944L1053 162H1151L1109 201H985H808L679 202L674 276L674 330"/>
        </g>
        <g font-size="15" fill="currentColor" text-anchor="middle" letter-spacing="2">
          <text x="100" y="336">入口</text><text x="711" y="336">出口</text><text x="93" y="76">序厅</text><text x="554" y="76">过厅</text><text x="517" y="262">休息区</text>
        </g>
      </svg>
      ${works.map((e,i)=>`<a href="#${e.id}" class="map-work zone-${e.id[0]}" style="left:${points[i][0]/12.4}%;top:${points[i][1]/3.63}%">
        <img src="art/${e.id}.svg" alt=""><span><b>${e.id}</b> ${({B2:'凡尔赛镜厅',B3:'金色大厅',C3:'蓝色清真寺'})[e.id]||e.name}</span>
      </a>`).join('')}
    </div>
    <div class="mobile-floor">${ids.map(u=>`<section><a class="zone" href="#${u}"><b>${u}</b>${units[u].name}</a><div>${group(u).map(w=>`<a href="#${w.id}"><img src="art/${w.id}.svg" alt="">${w.name}</a>`).join('')}</div></section>`).join('')}</div>
  </div>`;
}
function cards(list) {
 return `<div class="catalog">${list.map(e=>`<a class="tile" href="#${e.id}">
    <div class="cover"><img src="${e.image}" alt="${e.name}" class="photo-${e.id}"><span class="duration">${icon(e.tracks?'AudioLines':'ScanLine',15)}${e.tracks?totalTime(e):'结构导览'}</span></div>
    <div class="tile-head"><b>${e.id}</b><h3>${e.name}</h3></div>
    <p class="tile-meta"><span>${e.place}</span>${e.tracks?`<span class="tile-song">《${e.title}》</span>`:''}</p></a>`).join('')}</div>`;
}
function collection(code){
 const u=units[code];
 return `<div class="wrap subpage">
   <a href="#map" class="crumb">${icon('ArrowLeft',16)}展厅导览</a>
   ${u?`<div class="unit-title">
     <div class="unit-text">
       <div class="unit-label"><b>${code}</b><i aria-hidden="true"></i><span lang="en">${u.eng}</span></div>
       <h1>${u.name}</h1><p>${u.intro}</p>
     </div>
     <img src="${artImage(u.cover)}" alt="${u.name}展厅效果图">
    </div>`:`<div class="section-title library">${heading(worksLabel,'WORKS')}</div>`}
   <div class="filter" role="navigation" aria-label="选择展厅">${['works',...ids].map(id=>`<a href="#${id}" ${code===id?'aria-current="page"':''}>${units[id]?units[id].name:'全部'}</a>`).join('')}</div>
   ${cards(u?group(code):works)}
 </div>`;
}
