const el = id => document.getElementById(id);
const context = id => el(id).getContext('2d');
const sky = context('sky');
const {dt, impulse, euler, rk4, collision} = Flight;
const {bird, title, trophy, box, gold, rose, ink} = Art;
const playerX = 154;
const storageKey = 'flap-lab-v1';
const track = el('track');
track.volume = .25;
let audio, music = false, sound = true;
let state, players, gates, distance, speed, elapsed, historyPoints, sparks;
let lastTime, accumulated, endedAt, ranking = [], run = 0;

title(context('logo'),'FLAP',5,gold,61);
title(context('logo'),'LAB',5,rose,180);
bird(context('logo'),258,26,2,false,true);
bird(context('yellow'),21,19,2,false,false);
bird(context('pink'),21,19,2,true,true);
trophy(context('cup'),0,1,2);

function sessionOnly() {
  el('storage').textContent = 'Storage unavailable · scores for this page only';
}
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Number.isSafeInteger(saved.run) && Array.isArray(saved.ranking)) {
    ranking = saved.ranking.filter(row => row && ['run','e','r'].every(k =>
      Number.isSafeInteger(row[k]) && row[k]>=0)).slice(0,5);
    run = saved.run;
  }
} catch { sessionOnly(); }

function leaderboard() {
  const list = el('runs');
  list.replaceChildren();
  if (!ranking.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Finish a flight to set your first score!';
    list.append(empty);
  }
  for (const result of ranking) {
    const row = document.createElement('div');
    row.className = 'row' + (result.run === run ? ' new' : '');
    for (const value of ['#'+result.run,result.e,result.r,result.e+result.r]) {
      const cell=document.createElement('span');
      cell.textContent=value;
      row.append(cell);
    }
    list.append(row);
  }
}
function finish() {
  endedAt = performance.now();
  const [e,r] = players.map(p=>p.score);
  ranking.push({run:++run,e,r});
  ranking.sort((a,b)=>b.e+b.r-a.e-a.r || b.run-a.run);
  ranking.length=Math.min(5,ranking.length);
  try { localStorage.setItem(storageKey,JSON.stringify({run,ranking})); }
  catch { sessionOnly(); }
  leaderboard();
  mode('over');
}

function tone(frequency, duration=.09) {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  const note = audio.createOscillator(), volume = audio.createGain();
  note.type='triangle';
  note.frequency.value=frequency;
  volume.gain.setValueAtTime(.16,audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
  note.connect(volume).connect(audio.destination);
  note.start();
  note.stop(audio.currentTime+duration);
}
function syncMusic() {
  el('music').setAttribute('aria-pressed',music);
  if (!music || state==='paused' || document.hidden) track.pause();
  else if (track.paused) track.play().catch(error=>{
    if (error.name!=='AbortError') {
      music=false;
      el('music').setAttribute('aria-pressed',false);
    }
  });
}
function mode(next) {
  if(panel.getAttribute('aria-expanded')==='true') showStats(false);
  state = next;
  lastTime=performance.now();
  const paused=state==='paused';
  el('pause').disabled=state==='ready'||state==='over';
  el('pause').firstChild.textContent=paused?'▶ Resume ':'Ⅱ Pause ';
  el('prompt').hidden=state==='playing';
  if (state!=='playing') {
    const banner=context('banner');
    banner.clearRect(0,0,360,56);
    title(banner,paused?'PAUSED':state==='over'?'GAME OVER':'GET READY',6);
    el('message').textContent=paused?'Flight on hold':state==='over'?
      'Euler '+players[0].score+' · RK4 '+players[1].score+' · Total '+total():
      'One tap flaps both birds';
    el('start').textContent=paused?'▶ Resume':state==='over'?'▶ Fly again':'▶ Start flight';
  }
  syncMusic();
}
function total() {return players[0].score+players[1].score;}
function reset() {
  players=[euler,rk4].map(step=>({step,y:246,v:0,alive:true,score:0}));
  gates=[{x:640,y:234,gap:214}];
  sparks=[];
  distance=elapsed=accumulated=0;
  speed=168;
  historyPoints=[];
  let sample=players.map(()=>({y:246,v:impulse}));
  for(let i=0;i<=21;i++) {
    historyPoints.push(sample.map(p=>p.y));
    sample=sample.map((p,j)=>players[j].step(p));
  }
  mode('ready');
  plot();
  scores();
}
function flap() {
  if (state==='paused') return mode('playing');
  if (state==='over') {
    if(performance.now()-endedAt<300) return;
    reset();
  }
  if (state==='ready') {
    historyPoints=[[246,246]];
    mode('playing');
  }
  for (const p of players) if(p.alive) p.v=impulse;
  tone(480);
}
function pause() {
  if(state==='playing') mode('paused');
  else if(state==='paused') mode('playing');
}
function scores() {
  players.forEach((p,i)=>{
    const out=el(i?'rScore':'eScore');
    out.textContent=(p.alive?'':'× ')+p.score;
    out.title=(p.alive?'Gates cleared':'Out · gates cleared')+' '+p.score;
  });
}
function plot() {
  const ctx=context('plot');
  ctx.clearRect(0,0,600,160);
  for(let x=50;x<600;x+=50) box(ctx,x,0,2,160,'#ded9f2');
  for(let y=40;y<160;y+=40) box(ctx,0,y,600,2,'#ded9f2');
  const values=historyPoints.flat();
  const min=Math.min(...values), range=Math.max(60,Math.max(...values)-min);
  ['#e39000','#e53778'].forEach((color,i)=>{
    ctx.strokeStyle=ctx.fillStyle=color;
    ctx.lineWidth=6;
    ctx.beginPath();
    let x,y;
    historyPoints.forEach((pair,n)=>{
      x=12+n*576/Math.max(1,historyPoints.length-1);
      y=12+(pair[i]-min)*136/range;
      ctx.lineTo(x,y);
    });
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x,y,8,0,Math.PI*2);
    ctx.fill();
  });
  const [a,b]=historyPoints.at(-1);
  el('gap').textContent=Math.abs(a-b).toFixed(1)+' px apart';
  el('period').textContent=state==='ready'?'Sample flap':players.every(p=>p.alive)?
    'Last '+((historyPoints.length-1)*dt).toFixed(1)+' s':'At first crash';
}
function burst(y,color) {
  for (let i=0;i<12;i++) {
    sparks.push({x:playerX,y,vx:Math.cos(i*2)*4,vy:Math.sin(i*2)*4,life:15,color});
  }
}
function tick() {
  const travel=speed*dt;
  elapsed+=dt;
  distance+=travel;
  for(const gate of gates) gate.x-=travel;
  if(gates[0].x < -50-Math.max(0,cameraOffset())) gates.shift();
  // Generate enough gates to cover the viewport, even on ultra-wide screens.
  while(gates.at(-1).x < Math.max(540,sky.canvas.width-cameraOffset()+44)) {
    const last=gates.at(-1);
    const index=Math.round((last.x+distance-640)/340);
    gates.push({x:last.x+340,y:Math.max(156,Math.min(344,last.y+Math.random()*200-100)),
      gap:Math.max(158,214-4*index)});
  }
  sparks=sparks.filter(s=>--s.life>0);
  for(const s of sparks) {s.x+=s.vx;s.y+=s.vy;s.vy+=.4;}
  const together=players.every(p=>p.alive);
  players.forEach((p,i)=>{
    if(!p.alive) return;
    Object.assign(p,p.step(p));
    if(p.y<=16 || p.y>=476 || gates.some(g=>collision(playerX,p.y,g))) {
      p.alive=false;
      tone(115,.32);
      burst(p.y,i?rose:gold);
      scores();
    } else if(gates.some(g=>g.x+60<playerX && g.x+60+travel>=playerX)) {
      p.score++;
      burst(p.y,i?rose:gold);
      tone(i?990:780,.18);
      scores();
    }
  });
  if(together) {
    historyPoints.push(players.map(p=>p.y));
    if(historyPoints.length>61) historyPoints.shift();
    plot();
  }
  speed=Math.min(234,168+Math.floor(distance/340)*3);
  if(players.every(p=>!p.alive)) finish();
}
// Only move the camera on resize. World coordinates stay fixed for both solvers.
function cameraOffset() {
  return Math.round(sky.canvas.width*.19)-playerX;
}
if (window.ResizeObserver) {
  new ResizeObserver(([entry])=>{
    const {width,height}=entry.contentRect;
    if(width && height) sky.canvas.width=Math.round(540*width/height);
  }).observe(el('stage'));
}
function render(now) {
  const width=sky.canvas.width;
  const ready=state==='ready';
  const offset=cameraOffset();
  Art.landscape(sky,distance);
  if(ready && width>=650) Art.gate(sky,{...gates[0],x:width*.81});
  if(!ready) gates.forEach(g=>Art.gate(sky,{...g,x:g.x+offset}));
  Art.floor(sky,distance);
  for (const s of sparks) box(sky,s.x+offset,s.y,6,6,s.color);
  for(const i of [1,0]) {
    const p=players[i];
    if(!p.alive) continue;
    const t=ready?now/1000:elapsed;
    const y=ready?246+(i?39:-39)+Math.sin(t*4+i)*5:p.y;
    if(ready) {
      for(let j=0;j<3;j++) box(sky,offset+54+j*11,y+j*13-13,52-j*8,5,'#fff');
    } else if(players.every(b=>b.alive)) {
      historyPoints.slice(-19,-1).reverse().forEach((pair,n)=>{
        box(sky,offset+playerX-14-n*7,pair[i],6,5,i?rose:gold);
      });
    }
    bird(sky,offset+playerX,y,ready && width>440?3:2,i,ready?Math.sin(t*10+i)>0:p.v<0);
  }
  if(state==='paused'||state==='over') box(sky,0,0,width,540,'#edeaffac');
  const compact=width<530;
  title(sky,String(total()),compact?4:7,'white',compact?48:width/2,24);
  trophy(sky,width-(compact?116:135),22,compact?2:3);
  const best=ranking[0];
  title(sky,String(best?best.e+best.r:0),4,gold,width-50,26);
}
function frame(now) {
  if(state==='playing') {
    accumulated+=Math.max(0,Math.min(.1,(now-lastTime)/1000));
    while(accumulated>=dt && state==='playing') {
      accumulated-=dt;
      tick();
    }
  }
  lastTime=now;
  render(now);
  requestAnimationFrame(frame);
}
const panel=el('panel');
function showStats(open) {
  if(open && state==='playing') pause();
  el('stats').classList.toggle('open',open);
  panel.setAttribute('aria-expanded',open);
  panel.textContent=open?'Close':'Stats';
}
panel.onclick=()=>showStats(panel.getAttribute('aria-expanded')!=='true');
const fullscreen=el('fullscreen');
fullscreen.hidden=!document.fullscreenEnabled;
fullscreen.onclick=async ()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreen.title='Full screen unavailable';
  }
};
document.addEventListener('fullscreenchange',()=>{
  fullscreen.title=document.fullscreenElement?'Exit full screen':'Enter full screen';
  fullscreen.setAttribute('aria-label',fullscreen.title);
});
el('sound').onclick=()=>{
  sound=!sound;
  el('sound').setAttribute('aria-pressed',sound);
  tone(600);
};
el('music').onclick=()=>{music=!music; syncMusic();};
el('start').onclick=el('flap').onclick=flap;
el('sky').onpointerdown=e=>{if(e.isPrimary && e.button===0) flap();};
el('prompt').onclick=e=>{if(!e.target.closest('button')) flap();};
el('pause').onclick=pause;
el('restart').onclick=reset;
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey) return;
  if(panel.getAttribute('aria-expanded')==='true' && e.code==='Escape') {
    showStats(false);
    return;
  }
  const action={Space:flap,ArrowUp:flap,KeyP:pause,Escape:pause,KeyR:reset}[e.code];
  if(action) {
    e.preventDefault();
    if(!e.repeat) action();
  }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && state==='playing') pause();
  else syncMusic();
});
leaderboard();
reset();
requestAnimationFrame(frame);
