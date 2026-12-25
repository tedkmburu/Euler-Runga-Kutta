const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {euler,rk4,impulse,collision} = require('./physics');

test('one second of falling matches the analytic solution and Euler error',()=>{
  for (const n of [15,30,60]) {
    let e = {y:246,v:impulse}, r = e;
    for(let i=0;i<n;i++) {
      e=euler(e,1/n);
      r=rk4(r,1/n);
    }
    const exact=246+impulse+840/2;
    assert.ok(Math.abs(r.y-exact)<1e-9);
    assert.ok(Math.abs(e.y-exact+420/n)<1e-9);
    assert.equal(e.v,impulse+840);
    assert.equal(r.v,e.v);
  }
});

test('radius, rims and shaft corners',()=>{
  const gate={x:200,y:246,gap:200};
  assert.equal(collision(200,246,gate),false);
  assert.equal(collision(200,162,gate),true);
  assert.equal(collision(141,346,gate),true);
  assert.equal(collision(141,336,gate),false);
  assert.equal(collision(141,440,gate),false);
  assert.equal(collision(150,440,gate),true);
});

// Run the actual event handlers and fixed-step loop with a minimal DOM.
function game(storage=new Map()) {
  const noop=()=>{};
  const ctx={canvas:{width:360},fillRect:noop,clearRect:noop,beginPath:noop,
    lineTo:noop,arc:noop,stroke:noop,fill:noop,createLinearGradient:()=>({addColorStop:noop})};
  const element=()=>({getContext:()=>ctx,firstChild:{},append:noop,replaceChildren:noop,
    setAttribute:noop,getAttribute:noop,pause:noop});
  const html=fs.readFileSync(__dirname+'/game.html','utf8');
  const ids=Object.fromEntries([...html.matchAll(/id="(.*?)"/g)].map(m=>[m[1],element()]));
  const sandbox=vm.createContext({
    window:{},performance:{now:()=>0},requestAnimationFrame:noop,
    document:{getElementById:id=>ids[id],createElement:element,addEventListener:noop},
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(k,v)=>storage.set(k,v)}
  });
  const run=code=>vm.runInContext(code,sandbox);
  for(const file of ['physics','art','game']) run(fs.readFileSync(__dirname+'/'+file+'.js','utf8'));
  run('render(0)');
  return run;
}
test('pause, resume, and discard unfinished flight',()=>{
  const run=game();
  run("el('start').onclick(); frame(70); pause(); frame(1000); render(1000)");
  assert.equal(run('state'),'paused');
  assert.equal(run('elapsed'),2/30);
  run("pause(); frame(100); el('restart').onclick()");
  assert.equal(run('state'),'ready');
  assert.equal(run('ranking.length'),0);
  assert.equal(run('total()'),0);
});
test('both clear first gate, crash, and retain exactly one result across reload',()=>{
  const storage=new Map();
  const run=game(storage);
  run('flap(); for(let i=0;i<105;i++){if(i && i%20===0) flap(); tick()}');
  assert.equal(run('total()'),2);
  run('for(let i=0;i<90 && state==="playing";i++) tick(); render(5000)');
  assert.equal(run('state'),'over');
  assert.equal(run('ranking.length'),1);
  const reload=game(storage);
  assert.equal(reload('ranking[0].e'),1);
  assert.equal(reload('ranking[0].r'),1);
  reload('for(let i=0;i<6;i++){reset();flap();while(state==="playing") tick()}');
  assert.equal(reload('ranking.length'),5);
  assert.equal(reload('ranking[0].run'),1);
  assert.equal(reload('ranking[1].run'),7);
});
test('a surviving bird keeps scoring while the comparison stays frozen',()=>{
  const run=game();
  run('flap(); players[0].y=17; tick()');
  assert.equal(run('state'),'playing');
  assert.equal(run('players[0].alive'),false);
  const chart=run('JSON.stringify(historyPoints)');
  run('for(let i=1;i<105;i++){if(i%20===0) flap(); tick()}');
  assert.equal(run('players[0].score'),0);
  assert.equal(run('players[1].score'),1);
  assert.equal(run('JSON.stringify(historyPoints)'),chart);
  assert.equal(run('ranking.length'),0);
});

test('resizing between phone and wide layouts preserves scoring and world positions',()=>{
  const run=game();
  run('flap(); sky.canvas.width=1600; tick(); render(33)');
  assert.ok(run('gates.at(-1).x+cameraOffset()')>=1600);
  const first=run('gates[0].x');
  run('sky.canvas.width=305; render(34)');
  assert.equal(run('gates[0].x'),first);
  run('for(let i=1;i<105;i++){if(i%20===0) flap(); tick()}');
  assert.equal(run('total()'),2);
});
