const Art = (() => {
  const ink = '#292141', gold = '#ffda42', rose = '#ff729e';
  const letters = {
    A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
    D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
    G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[31,4,4,4,4,4,31],
    K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31], M:[17,27,21,21,17,17,17],
    N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16],
    R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
    U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4], Y:[17,17,10,4,4,4,4],
    0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[30,1,1,14,16,16,31],
    3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
    6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14]
  };
  function box(ctx,x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function title(ctx,word,s,color='white',cx=ctx.canvas.width/2,top=5) {
    const left = Math.round(cx-(word.length*6-1)*s/2);
    for (const border of [true,false]) {
      const p = border ? Math.ceil(s*.56) : 0;
      [...word].forEach((ch,i) => letters[ch]?.forEach((bits,j) => {
        for (let k=0;k<5;k++) if (bits & (16>>k)) {
          box(ctx,left+(6*i+k)*s-p,top+j*s-p,s+2*p,s+3*p,border?ink:color);
        }
      }));
    }
  }
  function sprite(ctx,rows,x,y,s,palette) {
    rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(ch!=='.') box(ctx,x+i*s,y+j*s,s,s,palette[ch]);
    }));
  }
  const colors = {X:ink,Y:gold,O:'#f59234',W:'#fffee8'};
  function trophy(ctx,x,y,s) {
    sprite(ctx,[
      '..XXXXXXXXXX..','XXXWYYYYYYYXXX','XYXWYYYYYYOXYX','XYXWYYYYYYOXYX',
      '.XXYYYYYYYOXX.','..XXYYYYYOXX..','....XOOOOX....',
      '.....XYYX.....','.....XOOX.....','...XXXXXXXX...','...XYYYYOOX...','...XXXXXXXX...'
    ],x,y,s,colors);
  }
  function bird(ctx,x,y,s,pink,up) {
    const palette = {...colors,B:pink?rose:gold,D:pink?'#dd427e':'#f5a130',L:pink?'#ffbdcd':'#fff69b'};
    sprite(ctx,[
      '......XX.XX..........','......XBXBX..........','.....XXXXXXXXX.......',
      '....XLLLBBBBBBX......','...XLBBBBBXXXXXX.....','..XLBBBBBXWWWWWWX....',
      '..XBBBBBBXWWWXXWX....','XXXBBBBBBXWWWXXWX....','XLBDBBBBBXWWWWWWXXXX.',
      '.XDBBBBBBBXXXXXXOOOX.','XXDBBBBBBBXOOOOOXXX..','.XXDBBBBBBWXXXXX.....',
      '...XDDDBWWWWWWX......','....XXXDDWWWXX.......','.......XXXXX.........'
    ],x-10*s,y-8*s,s,palette);
    sprite(ctx,up ? ['XXXXX...','XWWWWXX.','XWLLLWWX','.XLLLLLX','..XXXXXX'] :
      ['..XXXXX.','.XWWWWWX','XWLLLLLX','XLLLLXX.','XXXXX...'],x-9*s,y+(up?-4:0)*s,s,palette);
  }
  function cloud(ctx,x,y,s) {
    const parts = [[0,11,42,4],[4,8,34,4],[9,5,21,4],[13,2,14,4],[16,0,8,3]];
    for (const [dy,c] of [[2,'#c2eff2'],[0,'#fffef3']]) {
      for (const [a,b,w,h] of parts) box(ctx,x+a*s,y+(b+dy)*s,w*s,h*s,c);
    }
  }
  function landscape(ctx,distance) {
    const width = ctx.canvas.width;
    const rect = (...args)=>box(ctx,...args);
    const gradient = ctx.createLinearGradient(0,0,0,440);
    gradient.addColorStop(0,'#60ccf7');
    gradient.addColorStop(.72,'#b4f3f3');
    gradient.addColorStop(1,'#fffdd2');
    rect(0,0,width,540,gradient);
    for (let j=-10;j<=10;j++) {
      const r = Math.round(Math.sqrt(111-j*j))*4;
      rect(width*.635-r,98+j*4,2*r,4,'#fff4aa');
    }
    for (const [x,y,s] of [[-32,106,4],[206,60,2],[398,107,3],[690,165,4],[16,280,2],[317,319,2]]) {
      for(let pos=x-distance*.08%900;pos<width;pos+=900) cloud(ctx,pos,y,s);
    }
    for(let i=0;i<width/95;i++) {
      const x=(i*109+70)%width, y=85+i*67%240;
      rect(x-5,y,12,3,'#fff'); rect(x,y-5,3,13,'#fff');
    }
    // Stepped alpine ridgelines and snowy summits.
    for (let i=-1;i<width/240+2;i++) {
      const peak=i*240+50-distance*.15%240, top=316+Math.round(Math.sin((i+Math.floor(distance*.15/240))*4)*36);
      for (let j=0;j<40;j++) {
        const w=6*j+12;
        rect(peak-w,top+j*6,w*2,6,'#92d9e7');
        rect(peak-j*2,top+j*6,w+2*j,6,'#79bddc');
        if(j<10) {
          rect(peak-w,top+j*6,w*2,6,'#edffff');
          rect(peak-j*2,top+j*6,w+2*j,6,'#c8edf9');
        }
        if(j>=10 && j<15) for(const offset of [-48,-12,36]) {
          rect(peak+offset,top+j*6,(15-j)*6,6,'#daf6fc');
        }
      }
    }
    for(let i=0;i<width/4;i++) {
      const x=i*4;
      const y=400+4*Math.round(6*Math.sin((x+distance*.25)/48));
      rect(x,y,4,120,'#66cdb8');
      const shrub=451+4*Math.round(3*Math.sin((x+distance*.48)/23));
      rect(x,shrub,4,70,'#309c98');
      rect(x,shrub+5,4,60,'#79d886');
    }
    for(let i=0;i<width/28+2;i++) {
      const x=i*28-distance*.4%28, y=390+Math.round(Math.sin((i+Math.floor(distance*.4/28))*7)*24);
      for(let j=0;j<14;j++) {
        const w=3+Math.round(j*.5)*3;
        rect(x-w,y+j*6,w*2,6,'#329e99');
        rect(x-w,y+j*6,w,6,'#4bb9a0');
      }
    }
    for(let i=0;i<width/24+2;i++) {
      const index=i+Math.floor(distance*.75/24);
      const x=i*24-distance*.75%24,y=465+Math.round(Math.cos(index*2)*6);
      rect(x,y,4,18,'#338759');
      rect(x-4,y,12,5,index%3?'#fff9cd':'#ff94aa');
      rect(x,y-4,4,13,'#fff9cd'); rect(x,y,4,5,gold);
    }
  }
  function floor(ctx,distance) {
    for(const [y,c] of [[492,ink],[496,'#dbff79'],[502,'#8bdc4d'],[515,ink],[519,'#be7453'],[525,'#eda965']]) {
      box(ctx,0,y,ctx.canvas.width,540-y,c);
    }
    for(let x=-32-distance%32;x<ctx.canvas.width;x+=32) {
      box(ctx,x,502,12,6,'#6dc148'); box(ctx,x-6,508,12,7,'#6dc148');
      box(ctx,x+8,528,9,6,'#cb8250');
    }
  }
  function gate(ctx,{x,y,gap}) {
    function pipe(top,w,h) {
      box(ctx,x-w/2,top,w,h,ink);
      for(const [offset,c] of [[4,'#9deb58'],[10,'#e4ff8a'],[16,'#9deb58'],[30,'#65cb55'],[w-18,'#32965b'],[w-10,'#237961']]) {
        box(ctx,x-w/2+offset,top+4,w-offset-4,h-8,c);
      }
      box(ctx,x-w/2+4,top+4,w-8,4,'#caff79');
    }
    const a=y-gap/2,b=y+gap/2;
    pipe(-10,72,a-16); pipe(a-30,88,30);
    pipe(b+25,72,500-b); pipe(b,88,30);
  }
  return {bird,title,landscape,floor,gate,trophy,ink,gold,rose,box};
})();
