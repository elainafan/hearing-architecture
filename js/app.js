const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const root=$('#content'),modal=$('#modal');
let current='', player=null,release=()=>{}, noticeTimer, modalCleanup=()=>{};
function toast(message){
  const el=$('#notice');
  el.textContent=message;el.classList.add('show');
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>el.classList.remove('show'),3500);
}
function hideModal(){
  if(modal.open)modal.close();
  modalCleanup();modalCleanup=()=>{};
  modal.replaceChildren();
}
function popup(name,title,html){
  hideModal();
  modal.className=name;modal.setAttribute('aria-label',title);
  modal.innerHTML=`<div class="pop-head"><h2>${title}</h2><button class="square" data-action="close" aria-label="关闭">${icon('X',22)}</button></div>${html}`;
  modal.showModal();
  modal.scrollTop=0;
}
function picture(title,url,caption=''){
  popup('viewer',title,`<div class="viewer-body"><img src="${url}" alt="${title}"></div>${caption?`<p>${caption}</p>`:''}`);
}
function playlist(){
  popup('playlist','音乐随听',`<div class="tracklist">${works.filter(e=>e.tracks).map(e=>`<a data-start="${e.id}" href="#${e.id}"><img src="${e.image}" alt=""><div><strong>${e.title}</strong><br><small>${e.name}</small></div><time>${totalTime(e)}</time>${icon(player?.e===e&&player.transport.active?'AudioLines':'Play',17)}</a>`).join('')}</div>`);
}
function closeMenu(){
  $('#nav').classList.remove('open');
  $('#navToggle').setAttribute('aria-expanded','false');
}
// Measure inside the list so its entrance animation doesn't shift the saved position.
function tileOffset(tile){
  return tile.getBoundingClientRect().top-root.firstElementChild.getBoundingClientRect().top;
}
function listPosition(target){
  const tile=getWork(target) && root.querySelector(`.tile[href="#${target}"]`);
  return {code:current,y:scrollY,item:tile?target:null,offset:tile?tileOffset(tile):0};
}
function restoreList(position){
  const tile=position.item && root.querySelector(`.tile[href="#${position.item}"]`);
  const restore=()=>{
    const delta=tile?tileOffset(tile)-position.offset:0;
    window.scrollTo({top:position.y+delta,behavior:'instant'});
  };
  restore();
  if(tile)tile.focus({preventScroll:true});
  const cover=root.querySelector('.unit-title img');
  if(cover&&!cover.complete){
    const placed=scrollY;
    cover.addEventListener('load',()=>{
      if(cover.isConnected && scrollY===placed)restore();
    },{once:true});
  }
}
function render(code,autoplay=false) {
  hideModal();closeMenu();
  const e=getWork(code);
  if(!e && !['hall','map','works',...ids].includes(code)){
    code='hall';
    if(location.hash!=='#content')history.replaceState(null,'','#hall');
  }
  const landing=['hall','map'].includes(code);
  if(!landing || !['hall','map'].includes(current) || !root.firstElementChild) {
    release(); player=null;
    release=()=>{};
    $('#mast .listen').classList.remove('is-on');
    document.body.classList.toggle('workpage',!!e);
    if(e) {
      player=new Exhibit(e);
      release=()=>player.close();
      if(autoplay) player.transport.play();
    } else {
      root.innerHTML=landing?home():collection(code);
      if(landing)release=observeInk($('.mountains'));
    }
  }
  current=code;
  for(const a of $$('#nav a')){
    if(a.dataset.page===(landing?code:'works'))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title=(e?e.name:units[code]?.name||nav.find(a=>a[0]===code)?.[1]||'展览首页')+' · 听见建筑';
  root.focus({preventScroll:true});
  const list=history.state?.list;
  if(list?.code===code)return restoreList(list);
  const anchor=code==='map'?$('#map'):null;
  const top=anchor?anchor.getBoundingClientRect().top+scrollY-$('#mast').offsetHeight-30:0;
  window.scrollTo({top:Math.max(0,top),behavior:'instant'});
}
function visit(code,autoplay=false){
  if(location.hash!=='#'+code){
    let list=history.state?.list;
    if(current==='works'||ids.includes(current)){
      list=listPosition(code);
      history.replaceState({...history.state,list},'');
    }
    // Keep the source list through previous/next work navigation and the return link.
    const keep=list && (getWork(code) || (player && list.code===code));
    history.pushState(keep?{list}:null,'','#'+code);
  }
  if(code===current && player && autoplay){hideModal();if(!player.transport.active)player.transport.play();return}
  render(code,autoplay);
}
$('#mast').innerHTML=masthead();
$('#foot').innerHTML=footer();
if(!document.fullscreenEnabled)$('.fullscreen').hidden=true;
document.addEventListener('fullscreenchange',()=>{
  const active=!!document.fullscreenElement;
  $('.fullscreen').innerHTML=icon(active?'Minimize':'Maximize');
  $('.fullscreen').setAttribute('aria-label',active?'退出全屏':'进入全屏');
});
document.addEventListener('click',ev=>{
  if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button>0)return;
  const a=ev.target.closest('a[href^="#"]');
  if(a){
    const hash=a.getAttribute('href').slice(1);
    if(hash==='content')return;
    ev.preventDefault();visit(hash,!!a.dataset.start);return;
  }
  const b=ev.target.closest('[data-action]');
  if(!b){
    if(!ev.target.closest('nav'))closeMenu();
    if(ev.target===modal){
      const r=modal.getBoundingClientRect();
      if(ev.clientX<r.left||ev.clientY<r.top||ev.clientX>r.right||ev.clientY>r.bottom)hideModal();
    }
    return;
  }
  switch(b.dataset.action){
    case 'nav':$('#navToggle').setAttribute('aria-expanded',$('#nav').classList.toggle('open'));break;
    case 'poster':picture('听见建筑 · 展览海报','art/poster.png','主视觉设计　陈彦淇');break;
    case 'plan':picture('展区布局与参观动线','art/floor.png');break;
    case 'close':hideModal();break;
    case 'top':window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});break;
    case 'screen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('请使用浏览器的全屏功能'));break;
    case 'playlist':closeMenu();playlist();break;
    default:player?.action(b);
  }
});
modal.addEventListener('cancel',e=>{e.preventDefault();hideModal()});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&!modal.open){closeMenu();player?.escape();}
  if(ev.altKey||ev.ctrlKey||ev.metaKey||modal.open||!player||ev.target.closest('input,button,summary,a,textarea,select'))return;
  if(ev.code==='Space'){
    ev.preventDefault();player.transport.toggle();
  }
  if(['ArrowLeft','ArrowRight'].includes(ev.key)){
    ev.preventDefault();player.transport.seek(player.transport.time+(ev.key==='ArrowLeft'?-5:5));
  }
});
history.scrollRestoration='manual';
function routeFromHash(){const target=location.hash.slice(1)||'hall';if(target!==current&&target!=='content')render(target)}
window.addEventListener('popstate',routeFromHash);
window.addEventListener('hashchange',routeFromHash);
render(location.hash.slice(1)||'hall');
