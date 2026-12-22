// A classic script can carry the original MP3 bytes even when the exhibition
// is opened as a local file. Only the active work keeps decoded audio buffers.
const soundRequests = new Map();
window.exhibitionSound = (id, files) => soundRequests.get(id)?.(files);
function readScore(id) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `tracks/${id}.js`;
    soundRequests.set(id, resolve);
    script.onerror = () => reject(new Error('音频包未能打开，请检查 tracks 文件夹。'));
    script.onload = () => reject(new Error('没有找到对应的音轨。'));
    const cleanup = () => { script.remove(); soundRequests.delete(id); };
    script.addEventListener('load', cleanup);
    script.addEventListener('error', cleanup);
    document.head.append(script);
  });
}
let ctx, master, volume = .86;
function unlock(){
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  if(ctx.state !== 'running')return ctx.resume();
}
function level(v) {
  volume = Math.max(0,Math.min(1,v));
  if(master) master.gain.setTargetAtTime(volume,ctx.currentTime,.012);
}
function decodeFile(encoded){
  const raw=atob(encoded), data=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++) data[i]=raw.charCodeAt(i);
  return ctx.decodeAudioData(data.buffer);
}
class Transport {
  constructor(item, onUpdate) {
    this.item=item;
    this.onUpdate=onUpdate;
    this.length=item.duration;
    this.position=0;
    this.running=false;
    this.waiting=false;
    this.selected=new Set([0]);
    this.voices=[];
    this.serial=0;
    this.loop=false;
    this.silent=!item.tracks;
    this.envelopes=(item.tracks||[]).map(t=>Uint8Array.from(atob(t.energy),v=>v.charCodeAt(0)));
  }
  get time(){return Math.min(this.length, this.position + (this.running?Math.max(0,this.clock()-this.origin):0))}
  clock(){return this.silent?performance.now()/1000:ctx.currentTime}
  get active(){return this.waiting || this.running}
  async play(){
    if(this.closed || this.active) return;
    if(this.position>=this.length-.005)this.position=0;
    let seq=++this.serial;
    this.waiting=true;
    this.onUpdate();
    try {
      if(!this.silent){
        const live=unlock();
        // Decode once per visit. Starting every voice at the same frame makes
        // later changes to the solo/mix state independent of decode latency.
        this.ready ||= readScore(this.item.id).then(files=>Promise.all(files.map(decodeFile)));
        const [bank]=await Promise.all([this.ready,live]);
        if(this.closed || this.serial!==seq)return;
        this.bank=bank;
      }
      this.waiting=false;
      this.startSources();
      this.onUpdate();
    } catch(err) {
      if(this.closed || this.serial!==seq)return;
      this.ready=null;
      this.pause();
      toast(err.message.includes('音')?err.message:'请允许浏览器播放声音，再点播放。');
    }
  }
  startSources(){
    this.origin=this.clock()+(this.silent?0:.025);
    this.running=true;
    if(this.silent)return;
    this.voices=this.bank.map((buffer,index)=>{
      const src=ctx.createBufferSource(), gain=ctx.createGain();
      src.buffer=buffer;
      src.connect(gain).connect(master);
      gain.gain.setValueAtTime(0,this.origin);
      gain.gain.linearRampToValueAtTime(this.gainAt(index),this.origin+.016);
      src.start(this.origin,Math.min(this.position,buffer.duration));
      return {src,gain};
    });
  }
  gainAt(i){return this.selected.has(i)?(this.selected.size===1&&i!==0?1.1:1):0}
  select(keys){
    this.selected=new Set(keys.length?keys:[0]);
    this.voices.forEach(({gain},i)=>{
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(this.gainAt(i),ctx.currentTime,.014);
    });
    this.onUpdate();
  }
  stopSources(){
    for(const {gain,src} of this.voices) {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0,ctx.currentTime,.008);
      src.stop(ctx.currentTime+.04);
      src.onended=()=>{src.disconnect();gain.disconnect()};
    }
    this.voices=[];
    this.running=false;
  }
  pause(){
    this.position=this.time;
    this.serial++;
    this.waiting=false;
    this.stopSources();
    if(!this.closed)this.onUpdate();
  }
  toggle(){if(this.active)this.pause();else this.play()}
  seek(t) {
    this.position=Math.min(this.length,Math.max(0,t));
    if(this.running) {
      this.stopSources();
      if(this.position<this.length)this.startSources();
    }
    this.onUpdate();
  }
  tick(){
    if(this.running && this.time>=this.length){
      this.pause();
      if(this.loop){this.seek(0);this.play()}
    }
  }
  dispose(){
    this.closed=true;
    this.pause();
    this.ready=null;
    this.bank=null;
  }
}

// A separate performance instrument for the six eaves, with a short plucked
// attack and a soft resonant tail. Never layered over the arranged recording.
function eaveTone(note, strength=1){
  if(!ctx)return;
  const at=ctx.currentTime, freq=440*2**((note-69)/12);
  const gain=ctx.createGain();
  gain.connect(master);
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(.115*strength,at+.007);
  gain.gain.exponentialRampToValueAtTime(.0001,at+1.3);
  for(const [ratio,amp] of [[1,1],[2.001,.32],[3,.14],[4.01,.05]]){
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.frequency.value=freq*ratio;
    g.gain.value=amp;
    o.connect(g).connect(gain);
    o.start(at);o.stop(at+1.32);
  }
  return gain;
}
