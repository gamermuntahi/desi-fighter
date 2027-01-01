/* =====================================================================
   Desi Fighter — UI/UX redesign layer (visual + layout only)
   Loaded after combat-fx.js. Replaces the neon skin with a clean, modern
   dark fighting-game interface. Gameplay, saves, network and balance in
   game.js are untouched; every screen keeps its original callbacks.
   ===================================================================== */
(function(){
'use strict';

/* ------------------------------------------------------------------ */
/*  Design tokens (hex values chosen so the legacy ORANGE_PALETTE      */
/*  proxy in game.js does not remap them)                              */
/* ------------------------------------------------------------------ */
const C={
  ink:'#070b12', bg:'#0b111b', panel:'#111927', panel2:'#0d141f', hi:'#182334',
  line:'#223047', line2:'#2e3f5a', soft:'rgba(255,255,255,.06)',
  text:'#eef2f8', sub:'#9fadc1', mute:'#6c7c93',
  gold:'#ffb02e', gold2:'#ffd76e', goldInk:'#1c1305',
  blue:'#3b9cff', blue2:'#1c5bb8', blueInk:'#08182e',
  orange:'#ff8a3a', green:'#35c97d', green2:'#1a8a52',
  red:'#ef5b5b', red2:'#a92d33', violet:'#8f7bf5', violet2:'#5a46c2'
};
TH.gold='#ffb02e';
TH.ivory='#e9eef6';

const TAU=Math.PI*2;
const now=()=>T;

/* ------------------------------------------------------------------ */
/*  Small drawing helpers                                              */
/* ------------------------------------------------------------------ */
function rr(x,y,w,h,r){
  r=r==null?8:Math.max(0,Math.min(r,w/2,h/2));
  cx.beginPath();
  cx.moveTo(x+r,y); cx.arcTo(x+w,y,x+w,y+h,r); cx.arcTo(x+w,y+h,x,y+h,r);
  cx.arcTo(x,y+h,x,y,r); cx.arcTo(x,y,x+w,y,r); cx.closePath();
}
function lg(x,y,w,h,c1,c2,horiz){
  const g=cx.createLinearGradient(horiz?x:0,horiz?0:y,horiz?x+w:0,horiz?y:y+h);
  g.addColorStop(0,c1); g.addColorStop(1,c2); return g;
}
function hexRGB(h){
  h=String(h==null?'':h).trim().toLowerCase();
  if(h[0]!=='#') return null;
  if(h.length===4) h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];
  if(h.length<7) return null;
  const n=parseInt(h.slice(1,7),16);
  if(isNaN(n)) return null;
  return [(n>>16)&255,(n>>8)&255,n&255];
}
function variantOf(col){
  if(col==null) return 'blue';
  const s=String(col).trim().toLowerCase();
  if(s.indexOf('rgba(0,0,0,0)')>=0||s==='transparent'||s==='none') return 'ghost';
  if(s==='blue'||s==='green'||s==='amber'||s==='gold'||s==='red'||s==='violet'||s==='neutral') return s;
  if(s==='orange') return 'amber';
  const rgb=hexRGB(s); if(!rgb) return 'blue';
  const r=rgb[0],g=rgb[1],b=rgb[2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;
  if(d<22) return 'neutral';
  if(mx<56&&d<32) return 'neutral';
  let h=0;
  if(mx===r) h=((g-b)/d+6)%6; else if(mx===g) h=(b-r)/d+2; else h=(r-g)/d+4;
  h*=60;
  if(h<12||h>=326) return 'red';
  if(h<48) return 'amber';
  if(h<70) return 'gold';
  if(h<160) return 'green';
  if(h<258) return 'blue';
  return 'violet';
}
function vcol(v){
  switch(v){
    case 'blue':   return ['#2a7bf0','#1a56b4','#6fb4ff','#ffffff'];
    case 'green':  return ['#23a967','#17804b','#4fe0a0','#ffffff'];
    case 'amber':  return ['#e08a20','#b0620e','#ffc45c','#ffffff'];
    case 'gold':   return ['#6a4a14','#483110','#ffb02e','#ffe6ad'];
    case 'violet': return ['#7159df','#5340b4','#ad9bff','#ffffff'];
    case 'red':    return ['#c74646','#96292e','#ff9292','#ffffff'];
    default:       return ['#202c3f','#161f2d','#3d5070','#e9eef6'];
  }
}

function fitTxt(s,x,y,maxW,sz,col,al,min){
  s=L(s);
  let f=sz;
  cx.save();
  cx.font='bold '+f+'px '+FONT;
  const w=cx.measureText(s).width;
  if(maxW>0&&w>maxW){ f=Math.max(min||8,f*maxW/w); cx.font='bold '+f+'px '+FONT; }
  cx.fillStyle=col||C.text; cx.textAlign=al||'left'; cx.textBaseline='alphabetic';
  cx.fillText(s,x,y);
  cx.restore();
  return f;
}
function txtW(s,sz,font){
  cx.save(); cx.font='bold '+sz+'px '+(font||FONT);
  const w=cx.measureText(L(s)).width; cx.restore(); return w;
}
function goldText(s,x,y,sz,al){
  cx.save();
  cx.font='800 '+sz+'px '+TH.serif; cx.textAlign=al||'left'; cx.textBaseline='alphabetic';
  const t=L(s);
  cx.fillStyle='rgba(0,0,0,.55)'; cx.fillText(t,x+2,y+3);
  const g=cx.createLinearGradient(0,y-sz*.86,0,y+sz*.14);
  g.addColorStop(0,'#fff3c4'); g.addColorStop(.48,'#ffc64a'); g.addColorStop(1,'#e08a1e');
  cx.fillStyle=g; cx.fillText(t,x,y);
  cx.restore();
}
function panelBox(x,y,w,h,o){
  o=o||{};
  const r=o.r==null?12:o.r;
  cx.save();
  if(o.shadow!==false){ cx.fillStyle='rgba(0,0,0,.42)'; rr(x,y+4,w,h,r); cx.fill(); }
  rr(x,y,w,h,r);
  cx.fillStyle=o.fill||lg(x,y,w,h,'rgba(19,27,42,.96)','rgba(11,17,27,.97)');
  cx.fill();
  if(o.border!==false){
    rr(x+.5,y+.5,w-1,h-1,Math.max(1,r-.5));
    cx.strokeStyle=o.border||C.line; cx.lineWidth=o.bw||1; cx.stroke();
  }
  if(o.topLine!==false){
    cx.save(); rr(x,y,w,h,r); cx.clip();
    cx.fillStyle='rgba(255,255,255,.055)'; cx.fillRect(x+1,y,w-2,1);
    cx.restore();
  }
  cx.restore();
}
function coin(x,y,r){
  cx.save();
  cx.beginPath(); cx.arc(x,y,r,0,TAU);
  cx.fillStyle=lg(0,y-r,0,y+r,'#ffd76e','#e0941c'); cx.fill();
  cx.strokeStyle='rgba(58,34,4,.65)'; cx.lineWidth=Math.max(1,r*.16); cx.stroke();
  cx.fillStyle='#3a2406'; cx.font='bold '+(r*1.25)+'px '+FONT; cx.textAlign='center'; cx.textBaseline='middle';
  cx.fillText('৳',x,y+r*.06);
  cx.restore();
}
function icoC(e,x,y,s,col,lw){
  const d=ICO[e];
  if(!d){
    cx.save(); cx.fillStyle=col||C.text; cx.font='bold '+s+'px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic';
    cx.fillText(e,x,y+s*.36); cx.restore(); return;
  }
  cx.save();
  cx.translate(x-s/2,y-s/2); cx.scale(s/24,s/24);
  cx.strokeStyle=col||C.text; cx.lineWidth=lw||1.8; cx.lineCap=cx.lineJoin='round';
  cx.stroke(IP[e]||(IP[e]=new Path2D(d)));
  cx.restore();
}
function tile(x,y,sz,ic,col,bgcol,border){
  rr(x,y,sz,sz,Math.min(10,sz*.24));
  cx.fillStyle=bgcol||'rgba(255,255,255,.045)'; cx.fill();
  rr(x+.5,y+.5,sz-1,sz-1,Math.max(1,Math.min(10,sz*.24)-.5));
  cx.strokeStyle=border||C.line; cx.lineWidth=1; cx.stroke();
  if(ic) icoC(ic,x+sz/2,y+sz/2,sz*.52,col||C.text);
}
function badge(x,y,label,fg,bg,border){
  cx.save();
  cx.font='bold 9px '+FONT;
  const w=cx.measureText(label).width+14;
  rr(x,y,w,16,8); cx.fillStyle=bg||'rgba(255,255,255,.08)'; cx.fill();
  if(border){ rr(x+.5,y+.5,w-1,15,7.5); cx.strokeStyle=border; cx.lineWidth=1; cx.stroke(); }
  cx.fillStyle=fg||C.text; cx.textAlign='center'; cx.textBaseline='alphabetic';
  cx.fillText(label,x+w/2,y+11.5);
  cx.restore();
  return w;
}

/* extra line icons on the same 24px grid as the game's ICO map */
Object.assign(ICO,{
  '🐾':'M12 20c-3 0-5-1.6-5-3.8 0-1.6 1.6-2.2 2.8-2.6 1-.4 1.4-1.4 2.2-1.4s1.2 1 2.2 1.4c1.2.4 2.8 1 2.8 2.6 0 2.2-2 3.8-5 3.8zM7 11.5a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2zM10.4 8.6a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2zM13.6 8.6a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2zM17 11.5a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2z',
  '🗺':'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  '🌐':'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18z',
  '🛺':'M3 11h11l2-5H6l-3 5zM3 11v6h14v-6M10 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0zM17 13h3',
  '🏏':'M4 20L14 6l3 2L7 21zM6 18l3 2M16.5 15.5a2 2 0 100 4 2 2 0 000-4z',
  '🪁':'M12 3l6 6-6 10-6-10zM12 3v16M6 9h12M12 19l-2 3M12 19l2 3',
  '🏅':'M8 3h8l-2 6h-4zM12 9a5 5 0 100 10 5 5 0 000-10zM10 14l1.5 1.5L14.5 12',
  '📜':'M6 4h11v14H8a2 2 0 01-2-2zM6 4a2 2 0 000 4h2M17 18a2 2 0 002-2V8M9 9h5M9 12h5M9 15h3',
  '🗝':'M15 6a4 4 0 100 8 4 4 0 000-8zM11.5 11.5L4 19v2h3v-2h2v-2h2l.5-.5',
  '🎡':'M12 4a8 8 0 100 16 8 8 0 000-16zM12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3L6.3 17.7M9 21h6',
  '📤':'M12 15V4M8 8l4-4 4 4M5 14v5a1 1 0 001 1h12a1 1 0 001-1v-5',
  '✏':'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
  '⌨':'M3 6h18v12H3zM7 10h1M11 10h1M15 10h1M8 14h8',
  '🔊':'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11',
  '🏯':'M5 21h14M7 21V11h10v10M5 11l2-4h10l2 4M9 7V4h6v3M10 16h4v5',
  '❤':'M12 20s-7-4.4-7-9.5A3.8 3.8 0 0112 8a3.8 3.8 0 017 2.5C19 15.6 12 20 12 20z',
  '💬':'M4 5h16v11H11l-5 4v-4H4z',
  '↩':'M9 7L4 12l5 5M4 12h10a5 5 0 010 10h-2',
  '🛡':'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',
  '✊':'M7 11a5 5 0 0110 0v5a4 4 0 01-4 4h-2a4 4 0 01-4-4zM9.5 11V8M12 11V7M14.5 11V8',
  '🏹':'M19 5c0 8-6 14-14 14M19 5L5 19M14 5h5v5',
  '✨':'M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM18.5 14l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z',
  '⏱':'M12 6a7 7 0 100 14 7 7 0 000-14zM12 10v4l2.5 1.5M10 3h4M12 3v3',
  '💔':'M12 20s-7-4.4-7-9.5A3.8 3.8 0 0112 8a3.8 3.8 0 017 2.5C19 15.6 12 20 12 20zM12 8l-1.6 4 3.2 2-1.6 4',
  '⏳':'M7 4h10M7 20h10M8 4c0 4 4 5 4 8s-4 4-4 8M16 4c0 4-4 5-4 8s4 4 4 8',
  '✔':'M5 12.5l4.5 4.5L19 7.5',
  '▶':'M8 5l11 7-11 7z',
  '🌊':'M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0',
  '📊':'M4 20V10M10 20V5M16 20v-8M3 20h18',
  '🚗':'M3.5 16.5v-3.6l2.1-1L7.4 7.5h9.2l1.8 4.4 2.1 1v3.6h-2M7.6 16.5a2.2 2.2 0 104.4 0M12 16.5h1.6M13.6 16.5a2.2 2.2 0 104.4 0M18 16.5h2.5M5.6 11.9h12.8M7.4 7.5v4.4M16.6 7.5v4.4',
  '🚌':'M4 18V6.5h16V18h-2.2M7.5 18a2 2 0 104 0M7.5 18H4M11.5 18h2.3M13.8 18a2 2 0 104 0M17.8 18H20M4 10h16M4 14h16M7 6.5V10M12 6.5V10M17 6.5V10',
  '🐄':'M4.5 8L3 4.8l4 1.4M19.5 8L21 4.8l-4 1.4M6.8 9c1.2-1.8 3-2.4 5.2-2.4S16 7.2 17.2 9c1.1 1.6 1 3.9-.3 5.3-1.2 1.3-2.9 2-4.9 2s-3.7-.7-4.9-2C5.8 12.9 5.7 10.6 6.8 9zM8.3 11.2h1.6M14.1 11.2h1.6M9.4 14.3h5.2v2.2H9.4zM10.8 15.4h.01M13.2 15.4h.01',
  '🎏':'M12 3l6 6-6 8-6-8zM12 3v14M6 9h12M12 17c-2 1-2 2.5 0 4 2-1.5 2-3 0-4z',
  '🦅':'M2 8c3.5.2 6.5 1.5 8.6 3.8L12 13l1.4-1.2C15.5 9.5 18.5 8.2 22 8c-1.8 1.6-3 3.2-3.6 5.2l-2.2-.9-1.5 3.6L12 17l-2.7-1.1-1.5-3.6-2.2.9C5 11.2 3.8 9.6 2 8zM12 13v4'
});
/* fix double definition safeguard: ensure chat key points to the same path */
ICO['💬']='M4 5h16v11H11l-5 4v-4H4z';

/* ------------------------------------------------------------------ */
/*  Core primitives (override the neon skin)                           */
/* ------------------------------------------------------------------ */
btn=function(x,y,w,h,l,fn,col,fs){
  const v=variantOf(col);
  if(v==='ghost'){ ui.push([x+OX,y,w,h,fn]); return; }
  fs=fs||20;
  const pal=vcol(v);
  const c1=pal[0],c2=pal[1],edge=pal[2],tc=pal[3];
  const r=Math.min(8,h*.3);
  cx.save();
  if(fn){ cx.fillStyle='rgba(0,0,0,.32)'; rr(x,y+2,w,h,r); cx.fill(); }
  rr(x,y,w,h,r);
  cx.fillStyle=fn?lg(0,y,0,y+h,c1,c2):lg(0,y,0,y+h,'#161f2e','#101823');
  cx.fill();
  if(fn&&h>=20){
    cx.save(); rr(x,y,w,h,r); cx.clip();
    cx.fillStyle='rgba(255,255,255,.13)'; cx.fillRect(x,y,w,h*.42);
    cx.restore();
  }
  rr(x+.5,y+.5,w-1,h-1,Math.max(1,r-.5));
  cx.strokeStyle=fn?edge:'#243149'; cx.lineWidth=1;
  cx.globalAlpha=fn?.5:1; cx.stroke(); cx.globalAlpha=1;
  let f2=fs;
  let lbl=L(typeof l==='string'?l:String(l));
  cx.font='bold '+f2+'px '+FONT;
  cx.textAlign='center'; cx.textBaseline='alphabetic';
  const tw=cx.measureText(lbl).width;
  if(tw>w-12){ f2=Math.max(8,fs*(w-12)/tw); cx.font='bold '+f2+'px '+FONT; }
  cx.fillStyle=fn?tc:'#5b6b81';
  cx.fillText(lbl,x+w/2,y+h/2+f2*.35);
  cx.restore();
  ui.push([x+OX,y,w,h,fn]);
};

icon=function(x,y,e,l,fn){
  const sz=46;
  tile(x-sz/2,y-sz/2,sz,e,C.gold,'rgba(17,25,40,.92)',C.line2);
  fitTxt(l,x,y+sz/2+13,70,10.5,fn?C.text:C.mute,'center',8);
  ui.push([x-sz/2+OX,y-sz/2,sz,sz+10,fn]);
};

panel=function(x,y,w,h){ panelBox(x,y,w,h); };

ico=function(e,x,y,s){ icoC(e,x,y,s,TH.ivory,1.8); };

dot=function(x,y,r){
  r=r||5;
  cx.save();
  cx.fillStyle='rgba(7,11,18,.9)'; cx.beginPath(); cx.arc(x,y,r+1.6,0,TAU); cx.fill();
  cx.fillStyle='#ff3d52'; cx.beginPath(); cx.arc(x,y,r,0,TAU); cx.fill();
  cx.fillStyle='rgba(255,255,255,.6)'; cx.beginPath(); cx.arc(x-r*.3,y-r*.32,r*.28,0,TAU); cx.fill();
  cx.restore();
};

face=function(o,x,y,r){
  const col=(o&&o.col)||C.gold, hk=o&&o.lk;
  cx.save();
  cx.fillStyle='rgba(0,0,0,.4)'; cx.beginPath(); cx.arc(x,y+2,r+3.4,0,TAU); cx.fill();
  cx.fillStyle='#0c121d'; cx.beginPath(); cx.arc(x,y,r+2.4,0,TAU); cx.fill();
  cx.strokeStyle=col; cx.lineWidth=2; cx.beginPath(); cx.arc(x,y,r+1.2,0,TAU); cx.stroke();
  cx.save();
  cx.beginPath(); cx.arc(x,y,r-1.2,0,TAU); cx.clip();
  cx.translate(x,y);
  cx.fillStyle=lg(0,-r,0,r,'#1b2739','#090e17'); cx.fillRect(-r,-r,r*2,r*2);
  cx.fillStyle='#080b12'; cx.strokeStyle=col; cx.lineWidth=3;
  cx.beginPath(); cx.arc(0,3,r*.42,0,TAU); cx.fill(); cx.stroke();
  cx.fillRect(-r*.5,r*.35,r,r);
  cx.fillStyle=(o&&o.eye)||'#fff'; cx.fillRect(r*.05,0,r*.22,r*.12);
  if(hk&&hk.shades){
    cx.fillStyle='#000'; cx.strokeStyle='#fff'; cx.lineWidth=1.5;
    cx.beginPath(); cx.rect(-r*.12,-r*.12,r*.58,r*.24); cx.fill(); cx.stroke();
  }
  if(hk){
    cx.fillStyle=cx.strokeStyle=hk.c;
    if(hk.h==1) cx.fillRect(-r*.4,-r*.5,r*.8,r*.18);
    else if(hk.h==2){ cx.beginPath(); cx.ellipse(0,-r*.38,r*.5,r*.3,0,0,TAU); cx.fill(); }
    else if(hk.h==3||hk.h==4){ cx.beginPath(); cx.moveTo(-r*.3,-r*.3); cx.lineTo(-r*.5,-r*.8); cx.moveTo(r*.3,-r*.3); cx.lineTo(r*.5,-r*.8); cx.stroke(); }
    else if(hk.h==5){ for(let j=-1;j<2;j++) cx.fillRect(j*r*.3-2,-r*.75,4,r*.35); }
    else if(hk.h>5) hg(hk.h,0,3,hk.c,r/24);
  }
  cx.restore();
  cx.restore();
};

hpBar=function(o,x,al){
  const r=Math.max(0,Math.min(1,o.hp/o.mh));
  o.gh=o.gh==null||o.gh<r?r:Math.max(r,o.gh-.005);
  const isBoss=al&&G&&G.boss;
  const edge=al?(isBoss?'#ffb02e':'#ff6a64'):'#58a6ff';
  cx.save();
  /* frame */
  cx.fillStyle='rgba(6,10,17,.86)'; rr(x-2,6,236,28,9); cx.fill();
  rr(x-1.5,6.5,235,27,8.5); cx.strokeStyle=al?(isBoss?'rgba(255,176,46,.75)':'rgba(255,106,100,.55)'):'rgba(88,166,255,.55)'; cx.lineWidth=isBoss?1.6:1; cx.stroke();
  /* inner track */
  const ix=x+3, iy=10, iw=226, ih=20;
  cx.save(); rr(ix,iy,iw,ih,6); cx.clip();
  cx.fillStyle='rgba(255,255,255,.05)'; cx.fillRect(ix,iy,iw,ih);
  const bar=(v,c1,c2)=>{
    if(v<=0) return;
    const wd=iw*v, bx=al?ix+iw-wd:ix;
    cx.fillStyle=lg(0,iy,0,iy+ih,c1,c2);
    cx.fillRect(bx,iy,wd,ih);
  };
  bar(o.gh,'#f5b840','#c98514');
  if(al) bar(r,isBoss?'#ffb02e':'#ff6a5e',isBoss?'#c56a12':'#b92f34');
  else bar(r,'#4aa3ff','#1f5fc4');
  /* moving sheen */
  cx.fillStyle='rgba(255,255,255,.16)'; cx.fillRect(ix,iy,iw,6);
  /* ticks */
  cx.fillStyle='rgba(5,9,15,.4)';
  for(let i=1;i<10;i++) cx.fillRect(ix+iw*i/10-.5,iy,1,ih);
  cx.restore();
  /* soft plate behind the hp numbers */
  rr(x+88,11,56,18,5); cx.fillStyle='rgba(6,10,17,.42)'; cx.fill();
  cx.restore();
};

/* ------------------------------------------------------------------ */
/*  Shared screen chrome                                               */
/* ------------------------------------------------------------------ */
function chrome(title,backFn,opt){
  opt=opt||{};
  bg(opt.bg==null?0:opt.bg);
  OX=(W-800)/2;
  cx.save();
  cx.translate(OX,0);
  panelBox(16,10,768,430,{r:14});
  /* header accent + title */
  rr(34,27,4,22,2); cx.fillStyle=C.gold; cx.fill();
  fitTxt(title,48,45,430,24,C.text,'left',15);
  if(opt.coins!=null){
    const s='৳ '+opt.coins;
    const w=txtW(s,17)+30;
    coin(686-w+11,37,8);
    cx.save(); cx.font='bold 17px '+FONT; cx.fillStyle=C.gold; cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.fillText(s,686-w+24,43); cx.restore();
  }
  cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(34,62,732,1);
  /* Back button (drawn inside the translated context so draw + hit area match) */
  btn(672,20,96,34,'Back',backFn||null,'neutral',15);
  cx.restore();
}

/* ================================================================== */
/*  LANGUAGE                                                           */
/* ================================================================== */
dLang=function(){
  bg(0); OX=(W-800)/2;
  cx.save(); cx.translate(OX,0);
  /* dim backdrop for focus */
  const g=cx.createLinearGradient(0,0,0,H); g.addColorStop(0,'rgba(5,8,14,.45)'); g.addColorStop(1,'rgba(5,8,14,.72)');
  cx.fillStyle=g; cx.fillRect(0,0,800,H);
  panelBox(210,66,380,318,{r:16});
  tile(384,108,32,'🌐',C.gold,'rgba(255,176,46,.1)',C.line2);
  fitTxt('Choose your language',400,166,330,22,C.text,'center',14);
  fitTxt('ভাষা বেছে নিন  ·  भाषा चुनें',400,188,330,14,C.sub,'center',10);
  const SUB={en:'English',bn:'Bengali',hi:'Hindi'};
  LGS.forEach((k,i)=>{
    const x=240,y=208+i*58,w=320,h=46;
    const on=S.lg===k;
    cx.save();
    cx.fillStyle='rgba(0,0,0,.3)'; rr(x,y+2,w,h,9); cx.fill();
    rr(x,y,w,h,9); cx.fillStyle=lg(0,y,0,y+h,on?'#2a7bf0':'#1c2739',on?'#1a56b4':'#141d2c'); cx.fill();
    cx.save(); rr(x,y,w,h,9); cx.clip(); cx.fillStyle='rgba(255,255,255,.12)'; cx.fillRect(x,y,w,h*.42); cx.restore();
    rr(x+.5,y+.5,w-1,h-1,8.5); cx.strokeStyle=on?'#6fb4ff':'#33455f'; cx.lineWidth=1; cx.stroke();
    cx.restore();
    fitTxt(LGN[k],x+20,y+31,180,21,C.text,'left',14);
    cx.save(); cx.font='bold 11px '+FONT; cx.fillStyle=on?'#cfe4ff':C.mute; cx.textAlign='right'; cx.textBaseline='alphabetic';
    cx.fillText(SUB[k].toUpperCase(),x+w-18,y+29); cx.restore();
    const fn=()=>{S.lg=k;save();sc='title'};
    ui.push([x+OX,y,w,h,fn]);
  });
  cx.restore();
};

/* ================================================================== */
/*  NAME                                                               */
/* ================================================================== */
dName=function(){
  bg(0); OX=(W-800)/2;
  cx.save(); cx.translate(OX,0);
  const g=cx.createLinearGradient(0,0,0,H); g.addColorStop(0,'rgba(5,8,14,.45)'); g.addColorStop(1,'rgba(5,8,14,.72)');
  cx.fillStyle=g; cx.fillRect(0,0,800,H);
  panelBox(200,66,400,318,{r:16});
  tile(384,104,32,'✏',C.gold,'rgba(255,176,46,.1)',C.line2);
  fitTxt('What is your name, fighter?',400,160,350,22,C.text,'center',13);
  fitTxt('The whole game will call you by this name.',400,180,350,13,C.sub,'center',9);
  /* input field sits at (250,185,300,56) — the HTML input is positioned over it */
  rr(246,181,308,64,12); cx.fillStyle='rgba(6,10,17,.6)'; cx.fill();
  rr(246,181,308,64,12); cx.strokeStyle='rgba(255,176,46,.65)'; cx.lineWidth=1.4; cx.stroke();
  btn(300,290,200,50,'OK',nameOk,'green',22);
  if(S.nm){
    btn(496,78,88,32,'Back',()=>{NMI.style.display='none';sc=NMret;NMret='title'},'neutral',14);
  }
  cx.restore();
  if(!NMI){
    NMI=document.createElement('input');
    NMI.type='text'; NMI.maxLength=14; NMI.autocomplete='off'; NMI.spellcheck=false; NMI.id='name-input';
    NMI.addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Enter')nameOk()});
    NMI.addEventListener('keyup',e=>e.stopPropagation());
    document.body.appendChild(NMI);
    NMI.value=S.nm||'';
  }
  const cv=document.querySelector('canvas'),r=cv.getBoundingClientRect(),k=Math.min(r.width/W,r.height/H),ox=r.left+(r.width-W*k)/2,oy=r.top+(r.height-H*k)/2;
  NMI.style.display='block';
  NMI.style.left=(ox+(OX+250)*k)+'px'; NMI.style.top=(oy+185*k)+'px';
  NMI.style.width=300*k+'px'; NMI.style.height=56*k+'px'; NMI.style.fontSize=Math.max(14,26*k)+'px';
};

/* ================================================================== */
/*  TITLE                                                              */
/* ================================================================== */
function titleProfile(x,y){
  const s=SKN();
  face({col:s.c,eye:'#9f9',lk:{h:s.h,c:s.lc,cp:s.cp}},x+22,y+26,20);
  fitTxt(S.nm||'Shaheen',x+52,y+22,150,16,C.text,'left',10);
  cx.save();
  cx.font='bold 11.5px '+FONT; cx.fillStyle=C.gold; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText('LEVEL '+LVL()+(S.ti?'  ·  '+L(S.ti):''),x+52,y+39);
  cx.restore();
}
function titleFighters(dx,gy){
  for(const pair of [[dp,0],[de,190]]){
    const o=pair[0];
    cx.save(); cx.translate(dx+pair[1]-o.x,gy-GY); dF(o); cx.restore();
  }
}
dTitle=function(){
  if(!S.lg){sc='lang';return}
  if(!S.nm){sc='name';return}
  if(tall()) return titlePortrait();
  bg(0); OX=(W-800)/2;
  /* readable left scrim while keeping the scene clearly visible on the right */
  const g=cx.createLinearGradient(0,0,760,0);
  g.addColorStop(0,'rgba(5,8,14,.93)'); g.addColorStop(.46,'rgba(5,8,14,.86)');
  g.addColorStop(.72,'rgba(5,8,14,.42)'); g.addColorStop(1,'rgba(5,8,14,0)');
  cx.fillStyle=g; cx.fillRect(0,0,W,H);
  const gb=cx.createLinearGradient(0,H-90,0,H); gb.addColorStop(0,'rgba(5,8,14,0)'); gb.addColorStop(1,'rgba(5,8,14,.8)');
  cx.fillStyle=gb; cx.fillRect(0,H-90,W,90);
  cx.save(); cx.translate(OX,0);
  /* fighters on the right side of the stage */
  titleFighters(450,GY);
  /* logo block */
  rr(46,48,44,4,2); cx.fillStyle=C.gold; cx.fill();
  goldText('Desi Fighter',44,140,58,'left');
  cx.save();
  cx.font='bold 16px '+FONT; cx.fillStyle='rgba(238,242,248,.92)'; cx.textAlign='left'; cx.textBaseline='alphabetic';
  let ls=''; try{ cx.letterSpacing='1.6px'; ls='1.6px'; }catch(e){}
  cx.fillText(L('Shadow Warrior of Bangladesh').toUpperCase(),46,172);
  try{ cx.letterSpacing='0px'; }catch(e){}
  cx.restore();
  /* thin rule */
  cx.fillStyle='rgba(255,255,255,.14)'; cx.fillRect(46,190,250,1);
  cx.fillStyle=C.gold; cx.fillRect(46,189,42,2);
  /* player chip */
  panelBox(44,208,270,54,{r:12,fill:'rgba(12,18,29,.82)'});
  titleProfile(44,208);
  /* primary call to action */
  const go=()=>S.sn[0]?hub():startAct(0);
  const bx=44,by=282,bw=270,bh=58;
  cx.save();
  cx.fillStyle='rgba(0,0,0,.4)'; rr(bx,by+3,bw,bh,11); cx.fill();
  rr(bx,by,bw,bh,11); cx.fillStyle=lg(0,by,0,by+bh,'#ffcb52','#e08a1a'); cx.fill();
  cx.save(); rr(bx,by,bw,bh,11); cx.clip(); cx.fillStyle='rgba(255,255,255,.22)'; cx.fillRect(bx,by,bw,bh*.44); cx.restore();
  rr(bx+.5,by+.5,bw-1,bh-1,10.5); cx.strokeStyle='rgba(255,236,190,.7)'; cx.lineWidth=1; cx.stroke();
  cx.fillStyle='#1d1304'; cx.font='bold 25px '+FONT; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText(L(S.sn[0]?'Continue':'Start'),bx+26,by+37);
  /* arrow */
  cx.strokeStyle='#1d1304'; cx.lineWidth=3; cx.lineCap=cx.lineJoin='round';
  cx.beginPath(); cx.moveTo(bx+bw-44,by+bh/2); cx.lineTo(bx+bw-28,by+bh/2); cx.moveTo(bx+bw-35,by+bh/2-8); cx.lineTo(bx+bw-27,by+bh/2); cx.lineTo(bx+bw-35,by+bh/2+8); cx.stroke();
  cx.restore();
  ui.push([bx+OX,by,bw,bh,go]);
  /* secondary */
  const fx=44,fy=352,fw=158,fh=40;
  cx.save();
  rr(fx,fy,fw,fh,9); cx.fillStyle='rgba(16,23,36,.86)'; cx.fill();
  rr(fx+.5,fy+.5,fw-1,fh-1,8.5); cx.strokeStyle='#34465f'; cx.lineWidth=1; cx.stroke();
  cx.strokeStyle=C.sub; cx.lineWidth=1.8; cx.lineCap=cx.lineJoin='round';
  cx.beginPath(); cx.moveTo(fx+18,fy+14); cx.lineTo(fx+18,fy+26); cx.moveTo(fx+12,fy+20); cx.lineTo(fx+24,fy+20);
  cx.moveTo(fx+14,fy+12); cx.lineTo(fx+14,fy+14); cx.moveTo(fx+22,fy+12); cx.lineTo(fx+22,fy+14);
  cx.moveTo(fx+14,fy+26); cx.lineTo(fx+14,fy+28); cx.moveTo(fx+22,fy+26); cx.lineTo(fx+22,fy+28); cx.stroke();
  cx.fillStyle=C.text; cx.font='bold 15px '+FONT; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText(L('Fullscreen'),fx+34,fy+25);
  cx.restore();
  ui.push([fx+OX,fy,fw,fh,goFull]);
  /* small save stat on the right of the secondary row */
  cx.save();
  cx.font='bold 11.5px '+FONT; cx.fillStyle=C.mute; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText(L('Chapters cleared')+': '+S.cl.filter(x=>x).length+' / '+A.length,214,fy+24);
  cx.restore();
  /* footer */
  fitTxt('Best in landscape · Keys: WASD/Arrows move, J punch, K kick, L ranged, U magic',44,428,530,12,C.mute,'left',9);
  /* version dot on the right */
  cx.save(); cx.font='bold 11px '+FONT; cx.fillStyle='rgba(238,242,248,.4)'; cx.textAlign='right'; cx.textBaseline='alphabetic';
  cx.fillText('DESI FIGHTER',788,428); cx.restore();
  cx.restore();
};

function titlePortrait(){
  port(0,()=>{
    /* vertical scrim */
    const g=cx.createLinearGradient(0,0,0,PH);
    g.addColorStop(0,'rgba(5,8,14,.86)'); g.addColorStop(.42,'rgba(5,8,14,.52)');
    g.addColorStop(.72,'rgba(5,8,14,.78)'); g.addColorStop(1,'rgba(5,8,14,.96)');
    cx.fillStyle=g; cx.fillRect(0,0,450,PH);
    const gy=PH*.5;
    /* fighters just right of centre */
    cx.save(); cx.translate(0,gy-GY);
    cx.save(); cx.translate(128-dp.x,0); dF(dp); cx.restore();
    cx.save(); cx.translate(318-de.x,0); dF(de); cx.restore();
    cx.restore();
    /* logo */
    rr(203,PH*.075,44,4,2); cx.fillStyle=C.gold; cx.fill();
    goldText('Desi Fighter',225,PH*.075+58,45,'center');
    fitTxt('Shadow Warrior of Bangladesh',225,PH*.075+84,360,14.5,C.text,'center',10);
    /* player chip */
    const py=gy+42;
    panelBox(70,py,310,54,{r:12,fill:'rgba(12,18,29,.82)'});
    titleProfile(70,py);
    /* CTA */
    const by=py+72,bh=58,bx=70,bw=310;
    const go=()=>S.sn[0]?hub():startAct(0);
    cx.save();
    cx.fillStyle='rgba(0,0,0,.4)'; rr(bx,by+3,bw,bh,11); cx.fill();
    rr(bx,by,bw,bh,11); cx.fillStyle=lg(0,by,0,by+bh,'#ffcb52','#e08a1a'); cx.fill();
    cx.save(); rr(bx,by,bw,bh,11); cx.clip(); cx.fillStyle='rgba(255,255,255,.22)'; cx.fillRect(bx,by,bw,bh*.44); cx.restore();
    rr(bx+.5,by+.5,bw-1,bh-1,10.5); cx.strokeStyle='rgba(255,236,190,.7)'; cx.lineWidth=1; cx.stroke();
    cx.fillStyle='#1d1304'; cx.font='bold 25px '+FONT; cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.fillText(L(S.sn[0]?'Continue':'Start'),bx+24,by+37);
    cx.strokeStyle='#1d1304'; cx.lineWidth=3; cx.lineCap=cx.lineJoin='round';
    cx.beginPath(); cx.moveTo(bx+bw-42,by+bh/2); cx.lineTo(bx+bw-26,by+bh/2); cx.moveTo(bx+bw-33,by+bh/2-8); cx.lineTo(bx+bw-25,by+bh/2); cx.lineTo(bx+bw-33,by+bh/2+8); cx.stroke();
    cx.restore();
    ui.push([bx,by,bw,bh,go]);
    /* fullscreen */
    const fy=by+72;
    cx.save();
    rr(125,fy,200,44,10); cx.fillStyle='rgba(16,23,36,.86)'; cx.fill();
    rr(125.5,fy+.5,199,43,9.5); cx.strokeStyle='#34465f'; cx.lineWidth=1; cx.stroke();
    cx.fillStyle=C.text; cx.font='bold 15px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic';
    cx.fillText(L('Fullscreen'),225,fy+28);
    cx.restore();
    ui.push([125,fy,200,44,goFull]);
    fitTxt('Best in landscape · Keys: WASD/Arrows move, J punch, K kick, L ranged, U magic',225,PH-28,410,11.5,C.mute,'center',8);
  });
}

/* ================================================================== */
/*  HOME (landscape + portrait)                                        */
/* ================================================================== */
function navList(cur){
  return [
    {i:'🛒',n:'Store',f:()=>{sc='shop'}},
    {i:'🥋',n:'Training',f:()=>{fight(0,0,1);if(!S.tc){S.tc=1;save();G.cl=1;G.pz=1}}},
    {i:'🏆',n:'Awards',f:()=>{sc='ach'}},
    {i:'⚔️',n:'Survival',f:()=>surv()},
    {i:'💀',n:S.cl.every(x=>x)?'Rush':'Locked',f:()=>{if(S.cl.every(x=>x))rush();else LKM=T+180}},
    {i:'🎁',n:'Daily',f:()=>daily()},
    {i:'⭐',n:'Skills',f:()=>{sc='sk'}},
    {i:'💬',n:'Guide',f:()=>talk([['Dadu',hint()]],cur,hub)},
    {i:'🎮',n:'Games',f:()=>{sc='ex'}},
    {i:'⚙️',n:'Settings',f:()=>{dSetScroll=0;sc='set'}},
    ...(DEBUG?[{i:'🛠',n:'Test',raw:1,f:()=>{S.un=A.length;S.coins+=5000;S.xp=(S.xp||0)+2000;save()}}]:[])
  ];
}
function navDots(){
  return {
    store: IT.some(i=>i[3]>0&&!S.own.includes(i[0])&&S.un>=i[4]&&S.coins>=i[3]),
    daily: S.dl!==today(),
    skills: SPL()>0
  };
}
function navRun(item){
  if(item.raw) return item.f();
  return intro(item.n,item.f);
}
function drawXPbar(x,y,w,lv,compact){
  const xp=S.xp||0,x0=40*(lv-1)*(lv-1),x1=40*lv*lv,p=Math.max(0,Math.min(1,(xp-x0)/(x1-x0)));
  rr(x,y,w,6,3); cx.fillStyle='rgba(255,255,255,.1)'; cx.fill();
  if(p>0){ rr(x,y,Math.max(4,w*p),6,3); cx.fillStyle=lg(x,0,x+w,0,'#3b9cff','#7cc0ff',true); cx.fill(); }
}
function chapterProgress(cur,a){
  return S.pr[cur]?'Fight '+(S.pr[cur]+1)+'/'+(a.foes.length+1):S.cl[cur]?'Chapter cleared':'Fight 1/'+(a.foes.length+1);
}

dHub=function(){
  if(tall()) return hubPortrait();
  const cur=Math.min(S.un-1,A.length-1),a=A[cur];
  bg(cur); OX=(W-800)/2;
  cx.save(); cx.translate(OX,0);
  const items=navList(cur),dots=navDots(),lv=LVL();

  /* ---------------- left navigation rail ---------------- */
  panelBox(10,10,184,430,{r:14,fill:lg(0,10,0,440,'rgba(14,21,34,.97)','rgba(9,14,23,.97)')});
  rr(22,26,18,3,1.5); cx.fillStyle=C.gold; cx.fill();
  goldText('Desi Fighter',22,46,20,'left');
  cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(22,56,160,1);
  const ny=62, nh=31, gap=3;
  items.forEach((it,i)=>{
    const y=ny+i*(nh+gap), on=false;
    rr(20,y,164,nh,7); cx.fillStyle='rgba(255,255,255,.032)'; cx.fill();
    rr(20.5,y+.5,163,nh-1,6.5); cx.strokeStyle='rgba(255,255,255,.05)'; cx.lineWidth=1; cx.stroke();
    const locked=it.n==='Locked';
    icoC(it.i,36,y+nh/2+1,19,locked?C.mute:(it.n==='Store'?C.gold:C.text),1.8);
    fitTxt(it.n,54,y+nh/2+5,92,14.5,locked?C.mute:C.text,'left',9);
    if((i===0&&dots.store)||(i===5&&dots.daily)||(i===6&&dots.skills)) dot(170,y+nh/2);
    const fn=()=>navRun(it);
    ui.push([20+OX,y,164,nh,fn]);
  });

  /* ---------------- top status bar ---------------- */
  panelBox(204,10,586,44,{r:12,fill:'rgba(11,17,28,.84)'});
  coin(225,32,10);
  cx.save(); cx.font='bold 19px '+FONT; cx.fillStyle=C.gold; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText(''+S.coins,241,38); cx.restore();
  /* divider */
  cx.fillStyle='rgba(255,255,255,.08)'; cx.fillRect(318,20,1,24);
  /* level + xp */
  badge(332,23,'LV '+lv,C.gold,'rgba(255,176,46,.12)','rgba(255,176,46,.35)');
  drawXPbar(386,28,110,lv);
  const xp=S.xp||0,x1=40*lv*lv;
  cx.save(); cx.font='bold 10.5px '+FONT; cx.fillStyle=C.mute; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText('XP '+xp+' / '+x1,386,45); cx.restore();
  /* profile (right) */
  const pc=SKN();
  face({col:pc.c,eye:'#9f9',lk:{h:pc.h,c:pc.lc,cp:pc.cp}},748,32,16);
  cx.save(); cx.textAlign='right'; cx.textBaseline='alphabetic';
  cx.font='bold 14px '+FONT; cx.fillStyle=C.text; cx.fillText(nmx?nmx(S.nm||'Shaheen'):(S.nm||'Shaheen'),726,31);
  cx.font='bold 11px '+FONT; cx.fillStyle=C.sub; cx.fillText(S.ti||'Newcomer',726,45);
  cx.restore();

  /* ---------------- continue card ---------------- */
  const hx=204,hy=66,hw=586,hh=108;
  panelBox(hx,hy,hw,hh,{r:14,fill:lg(hx,hy,hx+hw,hy+hh,'rgba(28,40,62,.96)','rgba(14,21,35,.97)',true),border:'#2f4668'});
  /* subtle gold accent on the left edge */
  cx.save(); rr(hx,hy,hw,hh,14); cx.clip(); cx.fillStyle=C.gold; cx.fillRect(hx,hy,4,hh); cx.restore();
  /* chapter number tile */
  rr(hx+20,hy+22,64,64,12); cx.fillStyle='rgba(255,176,46,.1)'; cx.fill();
  rr(hx+20.5,hy+22.5,63,63,11.5); cx.strokeStyle='rgba(255,176,46,.4)'; cx.lineWidth=1; cx.stroke();
  cx.save(); cx.textAlign='center'; cx.textBaseline='alphabetic';
  cx.font='bold 9.5px '+FONT; cx.fillStyle=C.gold; cx.fillText('CHAPTER',hx+52,hy+43);
  cx.font='800 30px '+TH.serif; cx.fillStyle=C.gold2; cx.fillText(('0'+(cur+1)).slice(-2),hx+52,hy+74);
  cx.restore();
  cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.font='bold 12px '+FONT; cx.fillStyle=C.sub;
  cx.fillText('CONTINUE YOUR JOURNEY',hx+98,hy+28);
  fitTxt(a.n,hx+98,hy+58,360,27,C.text,'left',16);
  fitTxt(a.s,hx+98,hy+80,360,13.5,C.sub,'left',10);
  cx.restore();
  /* progress chip */
  const ptxt=L(chapterProgress(cur,a));
  cx.save(); cx.font='bold 11.5px '+FONT;
  const pw=cx.measureText(ptxt).width+26;
  rr(hx+90,hy+87,pw,16,8); cx.fillStyle='rgba(59,156,255,.14)'; cx.fill();
  cx.fillStyle=C.blue; cx.textAlign='left'; cx.textBaseline='alphabetic'; cx.fillText(ptxt,hx+103,hy+99);
  cx.restore();
  /* CTA plate on the right of the card */
  const cbx=hx+hw-152,cby=hy+29,cbw=130,cbh=50;
  cx.save();
  cx.fillStyle='rgba(0,0,0,.35)'; rr(cbx,cby+3,cbw,cbh,10); cx.fill();
  rr(cbx,cby,cbw,cbh,10); cx.fillStyle=lg(0,cby,0,cby+cbh,'#ffcb52','#e08a1a'); cx.fill();
  cx.save(); rr(cbx,cby,cbw,cbh,10); cx.clip(); cx.fillStyle='rgba(255,255,255,.22)'; cx.fillRect(cbx,cby,cbw,cbh*.44); cx.restore();
  rr(cbx+.5,cby+.5,cbw-1,cbh-1,9.5); cx.strokeStyle='rgba(255,236,190,.7)'; cx.lineWidth=1; cx.stroke();
  cx.fillStyle='#1d1304'; cx.font='bold 19px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic';
  cx.fillText(L('Continue'),cbx+cbw/2-8,cby+32);
  cx.strokeStyle='#1d1304'; cx.lineWidth=2.6; cx.lineCap=cx.lineJoin='round';
  cx.beginPath(); cx.moveTo(cbx+cbw-30,cby+25); cx.lineTo(cbx+cbw-20,cby+25); cx.moveTo(cbx+cbw-24,cby+20); cx.lineTo(cbx+cbw-19,cby+25); cx.lineTo(cbx+cbw-24,cby+30); cx.stroke();
  cx.restore();
  ui.push([hx+OX,hy,hw,hh,()=>startAct(cur)]);

  /* ---------------- mode tiles ---------------- */
  function modeTile(x,y,w,h,ic,title,sub,fn,accent){
    panelBox(x,y,w,h,{r:13,fill:'rgba(13,20,32,.9)'});
    rr(x,y,w,h,13); cx.save(); rr(x,y,w,h,13); cx.clip(); cx.fillStyle=accent; cx.globalAlpha=.9; cx.fillRect(x,y,3,h); cx.restore();
    tile(x+16,y+(h-46)/2,46,ic,accent,'rgba(255,255,255,.04)',C.line2);
    cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
    fitTxt(title,x+76,y+h/2-3,w-104,18.5,C.text,'left',12);
    fitTxt(sub,x+76,y+h/2+16,w-104,12,C.sub,'left',9);
    cx.restore();
    /* chevron */
    cx.save(); cx.strokeStyle=C.mute; cx.lineWidth=2; cx.lineCap=cx.lineJoin='round';
    cx.beginPath(); cx.moveTo(x+w-24,y+h/2-6); cx.lineTo(x+w-18,y+h/2); cx.lineTo(x+w-24,y+h/2+6); cx.stroke(); cx.restore();
    ui.push([x+OX,y,w,h,fn]);
  }
  modeTile(204,186,286,92,'🗺','World Map','All 10 chapters of Bangladesh',()=>intro('Map',()=>{sc='map';mp=cur}),C.blue);
  modeTile(504,186,286,92,'🏆','Tournament','Win 10 matches per chapter',()=>intro('Tourney',()=>{tnA=cur;sc='tn'}),C.gold);

  /* ---------------- online bar ---------------- */
  const ox0=204,oy0=288,ow=586,oh=48;
  panelBox(ox0,oy0,ow,oh,{r:12,fill:lg(ox0,0,ox0+ow,0,'rgba(48,38,104,.92)','rgba(20,26,48,.94)',true),border:'#3d3c74'});
  tile(ox0+14,oy0+8,32,'🌐',C.violet,'rgba(143,123,245,.14)','rgba(143,123,245,.4)');
  cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
  fitTxt('Online Play',ox0+58,oy0+24,180,17.5,C.text,'left',12);
  fitTxt('Duel, co-op raid and survival with a friend',ox0+58,oy0+39,380,11.5,'rgba(214,210,255,.75)','left',9);
  cx.restore();
  badge(ox0+ow-92,oy0+16,'1-2 PLAYERS','#d6d2ff','rgba(143,123,245,.18)','rgba(143,123,245,.45)');
  ui.push([ox0+OX,oy0,ow,oh,()=>intro('Duel',netStart)]);

  /* ---------------- loadout strip ---------------- */
  const lx=204,ly=344,lw=586,lh=72;
  panelBox(lx,ly,lw,lh,{r:12,fill:'rgba(11,17,28,.85)'});
  const gear=[
    ['Sword',best('w')[0]||'fists','⚔️'],
    ['Armor',best('a')[0]||'none','🛡️'],
    ['Ranged',S.un>1?(best('r')[0]||'none'):'locked','🎯'],
    ['Magic',S.un>2?(best('m')[0]||'none'):'locked','🔮'],
    ['Costume',best('k')[0]||'default','🥋']
  ];
  gear.forEach((g,i)=>{
    const gx=lx+14+i*116;
    if(i) { cx.fillStyle='rgba(255,255,255,.06)'; cx.fillRect(gx-8,ly+14,1,lh-28); }
    icoC(g[2],gx+9,ly+24,15,C.gold,1.7);
    cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.font='bold 9.5px '+FONT; cx.fillStyle=C.mute; cx.fillText(L(g[0]).toUpperCase(),gx+22,ly+27);
    fitTxt(g[1],gx,ly+49,104,14,C.text,'left',9);
    cx.restore();
  });

  /* ---------------- footer (save warning / tip) ---------------- */
  if(!STOK&&!STI&&T>150){
    const s=L('⚠ Progress may not save here: tap for Save code');
    cx.save(); cx.font='bold 12px '+FONT; const w=cx.measureText(s).width+22;
    rr(204+ (586-w)/2,421,w,22,11); cx.fillStyle='rgba(255,138,58,.16)'; cx.fill();
    rr(204+(586-w)/2+.5,421.5,w-1,21,10.5); cx.strokeStyle='rgba(255,176,46,.5)'; cx.lineWidth=1; cx.stroke();
    cx.fillStyle=C.gold; cx.textAlign='center'; cx.textBaseline='alphabetic'; cx.fillText(s,204+586/2,436);
    cx.restore();
    ui.push([204+OX,419,586,26,openCode]);
  } else {
    const s=L(T<LKM?'Boss Rush opens after you clear all 10 chapters':'Tip: Settings > Save code keeps a backup of your progress');
    fitTxt(s,204+293,436,560,11.5,T<LKM?C.gold:C.mute,'center',9);
  }
  cx.restore();
};

function hubPortrait(){
  const cur=Math.min(S.un-1,A.length-1),a=A[cur];
  port(cur,()=>{
    const items=navList(cur),dots=navDots(),lv=LVL();
    /* top bar */
    panelBox(10,10,430,46,{r:12,fill:'rgba(10,16,27,.88)'});
    coin(31,33,10);
    cx.save(); cx.font='bold 19px '+FONT; cx.fillStyle=C.gold; cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.fillText(''+S.coins,47,39); cx.restore();
    cx.fillStyle='rgba(255,255,255,.08)'; cx.fillRect(122,21,1,24);
    badge(134,24,'LV '+lv,C.gold,'rgba(255,176,46,.12)','rgba(255,176,46,.35)');
    drawXPbar(190,29,110,lv);
    cx.save(); cx.textAlign='right'; cx.textBaseline='alphabetic';
    cx.font='bold 13.5px '+FONT; cx.fillStyle=C.text; cx.fillText(S.nm||'Shaheen',428,31);
    cx.font='bold 10.5px '+FONT; cx.fillStyle=C.sub; cx.fillText(S.ti||'Newcomer',428,44);
    cx.restore();

    /* continue card */
    const hy=68,hh=92;
    panelBox(10,hy,430,hh,{r:14,fill:lg(10,hy,440,hy+hh,'rgba(28,40,62,.96)','rgba(14,21,35,.97)',true),border:'#2f4668'});
    cx.save(); rr(10,hy,430,hh,14); cx.clip(); cx.fillStyle=C.gold; cx.fillRect(10,hy,4,hh); cx.restore();
    rr(26,hy+17,58,58,11); cx.fillStyle='rgba(255,176,46,.1)'; cx.fill();
    rr(26.5,hy+17.5,57,57,10.5); cx.strokeStyle='rgba(255,176,46,.4)'; cx.lineWidth=1; cx.stroke();
    cx.save(); cx.textAlign='center'; cx.textBaseline='alphabetic';
    cx.font='bold 8.5px '+FONT; cx.fillStyle=C.gold; cx.fillText('CHAPTER',55,hy+36);
    cx.font='800 27px '+TH.serif; cx.fillStyle=C.gold2; cx.fillText(('0'+(cur+1)).slice(-2),55,hy+64);
    cx.restore();
    cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.font='bold 10.5px '+FONT; cx.fillStyle=C.sub; cx.fillText('CONTINUE YOUR JOURNEY',96,hy+26);
    fitTxt(a.n,96,hy+52,262,23,C.text,'left',14);
    const ptxt=L(chapterProgress(cur,a));
    cx.font='bold 12px '+FONT; cx.fillStyle=C.blue; cx.fillText(ptxt,96,hy+73);
    cx.restore();
    /* arrow disc */
    cx.save(); cx.fillStyle='rgba(255,176,46,.14)'; cx.beginPath(); cx.arc(404,hy+hh/2,19,0,TAU); cx.fill();
    cx.strokeStyle=C.gold; cx.lineWidth=2.4; cx.lineCap=cx.lineJoin='round';
    cx.beginPath(); cx.moveTo(398,hy+hh/2-6); cx.lineTo(405,hy+hh/2); cx.lineTo(398,hy+hh/2+6); cx.stroke(); cx.restore();
    ui.push([10,hy,430,hh,()=>startAct(cur)]);

    /* mode tiles */
    function pTile(x,y,w,h,ic,title,fn,accent){
      panelBox(x,y,w,h,{r:12,fill:'rgba(13,20,32,.92)'});
      tile(x+12,y+(h-38)/2,38,ic,accent,'rgba(255,255,255,.04)',C.line2);
      fitTxt(title,x+60,y+h/2+5,w-70,16,C.text,'left',10);
      ui.push([x,y,w,h,fn]);
    }
    pTile(10,170,211,60,'🗺','World Map',()=>intro('Map',()=>{sc='map';mp=cur}),C.blue);
    pTile(229,170,211,60,'🏆','Tournament',()=>intro('Tourney',()=>{tnA=cur;sc='tn'}),C.gold);

    /* online */
    panelBox(10,238,430,44,{r:12,fill:lg(10,0,440,0,'rgba(48,38,104,.92)','rgba(20,26,48,.94)',true),border:'#3d3c74'});
    tile(22,247,26,'🌐',C.violet,'rgba(143,123,245,.14)','rgba(143,123,245,.4)');
    fitTxt('Online Play',58,260,160,16,C.text,'left',11);
    fitTxt('Duel, raid & survival with a friend',58,273,300,10.5,'rgba(214,210,255,.75)','left',8);
    badge(360,252,'1-2 PLAYERS','#d6d2ff','rgba(143,123,245,.18)','rgba(143,123,245,.45)');
    ui.push([10,238,430,44,()=>intro('Duel',netStart)]);

    /* loadout */
    panelBox(10,290,430,82,{r:12,fill:'rgba(11,17,28,.86)'});
    const gear=[
      ['Sword',best('w')[0]||'fists'],['Armor',best('a')[0]||'none'],['Ranged',S.un>1?(best('r')[0]||'none'):'locked'],
      ['Magic',S.un>2?(best('m')[0]||'none'):'locked'],['Costume',best('k')[0]||'default'],['Title',S.ti||'Newcomer']
    ];
    gear.forEach((g,i)=>{
      const gx=24+(i%3)*138,gy=290+18+((i/3)|0)*34;
      cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
      cx.font='bold 9px '+FONT; cx.fillStyle=C.mute; cx.fillText(L(g[0]).toUpperCase(),gx,gy);
      fitTxt(g[1],gx,gy+15,126,13,C.text,'left',8);
      cx.restore();
    });

    /* hero showcase */
    const ky=382, kh=Math.max(118,PH-206-ky);
    panelBox(10,ky,430,kh,{r:14,fill:lg(10,ky,440,ky+kh,'rgba(18,27,44,.93)','rgba(10,15,26,.94)',true)});
    const skn=SKN();
    let hm=null;
    try{ hm=mk(0,{col:skn.c,eye:'#9f9',lk:{h:skn.h,c:skn.lc,s:1,cp:skn.cp}}); }catch(e){}
    const hg=cx.createRadialGradient(56,ky+54,4,56,ky+54,46); hg.addColorStop(0,'rgba(255,176,46,.22)'); hg.addColorStop(1,'rgba(255,176,46,0)');
    cx.fillStyle=hg; cx.beginPath(); cx.arc(56,ky+54,46,0,TAU); cx.fill();
    if(hm) face(hm,56,ky+56,36);
    cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.font='bold 21px '+FONT; cx.fillStyle=C.text;
    let hnm=S.nm||'Shaheen'; if(cx.measureText(hnm).width>250) hnm=hnm.slice(0,11)+'…';
    cx.fillText(hnm,108,ky+44);
    cx.restore();
    fitTxt('★ '+(S.ti||'Newcomer'),108,ky+64,240,12.5,'#ffd98a','left',9);
    badge(108,ky+74,'LEVEL '+lv,C.gold,'rgba(255,176,46,.12)','rgba(255,176,46,.35)');
    drawXPbar(190,ky+80,214,lv);
    const stt=[['CHAPTERS',(S.cl||[]).filter(x=>x).length+' / '+A.length],['ENEMIES',(''+(S.st.k|0))],['BEST COMBO',(S.st.c|0)+' hits'],['SURVIVAL',(S.sb|0)+' waves']];
    stt.forEach((s,i)=>{
      const sx=24+(i%2)*205, sy=ky+106+((i/2)|0)*52;
      rr(sx,sy,195,46,9); cx.fillStyle='rgba(255,255,255,.04)'; cx.fill();
      rr(sx+.5,sy+.5,194,45,8.5); cx.strokeStyle='rgba(255,255,255,.07)'; cx.lineWidth=1; cx.stroke();
      cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
      cx.font='bold 8.5px '+FONT; cx.fillStyle=C.mute; cx.fillText(s[0],sx+12,sy+17);
      cx.font='bold 16px '+FONT; cx.fillStyle=C.text; cx.fillText(s[1],sx+12,sy+36);
      cx.restore();
    });
    const ty0=ky+214, tav=kh-228;
    if(tav>=44){
      rr(24,ty0,406,tav,10); cx.fillStyle='rgba(255,176,46,.055)'; cx.fill();
      rr(24.5,ty0+.5,405,tav-1,9.5); cx.strokeStyle='rgba(255,176,46,.22)'; cx.lineWidth=1; cx.stroke();
      tile(34,ty0+10,26,'💬',C.gold,'rgba(255,176,46,.10)','rgba(255,176,46,.3)');
      fitTxt('DADU’S TIP',68,ty0+26,240,9,C.gold,'left',8);
      fitPara(hint(),68,ty0+33,350,tav-42,12,C.sub,9,'left',1.35);
    }

    /* footer tip / save warning just above the nav grid */
    const fy=PH-200;
    if(!STOK&&!STI&&T>150){
      const s=L('⚠ Progress may not save: tap for Save code');
      cx.save(); cx.font='bold 12px '+FONT; const w=cx.measureText(s).width+24;
      rr(225-w/2,fy-16,w,24,12); cx.fillStyle='rgba(255,138,58,.16)'; cx.fill();
      rr(225-w/2+.5,fy-15.5,w-1,23,11.5); cx.strokeStyle='rgba(255,176,46,.5)'; cx.lineWidth=1; cx.stroke();
      cx.fillStyle=C.gold; cx.textAlign='center'; cx.textBaseline='alphabetic'; cx.fillText(s,225,fy);
      cx.restore();
      ui.push([14,fy-18,422,28,openCode]);
    } else {
      fitTxt(T<LKM?'Clear all 10 chapters to open Boss Rush':'Tip: Settings > Save code keeps a backup of your progress',225,fy,400,11.5,T<LKM?C.gold:C.mute,'center',8);
    }

    /* nav grid: 6 columns x 2 rows anchored to the bottom */
    const rowsY=[PH-172,PH-96],tw=64,th=72;
    items.forEach((it,i)=>{
      const x=14+(i%6)*70, y=rowsY[(i/6)|0];
      const locked=it.n==='Locked';
      rr(x,y,tw,th,10); cx.fillStyle='rgba(12,18,29,.9)'; cx.fill();
      rr(x+.5,y+.5,tw-1,th-1,9.5); cx.strokeStyle='rgba(255,255,255,.08)'; cx.lineWidth=1; cx.stroke();
      tile(x+(tw-32)/2,y+9,32,it.i,locked?C.mute:(it.n==='Store'?C.gold:C.text),'rgba(255,255,255,.035)',C.line2);
      fitTxt(it.n,x+tw/2,y+th-11,tw-8,10.5,locked?C.mute:C.text,'center',7.5);
      if((i===0&&dots.store)||(i===5&&dots.daily)||(i===6&&dots.skills)) dot(x+tw-9,y+10,4.5);
      const fn=()=>navRun(it);
      ui.push([x,y,tw,th,fn]);
    });
  });
}

/* ================================================================== */
/*  STORE                                                              */
/* ================================================================== */
const CATS=[['w','Swords','⚔️'],['r','Ranged','🎯'],['a','Armor','🛡️'],['m','Magic','🔮'],['k','Costumes','🥋'],['p','Pets','🐾']];

function buyItem(it,tab,eq){
  const fn=()=>{
    S.coins-=it[3]; S.own.push(it[0]); S.eq[tab]=it[0]; save();
    if(!S.tut){
      S.tut=1; save();
      talk([
        ['Dadu','Your first purchase! Anything you buy is equipped automatically.'],
        ['Dadu','Open the Store any time. Pick an act at the top, then Swords, Ranged, Armor or Magic.'],
        ['Dadu','Tap Equip or Unequip to choose what you fight with. A red dot on the Store icon means you can afford something new.'],
        ['Dadu','Swords add melee damage and armor adds max HP. Ranged (from act 2) and Magic (from act 3) have their own buttons and cooldowns. Every item you own can be upgraded 3 times.']
      ],Math.min(S.un-1,5),()=>{sc='shop'});
    }
  };
  return fn;
}

dShop=function(){
  if(!ap) ap=Math.min(S.un,A.length);
  bg(0); OX=(W-800)/2;
  cx.save(); cx.translate(OX,0);
  /* gentle scrim so the shop stays readable while the scene remains visible */
  const sc=cx.createLinearGradient(0,0,0,H);
  sc.addColorStop(0,'rgba(7,11,18,.56)'); sc.addColorStop(.55,'rgba(7,11,18,.34)'); sc.addColorStop(1,'rgba(7,11,18,.62)');
  cx.fillStyle=sc; cx.fillRect(0,0,800,H);
  const ar=UM(best('a'),0);

  /* ---------- header ---------- */
  cx.save(); rr(18,23,4,22,2); cx.fillStyle=C.gold; cx.fill(); cx.restore();
  fitTxt('Store',32,43,100,25,C.text,'left',16);
  coin(136,32,10);
  cx.save(); cx.font='bold 19px '+FONT; cx.fillStyle=C.gold; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText(''+S.coins,152,39); cx.restore();
  cx.fillStyle='rgba(255,255,255,.08)'; cx.fillRect(244,22,1,22);
  cx.save(); cx.font='bold 12.5px '+FONT; cx.fillStyle=C.sub; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText('Max HP '+Math.round((200+ar*2)*(1+.06*SK(0))),258,38); cx.restore();
  btn(688,14,90,34,'Back',hub,'neutral',15);

  /* ---------- category tabs ---------- */
  const tw0=119, tgap=6, tx0=18, ty=58, th=36;
  CATS.forEach((t,i)=>{
    const x=tx0+i*(tw0+tgap), sel=tab===t[0];
    cx.save();
    rr(x,ty,tw0,th,9);
    cx.fillStyle=sel?lg(0,ty,0,ty+th,'rgba(68,50,18,.96)','rgba(40,29,12,.96)'):'rgba(255,255,255,.035)';
    cx.fill();
    rr(x+.5,ty+.5,tw0-1,th-1,8.5);
    cx.strokeStyle=sel?'#ffb02e':'rgba(255,255,255,.08)'; cx.lineWidth=sel?1.4:1; cx.stroke();
    if(sel){ rr(x+18,ty+th-3,tw0-36,3,1.5); cx.fillStyle=C.gold; cx.fill(); }
    cx.restore();
    icoC(t[2],x+25,ty+th/2,17,sel?C.gold:t[0]===tab?C.gold:C.sub,1.8);
    fitTxt(t[1],x+42,ty+th/2+5,tw0-48,14,sel?'#ffe6ad':C.sub,'left',10);
    ui.push([x+OX,ty,tw0,th,()=>{tab=t[0]}]);
  });

  /* ---------- act tabs ---------- */
  for(let i=1;i<=A.length;i++){
    const x=18+(i-1)*68, y=104, w=64, h=25, sel=ap===i, lk=S.un<i;
    cx.save();
    rr(x,y,w,h,7);
    cx.fillStyle=sel?lg(0,y,0,y+h,'#2f83ef','#1b58b6'):(lk?'rgba(255,255,255,.02)':'rgba(255,255,255,.05)');
    cx.fill();
    rr(x+.5,y+.5,w-1,h-1,6.5); cx.strokeStyle=sel?'#7db9ff':(lk?'rgba(255,255,255,.05)':'rgba(255,255,255,.1)'); cx.lineWidth=1; cx.stroke();
    cx.font='bold 13px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic';
    cx.fillStyle=sel?'#ffffff':(lk?C.mute:C.sub);
    cx.fillText('A'+i,x+w/2,y+17);
    cx.restore();
    ui.push([x+OX,y,w,h,()=>{ap=i}]);
  }
  const actName=A[ap-1]?A[ap-1].n:'';
  fitTxt(actName,782,122,260,13,C.sub,'right',10);

  /* ---------- item cards ---------- */
  const list=IT.filter(i=>i[1]==tab&&i[4]==ap);
  if(!list.length){
    panelBox(18,150,764,130,{r:12,fill:'rgba(12,18,29,.8)'});
    fitTxt('Nothing for sale here in this act.',400,222,500,16,C.sub,'center',11);
  }
  list.forEach((it,i)=>{
    const cw=380,ch=128,x=18+(i%2)*386,y=142+((i/2)|0)*134;
    const own=S.own.includes(it[0]),eq=best(tab)[0]==it[0];
    const lk=S.un<it[4]||(it[1]=='r'&&S.un<2)||(it[1]=='m'&&S.un<3);
    const no=own||lk||S.coins<it[3];
    const upg=own&&tab!='k'&&tab!='p';
    /* card */
    cx.save();
    cx.fillStyle='rgba(0,0,0,.35)'; rr(x,y+3,cw,ch,12); cx.fill();
    rr(x,y,cw,ch,12);
    cx.fillStyle=lk?lg(0,y,0,y+ch,'rgba(15,21,32,.9)','rgba(10,15,24,.92)'):lg(0,y,0,y+ch,'rgba(20,29,45,.95)','rgba(11,17,28,.96)');
    cx.fill();
    rr(x+.5,y+.5,cw-1,ch-1,11.5);
    cx.strokeStyle=eq?'#ffb02e':own?'rgba(53,201,125,.5)':lk?'#1c2739':C.line2;
    cx.lineWidth=eq?1.5:1; cx.stroke();
    if(eq){
      cx.save(); rr(x,y,cw,ch,12); cx.clip();
      cx.fillStyle='rgba(255,176,46,.06)'; cx.fillRect(x,y,cw,ch); cx.restore();
    }
    cx.restore();
    /* icon tile */
    const ts=62;
    rr(x+12,y+12,ts,ts,11); cx.fillStyle='rgba(255,255,255,.045)'; cx.fill();
    rr(x+12.5,y+12.5,ts-1,ts-1,10.5); cx.strokeStyle=lk?'rgba(255,255,255,.05)':C.line2; cx.lineWidth=1; cx.stroke();
    cx.save(); if(lk) cx.globalAlpha=.4; else if(eq) cx.globalAlpha=1;
    wicon(it,x+12+ts/2,y+12+ts/2,1.0); cx.restore();
    if(eq){
      cx.fillStyle=C.gold; cx.beginPath(); cx.arc(x+12+ts-4,y+12+4,5.5,0,TAU); cx.fill();
      cx.strokeStyle='#1c1305'; cx.lineWidth=1.6; cx.lineCap=cx.lineJoin='round';
      cx.beginPath(); cx.moveTo(x+12+ts-6.6,y+16.2); cx.lineTo(x+12+ts-4.4,y+18.4); cx.lineTo(x+12+ts-1.2,y+14.2); cx.stroke();
    }
    /* text block */
    const tx=x+86;
    fitTxt(it[0],tx,y+27,250,17,lk?C.mute:C.text,'left',11);
    fitTxt(it[6],tx,y+44,250,12,lk?'rgba(108,124,147,.7)':C.sub,'left',9);
    const stat=tab=='a'?'+'+UM(it,0)*2+' max HP':
      tab=='w'?'+'+Math.round(it[2]*(1+.33*UP(it[0])))+' melee damage':
      tab=='r'?'Shot damage '+UM(it,12):
      tab=='k'?'Costume · '+(it[9]?'hat, scarf & cape':'hat & scarf'):
      tab=='p'?plt(it[0])+' · '+((PT[it[0]]||{}).t||'fights beside you'):
      'Magic damage '+UM(it,30);
    fitTxt(stat+(UP(it[0])?'  ·  upgrade '+UP(it[0])+'/3':''),tx,y+62,280,12.5,eq?C.green:(lk?C.mute:C.blue),'left',8.5);
    /* small secondary line */
    if(tab=='p'&&RPK[it[0]]){
      fitTxt((eq?'equipped · ':'')+'Raid: '+RPK[it[0]][2],tx,y+79,280,11.5,eq?C.green:C.sub,'left',8);
    } else if(upg){
      const lv=UP(it[0]);
      for(let q=0;q<3;q++){
        rr(tx+q*17,y+74,13,4,2); cx.fillStyle=q<lv?C.gold:'rgba(255,255,255,.12)'; cx.fill();
      }
      fitTxt('LV '+lv+'/3',tx+58,y+79,60,10.5,C.mute,'left',8);
    } else if(eq){
      fitTxt('equipped',tx,y+79,120,11.5,C.green,'left',8);
    }
    /* badges */
    const lv=UP(it[0]);
    if(eq){
      const lab='EQUIPPED'; cx.save(); cx.font='bold 9px '+FONT; const bw0=cx.measureText(lab).width+16; cx.restore();
      badge(x+cw-12-bw0,y+10,lab,'#1c1305','#ffb02e',null);
    } else if(lk){
      const unlock=Math.max(it[4],it[1]=='r'?2:it[1]=='m'?3:1);
      const lab='LOCKED · ACT '+unlock; cx.save(); cx.font='bold 9px '+FONT; const bw0=cx.measureText(lab).width+16; cx.restore();
      badge(x+cw-12-bw0,y+10,lab,C.mute,'rgba(255,255,255,.05)','#26354c');
    } else if(own){
      const lab='OWNED'; cx.save(); cx.font='bold 9px '+FONT; const bw0=cx.measureText(lab).width+16; cx.restore();
      badge(x+cw-12-bw0,y+10,lab,'#8ff0c0','rgba(53,201,125,.12)','rgba(53,201,125,.4)');
    }
    /* actions */
    const ay=y+92,ah=29,ax=tx;
    if(upg){
      const ml=own?(eq?'Unequip':'Equip'):lk?'Unlock Act '+Math.max(it[4],it[1]=='r'?2:it[1]=='m'?3:1):'Buy '+it[3]+' ৳';
      const mfn=own?()=>{S.eq[tab]=eq?null:it[0];save();}:(no?null:buyItem(it,tab,eq));
      btn(ax,ay,112,ah,ml,mfn,own?(eq?'neutral':'blue'):(no?'neutral':'amber'),13);
      const cs2=Math.max(it[3],40);
      const ul=lv>=3?'Max upgrade 3/3':'Upgrade '+(lv+1)+'/3 · '+cs2+' ৳';
      const ufn=lv>=3||S.coins<cs2?null:()=>{S.coins-=cs2;S.up[it[0]]=lv+1;save()};
      btn(ax+118,ay,150,ah,ul,ufn,lv>=3?'green':S.coins<cs2?'neutral':'amber',12);
    } else {
      const ml=own?(eq?'Unequip':'Equip'):lk?'Unlock Act '+Math.max(it[4],it[1]=='r'?2:it[1]=='m'?3:1):'Buy '+it[3]+' ৳';
      const mfn=own?()=>{S.eq[tab]=eq?null:it[0];save();}:(no?null:buyItem(it,tab,eq));
      btn(ax,ay,tab=='k'||tab=='p'?146:176,ah,ml,mfn,own?(eq?'neutral':'blue'):(no?'neutral':'amber'),13);
    }
  });

  /* ---------- bottom bar ---------- */
  panelBox(18,402,764,38,{r:10,fill:'rgba(9,14,24,.9)'});
  fitTxt('Equipped:  '+(best('w')[0]||'fists')+'  ·  '+(best('r')[0]||'no ranged')+'  ·  '+(best('m')[0]||'no magic')+'  ·  '+(best('a')[0]||'no armor'),
    32,426,498,12,C.sub,'left',8);
  if(S.wl){ cx.save(); cx.translate(584,421); cx.scale(.5,.5); look(S.wl); cx.restore(); }
  btn(626,408,144,26,'Look: '+LOOKS[S.wl||0],()=>{S.wl=((S.wl||0)+1)%LOOKS.length;save()},'neutral',12);
  cx.restore();
};

/* ================================================================== */
/*  Shared widgets for secondary screens                               */
/* ================================================================== */
function headerTitle(title,maxW){
  let sz=24; const s=L(title);
  cx.save(); cx.font='bold '+sz+'px '+FONT;
  let w=cx.measureText(s).width;
  if(maxW>0&&w>maxW){ sz=Math.max(15,sz*maxW/w); cx.font='bold '+sz+'px '+FONT; w=cx.measureText(s).width; }
  cx.fillStyle=C.text; cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.fillText(s,44,43); cx.restore(); return w;
}
function begin(title,backFn,opt){
  opt=opt||{};
  bg(opt.bg==null?0:opt.bg); OX=(W-800)/2;
  const g=cx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'rgba(6,10,17,'+(opt.a0==null?.5:opt.a0)+')');
  g.addColorStop(1,'rgba(6,10,17,'+(opt.a1==null?.8:opt.a1)+')');
  cx.fillStyle=g; cx.fillRect(0,0,W,H);
  cx.save(); cx.translate(OX,0);
  panelBox(14,8,772,434,{r:16,fill:lg(0,8,0,442,'rgba(13,19,32,.955)','rgba(8,12,21,.97)')});
  rr(31,26,4,21,2); cx.fillStyle=C.gold; cx.fill();
  const tw=headerTitle(title,opt.tw||360);
  if(opt.coins!=null){
    const cx0=44+tw+16, s=''+opt.coins;
    cx.save(); cx.font='bold 18px '+FONT; const sw=cx.measureText(s).width;
    rr(cx0,20,sw+46,29,14.5); cx.fillStyle='rgba(255,176,46,.09)'; cx.fill();
    rr(cx0+.5,20.5,sw+45,28,14); cx.strokeStyle='rgba(255,176,46,.34)'; cx.lineWidth=1; cx.stroke();
    coin(cx0+18,34.5,9);
    cx.fillStyle=C.gold; cx.textAlign='left'; cx.textBaseline='alphabetic'; cx.fillText(s,cx0+33,41);
    cx.restore();
  }
  cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(30,60,740,1);
  if(opt.back!==false) btn(684,16,86,34,'Back',backFn||null,'neutral',15);
}
function paraLines(s,sz,w){
  s=L(s); const out=[];
  cx.save(); cx.font='600 '+sz+'px '+FONT;
  for(const raw of String(s).split('\n')){
    const words=raw.split(/\s+/); let cur='';
    for(const wd of words){
      if(!wd) continue;
      const t=cur?cur+' '+wd:wd;
      if(cx.measureText(t).width>w&&cur){ out.push(cur); cur=wd; }
      else cur=t;
    }
    out.push(cur);
  }
  cx.restore(); return out;
}
function para(s,x,y,w,lh,sz,col,min,al){
  let f=sz, lines=paraLines(s,f,w);
  if(min&&lines.length>1){
    while(f>min&&lines.some(ln=>{cx.save(); cx.font='600 '+f+'px '+FONT; const o=cx.measureText(ln).width>w; cx.restore(); return o;})){ f-=.5; lines=paraLines(s,f,w); }
  }
  cx.save(); cx.font='600 '+f+'px '+FONT; cx.fillStyle=col||C.text; cx.textAlign=al||'left'; cx.textBaseline='alphabetic';
  lines.forEach((ln,i)=>cx.fillText(ln,al==='center'?x+w/2:x,y+i*lh));
  cx.restore(); return lines.length*lh;
}
function fitPara(s,x,y,w,h,sz,col,min,al,lhR){
  let f=sz, lines=paraLines(s,f,w); const k=lhR||1.36;
  while(f>(min||9)&&lines.length*f*k>h){ f-=.5; lines=paraLines(s,f,w); }
  const lh=f*k;
  const total=lines.length*lh;
  const y0=y+Math.max(0,(h-total)/2)+f*.92;
  cx.save(); cx.font='600 '+f+'px '+FONT; cx.fillStyle=col||C.text; cx.textAlign=al||'left'; cx.textBaseline='alphabetic';
  lines.forEach((ln,i)=>cx.fillText(ln,al==='center'?x+w/2:x,y0+i*lh));
  cx.restore(); return {lines:lines.length,size:f,h:total};
}
function softBtn(x,y,w,h,label,fn,tone,fs,strong){
  fs=fs||14;
  if(strong){ return btn(x,y,w,h,label,fn,tone==='gold'?'amber':tone,fs); }
  const TON={ red:['rgba(239,91,91,.13)','rgba(239,91,91,.5)','#ffb4b4'], green:['rgba(53,201,125,.12)','rgba(53,201,125,.48)','#9ff0c6'],
    gold:['rgba(255,176,46,.11)','rgba(255,176,46,.48)','#ffd98a'], neutral:['rgba(255,255,255,.055)','rgba(255,255,255,.15)','#dfe7f2'],
    blue:['rgba(59,156,255,.12)','rgba(59,156,255,.48)','#a9d3ff'], violet:['rgba(143,123,245,.13)','rgba(143,123,245,.48)','#cfc4ff'] };
  const t=TON[tone]||TON.neutral, r=Math.min(8,h*.3);
  cx.save();
  if(fn){ cx.fillStyle='rgba(0,0,0,.28)'; rr(x,y+2,w,h,r); cx.fill(); }
  rr(x,y,w,h,r); cx.fillStyle=fn?t[0]:'rgba(255,255,255,.025)'; cx.fill();
  rr(x+.5,y+.5,w-1,h-1,Math.max(1,r-.5)); cx.strokeStyle=fn?t[1]:'rgba(255,255,255,.07)'; cx.lineWidth=1; cx.stroke();
  let f2=fs; const lbl=L(label);
  cx.font='bold '+f2+'px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic';
  const tw=cx.measureText(lbl).width;
  if(tw>w-12){ f2=Math.max(8,fs*(w-12)/tw); cx.font='bold '+f2+'px '+FONT; }
  cx.fillStyle=fn?t[2]:C.mute; cx.fillText(lbl,x+w/2,y+h/2+f2*.35);
  cx.restore();
  ui.push([x+OX,y,w,h,fn||null]);
}
function switchUI(x,y,on,fn){
  const w=42,h=22;
  cx.save();
  rr(x,y,w,h,11); cx.fillStyle=on?lg(0,y,0,y+h,'#3fd68a','#1f9a63'):'rgba(255,255,255,.09)'; cx.fill();
  rr(x+.5,y+.5,w-1,h-1,10.5); cx.strokeStyle=on?'rgba(150,245,196,.6)':'rgba(255,255,255,.16)'; cx.lineWidth=1; cx.stroke();
  cx.fillStyle='#fff'; cx.beginPath(); cx.arc(on?x+w-11:x+11,y+h/2,7.5,0,TAU); cx.fill();
  cx.restore();
  ui.push([x-11+OX,y-9,w+22,h+18,fn]);
}
function sectionCap(x,y,w,label,col){
  cx.save(); cx.font='bold 10px '+FONT; cx.fillStyle=col||C.gold; cx.textAlign='left'; cx.textBaseline='alphabetic';
  try{ cx.letterSpacing='1.2px'; }catch(e){}
  cx.fillText(L(label).toUpperCase(),x,y);
  try{ cx.letterSpacing='0px'; }catch(e){}
  cx.restore();
  cx.fillStyle='rgba(255,255,255,.06)'; cx.fillRect(x,y+7,w,1);
}
function valBar(x,y,w,h,p,c1,c2){
  rr(x,y,w,h,h/2); cx.fillStyle='rgba(255,255,255,.09)'; cx.fill();
  p=Math.max(0,Math.min(1,p));
  if(p>0){ rr(x,y,Math.max(h,w*p),h,h/2); cx.fillStyle=c2?lg(x,0,x+w,0,c1,c2,true):c1; cx.fill(); }
}

/* ================================================================== */
/*  SETTINGS                                                           */
/* ================================================================== */
const bossVoiceFn=()=>{vox=(vox+1)%3;S.vx=vox;save();if(vox)speak('আমি ছায়া নবাব! এই দেশের প্রতিটা ছায়া আমার!','Shadow Nawab');else try{SY&&SY.cancel()}catch(e){}};
const GFX_LABELS=['Lowest','Low','Medium','High','Cinematic'];
let dSetScroll=0,dSetDrag=null;
const DS_TRACK_Y=84,DS_TRACK_H=356,DS_CONTENT_BOTTOM=520,DS_MAX=Math.max(0,DS_CONTENT_BOTTOM-440);
function dsPoint(e){const r=c.getBoundingClientRect(),k=Math.min(r.width/W,r.height/H);return[(e.clientX-r.left-(r.width-W*k)/2)/k,(e.clientY-r.top-(r.height-H*k)/2)/k]}
function dsThumb(){const contentH=DS_CONTENT_BOTTOM-84,thumbH=Math.max(24,DS_TRACK_H*DS_TRACK_H/contentH),maxT=Math.max(1,DS_TRACK_H-thumbH);return{thumbH,maxT}}
window.addEventListener('pointerdown',e=>{
  if(sc!=='set')return;
  const p=dsPoint(e),hit=(x,y)=>{for(let i=ui.length-1;i>=0;i--){const b=ui[i];if(x>=b[0]&&x<=b[0]+b[2]&&y>=b[1]&&y<=b[1]+b[3])return true}return false};
  if(hit(p[0],p[1]))return;
  if(p[0]>=OX+394&&p[0]<=OX+412&&p[1]>=DS_TRACK_Y&&p[1]<=DS_TRACK_Y+DS_TRACK_H){
    dSetDrag={id:e.pointerId,mode:'bar',y0:p[1],scroll0:dSetScroll};
    e.preventDefault();return;
  }
  dSetDrag={id:e.pointerId,mode:'bg',y0:p[1],scroll0:dSetScroll};
  e.preventDefault();
},true);
window.addEventListener('pointermove',e=>{
  if(!dSetDrag||dSetDrag.id!==e.pointerId)return;
  const p=dsPoint(e);
  if(dSetDrag.mode=='bar'){
    const info=dsThumb();
    dSetScroll=Math.max(0,Math.min(DS_MAX,Math.round((p[1]-DS_TRACK_Y)/info.maxT*DS_MAX)));
  }else dSetScroll=Math.max(0,Math.min(DS_MAX,dSetDrag.scroll0+(dSetDrag.y0-p[1])));
});
const dsEnd=e=>{if(dSetDrag&&dSetDrag.id===e.pointerId)dSetDrag=null};
window.addEventListener('pointerup',dsEnd);
window.addEventListener('pointercancel',dsEnd);
let dSetActive=false;
function dSetWatch(){if(sc!=='set')dSetActive=false;requestAnimationFrame(dSetWatch)}
requestAnimationFrame(dSetWatch);
dSet=function(){
  if(!dSetActive)dSetScroll=0;
  dSetActive=true;
  begin('Settings',()=>{rc=0;dSetScroll=0;hub()});
  dSetScroll=Math.max(0,Math.min(dSetScroll,DS_MAX));
  const LX=30,LW=366,RX=410,RW=360;
  cx.save(); cx.beginPath(); cx.rect(20,64,760,376); cx.clip();
  function row(y,label,sub,fn,ctrl){
    const h=34,yy=y-dSetScroll;
    rr(LX,yy,LW,h,8); cx.fillStyle='rgba(255,255,255,.035)'; cx.fill();
    rr(LX+.5,yy+.5,LW-1,h-1,7.5); cx.strokeStyle='rgba(255,255,255,.06)'; cx.lineWidth=1; cx.stroke();
    cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.font='bold 14px '+FONT; cx.fillStyle=C.text; cx.fillText(L(label),LX+14,sub?yy+16:yy+22);
    if(sub){ cx.font='600 10.5px '+FONT; cx.fillStyle=C.mute; cx.fillText(L(sub),LX+14,yy+29); }
    cx.restore();
    ui.push([LX+OX,yy,LW,h,fn]);
    if(ctrl) ctrl(yy,h);
  }
  function gfxRow(y){
    const h=56,yy=y-dSetScroll;
    rr(LX,yy,LW,h,8); cx.fillStyle='rgba(255,255,255,.035)'; cx.fill();
    rr(LX+.5,yy+.5,LW-1,h-1,7.5); cx.strokeStyle='rgba(255,255,255,.06)'; cx.lineWidth=1; cx.stroke();
    cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.font='bold 14px '+FONT; cx.fillStyle=C.text; cx.fillText('Graphic quality',LX+14,yy+21);
    cx.font='600 10.5px '+FONT; cx.fillStyle=C.mute; cx.fillText('Background detail + combat VFX',LX+14,yy+37);
    cx.restore();
    const gq=GQ(),sw=56,gap=6,mx=LX+14,my=yy+39;
    for(let i=0;i<5;i++){
      const x=mx+i*(sw+gap),on=i<gq;
      rr(x,my,sw,18,5); cx.fillStyle=on?lg(0,my,0,my+18,'#ffb02e','#e7931e'):'rgba(255,255,255,.08)'; cx.fill();
      rr(x+.5,my+.5,sw-1,17,4.5); cx.strokeStyle=on?'rgba(255,235,180,.75)':'rgba(255,255,255,.12)'; cx.lineWidth=1; cx.stroke();
      if(on){cx.fillStyle='#22160a';cx.font='bold 11px '+FONT;cx.textAlign='center';cx.fillText(''+(i+1),x+sw/2,my+12.5);}
      ui.push([x+OX,my,sw,18,()=>{S.gq=i+1;save()}]);
    }
    fitTxt(gq+' / 5',LX+LW-16,my+14,44,12,C.gold,'right',9);
  }
  sectionCap(LX+2,84-dSetScroll,LW-4,'Profile');
  row(95,'Name','tap to change',()=>{NMret='set';if(NMI)NMI.value=S.nm||'';sc='name'},(y,h)=>{
    cx.save(); cx.font='bold 13px '+FONT; cx.fillStyle=C.sub; cx.textAlign='right'; cx.textBaseline='alphabetic';
    let s=S.nm||'—'; while(cx.measureText(s+'  ').width>LW-170&&s.length>1) s=s.slice(0,-1);
    cx.fillText(s,LX+LW-48,y+22); cx.restore();
    tile(LX+LW-40,y+5,24,'✏',C.gold,'rgba(255,255,255,.04)',C.line2);
  });
  row(133,'Language','tap to switch',()=>{S.lg=LGS[(LGS.indexOf(S.lg||'en')+1)%3];save()},(y,h)=>{
    cx.save(); cx.font='bold 13px '+FONT; cx.fillStyle=C.blue; cx.textAlign='right'; cx.textBaseline='alphabetic';
    cx.fillText(LGN[S.lg||'en']+'  ›',LX+LW-14,y+22); cx.restore();
  });
  sectionCap(LX+2,182-dSetScroll,LW-4,'Graphics');
  gfxRow(192);
  sectionCap(LX+2,258-dSetScroll,LW-4,'Audio & feel');
  row(268,'Music','background music',()=>{mus=!mus;ac()},(y,h)=>switchUI(LX+LW-56,y+6,!!mus,()=>{mus=!mus;ac()}));
  row(306,'Boss voice','how bosses speak',bossVoiceFn,(y,h)=>{
    const bx=LX+LW-12-78,by=y+5;
    softBtn(bx,by,78,24,['Off','Monster','Human'][vox],bossVoiceFn,'neutral',12);
  });
  row(344,'Desi music','dhol & ektara',()=>{S.dm=!S.dm;save();ac()},(y,h)=>switchUI(LX+LW-56,y+6,!!S.dm,()=>{S.dm=!S.dm;save();ac()}));
  row(382,'Vibration','vibrate on hits',()=>{S.vb=!S.vb;save();if(S.vb)vib(60)},(y,h)=>switchUI(LX+LW-56,y+6,!!S.vb,()=>{S.vb=!S.vb;save();if(S.vb)vib(60)}));
  row(420,'Controls','left-hand or right-hand layout',()=>{S.lh=!S.lh;save()},(y,h)=>{
    cx.save(); cx.font='bold 13px '+FONT; cx.fillStyle=C.sub; cx.textAlign='right'; cx.textBaseline='alphabetic';
    cx.fillText((S.lh?'Left-hand':'Right-hand')+'  ›',LX+LW-14,y+22); cx.restore();
  });
  row(458,'Button size','touch button size',()=>{S.bz=((S.bz==null?1:S.bz)+1)%3;save()},(y,h)=>{
    cx.save(); cx.font='bold 13px '+FONT; cx.fillStyle=C.sub; cx.textAlign='right'; cx.textBaseline='alphabetic';
    cx.fillText(['Small','Normal','Large'][S.bz==null?1:S.bz]+'  ›',LX+LW-14,y+22); cx.restore();
  });
  fitTxt('Tap a setting to change it. Everything saves automatically.',LX+2,516-dSetScroll,LW,11,C.mute,'left',8.5);

  /* ---------------- right column ---------------- */
  sectionCap(RX+2,84,RW-4,'Controls & data');
  function linkRow(y,title,sub,btnLabel,tone,fn){
    rr(RX,y,RW,42,10); cx.fillStyle='rgba(255,255,255,.035)'; cx.fill();
    rr(RX+.5,y+.5,RW-1,41,9.5); cx.strokeStyle='rgba(255,255,255,.06)'; cx.lineWidth=1; cx.stroke();
    cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
    cx.font='bold 14px '+FONT; cx.fillStyle=C.text; cx.fillText(L(title),RX+14,y+18);
    cx.font='600 10.5px '+FONT; cx.fillStyle=C.mute; cx.fillText(L(sub),RX+14,y+33); cx.restore();
    ui.push([RX+OX,y,RW,42,fn]);
    const bw=txtW(btnLabel,12.5)+26, bx=RX+RW-12-bw;
    softBtn(bx,y+8,bw,26,btnLabel,fn,tone,12.5);
  }
  linkRow(94,'Keyboard controls','Remap every action','Open','neutral',()=>{wait=null;sc='keys'});
  linkRow(142,'Save code','Back up or restore progress','Save code','green',openCode);
  linkRow(190,'Intro scenes','Show Dadu’s explanations again','Replay','neutral',()=>{S.ix={};save()});

  sectionCap(RX+2,248,RW-4,'Reset',C.red);
  rr(RX,260,RW,96,12); cx.fillStyle='rgba(239,91,91,.055)'; cx.fill();
  rr(RX+.5,260.5,RW-1,95,11.5); cx.strokeStyle='rgba(239,91,91,.28)'; cx.lineWidth=1; cx.stroke();
  fitTxt('Reset all progress',RX+16,284,240,14,C.text,'left',10);
  fitTxt('Erases coins, weapons, acts, awards and stats.',RX+16,302,330,11.5,C.sub,'left',8.5);
  const resetFn=()=>{if(rc){resetAll();rc=0}else rc=1};
  if(rc){
    btn(RX+16,314,RW-32,32,'Tap again to ERASE everything',resetFn,'red',13.5);
  } else {
    softBtn(RX+16,314,170,32,'Reset all progress',resetFn,'red',13);
    fitTxt('This cannot be undone.',RX+198,334,150,10.5,C.mute,'left',8);
  }
  /* voice status */
  const vsOk=typeof SY!=='undefined'&&!!SY;
  const vsFound=vsOk&&typeof vfor==='function'&&vfor(1);
  const vsTxt=!vsOk?'Voice not supported here: bosses growl only':vsFound?'Bengali voice found: bosses speak their lines':'No Bengali voice on this device: bosses growl. Install one in phone Settings > Text-to-speech.';
  const vsCol=!vsOk?C.mute:vsFound?'#8ff0c0':'#ffc66b';
  rr(RX,366,RW,64,12); cx.fillStyle='rgba(255,255,255,.028)'; cx.fill();
  rr(RX+.5,366.5,RW-1,63,11.5); cx.strokeStyle='rgba(255,255,255,.06)'; cx.lineWidth=1; cx.stroke();
  fitTxt('BOSS VOICE STATUS',RX+16,384,RW-32,9.5,C.mute,'left',8);
  fitPara(vsTxt,RX+16,392,RW-32,32,11.5,vsCol,8.5);
  cx.restore();
  const trackX=OX+402,info=dsThumb(),ty=DS_TRACK_Y+(DS_MAX?dSetScroll/DS_MAX*info.maxT:0);
  rr(trackX-2,DS_TRACK_Y,6,DS_TRACK_H,3); cx.fillStyle='rgba(255,255,255,.06)'; cx.fill();
  rr(trackX-4,ty,10,info.thumbH,5); cx.fillStyle='rgba(255,176,46,.55)'; cx.fill();
  rr(trackX-3.5,ty+.5,9,Math.max(1,info.thumbH-1),4.5); cx.strokeStyle='rgba(255,214,140,.5)'; cx.lineWidth=1; cx.stroke();
};

/* ================================================================== */
/*  KEYBOARD CONTROLS                                                  */
/* ================================================================== */
dKeys=function(){
  begin('Keyboard controls',()=>{wait=null;dSetScroll=0;sc='set'});
  fitTxt('Click an action, then press the key you want. Esc cancels.',38,80,560,12.5,C.sub,'left',9);
  ACT.forEach((a,i)=>{
    const x=38+(i%2)*366, y=92+((i>>1)|0)*45, w=352, h=38;
    const waiting=wait===a, kk=keyOf(a), kname=kk==' '?'SPACE':String(kk).toUpperCase();
    rr(x,y,w,h,9);
    cx.fillStyle=waiting?lg(0,y,0,y+h,'rgba(86,64,22,.96)','rgba(48,35,13,.96)'):'rgba(255,255,255,.035)'; cx.fill();
    rr(x+.5,y+.5,w-1,h-1,8.5); cx.strokeStyle=waiting?'#ffb02e':'rgba(255,255,255,.07)'; cx.lineWidth=waiting?1.4:1; cx.stroke();
    fitTxt(a[1],x+16,y+24,214,14.5,waiting?'#ffe6ad':C.text,'left',10);
    const kw=84, kx=x+w-kw-10, ky=y+7, kh=24;
    rr(kx,ky,kw,kh,6); cx.fillStyle=waiting?'rgba(255,176,46,.14)':'rgba(255,255,255,.06)'; cx.fill();
    rr(kx+.5,ky+.5,kw-1,kh-1,5.5); cx.strokeStyle=waiting?'rgba(255,176,46,.7)':'rgba(255,255,255,.18)'; cx.lineWidth=1; cx.stroke();
    if(waiting){
      cx.save(); cx.globalAlpha=.62+.38*Math.sin(T*.25);
      fitTxt('press a key…',kx+kw/2,ky+17,kw-8,11.5,'#ffe6ad','center',8);
      cx.restore();
    } else fitTxt(kname,kx+kw/2,ky+17,kw-8,12.5,C.text,'center',9);
    const fn=()=>{wait=a};
    ui.push([x+OX,y,w,h,fn]);
  });
  fitTxt('Changes are saved immediately.',38,422,420,11.5,C.mute,'left',8.5);
  softBtn(600,404,170,30,'Restore defaults',()=>{delete S.km;wait=null;save()},'red',12.5);
  cx.restore();
};

/* ================================================================== */
/*  ACHIEVEMENTS                                                       */
/* ================================================================== */
const ACHI={k:'💀',h:'👊',d:'🦵',c:'💥',s:'🎯',b:'🛡️'};
dAch=function(){
  begin('Achievements',hub,{coins:S.coins});
  const claimed=ACH.filter((a,i)=>S.ad.includes(i)).length;
  fitTxt(claimed+' of '+ACH.length+' claimed',34,85,150,12.5,C.sub,'left',9);
  valBar(178,76,210,6,claimed/ACH.length,'#ffb02e','#3fd68a');
  fitTxt('Rewards are paid in coins',402,85,220,11.5,C.mute,'left',8);
  ACH.forEach((a,i)=>{
    const col=i<7?0:1, ri=i<7?i:i-7;
    const v=S.st[a[0]]||0, done=S.ad.includes(i), ok=v>=a[1];
    const x=30+col*374, y=94+ri*49, w=360, h=45;
    rr(x,y,w,h,10); cx.fillStyle=done?'rgba(53,201,125,.055)':ok?'rgba(255,176,46,.055)':'rgba(255,255,255,.03)'; cx.fill();
    rr(x+.5,y+.5,w-1,h-1,9.5); cx.strokeStyle=done?'rgba(53,201,125,.3)':ok?'rgba(255,176,46,.34)':'rgba(255,255,255,.065)'; cx.lineWidth=1; cx.stroke();
    tile(x+9,y+8,29,ACHI[a[0]]||'🏆',done?'#7fe3ad':ok?C.gold:C.mute,done?'rgba(53,201,125,.1)':'rgba(255,255,255,.035)',done?'rgba(53,201,125,.35)':ok?'rgba(255,176,46,.35)':C.line);
    fitTxt(a[3],x+47,y+19,196,13.5,done?C.sub:ok?C.text:'#b8c3d4','left',9.5);
    const bx=x+47,by=y+27,bw=118,pp=Math.max(0,Math.min(1,v/a[1]));
    valBar(bx,by,bw,5,pp,done?'#35c97d':ok?C.gold:C.blue);
    fitTxt(Math.min(v,a[1])+' / '+a[1],bx+bw+8,y+33,64,11,ok?C.sub:C.mute,'left',8);
    if(done){
      cx.save(); cx.font='bold 9.5px '+FONT; cx.fillStyle='#8ff0c0'; cx.textAlign='right'; cx.textBaseline='alphabetic';
      cx.fillText('CLAIMED',x+w-12,y+27); cx.restore();
      cx.fillStyle='rgba(53,201,125,.18)'; cx.beginPath(); cx.arc(x+w-27,y+13,6,0,TAU); cx.fill();
      cx.strokeStyle='#7fe3ad'; cx.lineWidth=1.5; cx.lineCap=cx.lineJoin='round';
      cx.beginPath(); cx.moveTo(x+w-30,y+13); cx.lineTo(x+w-27.5,y+15.5); cx.lineTo(x+w-23.5,y+10.5); cx.stroke();
    } else if(ok){
      btn(x+w-108,y+8,96,29,'Claim +'+a[2],()=>{S.coins+=a[2];S.ad.push(i);save()},'amber',12.5);
    } else {
      btn(x+w-92,y+8,80,29,'Locked',null,'neutral',11.5);
    }
  });
  cx.restore();
};

/* ================================================================== */
/*  SKILLS                                                             */
/* ================================================================== */
const SKI=['❤','👊','⚡','🔮'];
dSk=function(){
  begin('Skills',hub);
  const lv=LVL(), x0=40*(lv-1)*(lv-1), x1=40*lv*lv, xp=S.xp||0, pts=SPL(), has=pts>0;
  /* level / xp / points card */
  panelBox(30,70,740,58,{r:12,fill:'rgba(255,255,255,.035)'});
  rr(44,80,38,38,10); cx.fillStyle='rgba(255,176,46,.12)'; cx.fill(); rr(44.5,80.5,37,37,9.5); cx.strokeStyle='rgba(255,176,46,.45)'; cx.stroke();
  cx.save(); cx.textAlign='center'; cx.textBaseline='alphabetic';
  cx.font='bold 8px '+FONT; cx.fillStyle=C.gold; cx.fillText('LEVEL',63,92.5);
  cx.font='bold 18px '+FONT; cx.fillStyle='#ffe0a0'; cx.fillText(''+lv,63,109.5); cx.restore();
  fitTxt('Experience',96,88,120,11,C.sub,'left',8);
  valBar(96,95,330,8,Math.max(0,Math.min(1,(xp-x0)/(x1-x0))),'#2a7bf0','#6fb4ff');
  fitTxt('XP '+xp+' / '+x1+'   ·   '+(x1-xp)+' XP to next level',96,120,330,10.5,C.mute,'left',8);
  cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(452,82,1,34);
  fitTxt('Skill points',470,88,120,11,C.sub,'left',8);
  rr(470,95,has?88:54,26,13); cx.fillStyle=has?'rgba(255,176,46,.16)':'rgba(255,255,255,.05)'; cx.fill();
  rr(470.5,95.5,(has?88:54)-1,25,12.5); cx.strokeStyle=has?'rgba(255,176,46,.55)':'rgba(255,255,255,.1)'; cx.stroke();
  fitTxt(has?(pts+' to spend'):'None',has?514:497,113,80,12.5,has?'#ffe0a0':C.mute,'center',8);
  fitTxt(has?'Spend them below.':'Level up to earn more.',572,112,190,10.5,C.mute,'left',8);

  SKL.forEach((s,i)=>{
    const y=138+i*63, r=SK(i), can=r<5&&pts>0;
    rr(30,y,740,56,12); cx.fillStyle='rgba(255,255,255,.032)'; cx.fill();
    rr(30.5,y+.5,739,55,11.5); cx.strokeStyle='rgba(255,255,255,.065)'; cx.lineWidth=1; cx.stroke();
    tile(44,y+9,38,SKI[i],r>0?C.gold:C.sub,'rgba(255,255,255,.035)',C.line2);
    fitTxt(s[0],96,y+25,170,17,C.text,'left',12);
    fitTxt(s[1],96,y+43,240,12,C.sub,'left',8.5);
    const px0=356,py=y+23,pw=27,gp=7;
    for(let q=0;q<5;q++){
      rr(px0+q*(pw+gp),py,pw,11,4);
      cx.fillStyle=q<r?lg(0,py,0,py+11,'#ffcf63','#e7931e'):'rgba(255,255,255,.08)'; cx.fill();
      if(q>=r){ rr(px0+q*(pw+gp)+.5,py+.5,pw-1,10,3.5); cx.strokeStyle='rgba(255,255,255,.07)'; cx.lineWidth=1; cx.stroke(); }
    }
    fitTxt('Rank '+r+' / 5',px0,y+48,170,10.5,C.mute,'left',8);
    btn(624,y+12,130,32,r>=5?'Max rank':'Upgrade',can?()=>{S.sk=S.sk||[0,0,0,0];S.sk[i]++;save()}:null,can?'amber':r>=5?'green':'neutral',14);
  });
  fitPara('Enemies get +2.5% health and damage for every skill rank you take.',34,396,540,34,12,C.sub,9.5);
  softBtn(604,396,166,34,'Reset skills',()=>{S.sk=[0,0,0,0];save()},'red',13);
  cx.restore();
};

/* ================================================================== */
/*  WORLD MAP                                                          */
/* ================================================================== */
dMap=function(){
  OX=(W-800)/2;
  cx.fillStyle='#0a3556'; cx.fillRect(0,0,W,H);
  cx.save(); cx.translate(OX,0);
  try{
    if(!MAPC){ const oc=document.createElement('canvas'); oc.width=800; oc.height=450; const sv=cx; cx=oc.getContext('2d'); try{ mapPaint() }finally{ cx=sv } MAPC=oc; }
    cx.drawImage(MAPC,0,0,800,450);
  }catch(e){ mapPaint(); }
  /* top scrim so the header stays readable over the map */
  let tg=cx.createLinearGradient(0,0,0,58); tg.addColorStop(0,'rgba(5,9,16,.78)'); tg.addColorStop(1,'rgba(5,9,16,0)');
  cx.fillStyle=tg; cx.fillRect(0,0,800,58);
  const cleared=S.cl.filter(Boolean).length;
  panelBox(14,9,300,40,{r:11,fill:'rgba(10,16,27,.9)',shadow:false});
  rr(26,20,4,18,2); cx.fillStyle=C.gold; cx.fill();
  fitTxt('World Map',38,35,112,20,C.text,'left',15);
  fitTxt(cleared+' / '+A.length+' chapters cleared',152,34,150,11.5,C.sub,'left',8.5);
  btn(692,11,92,36,'Back',hub,'neutral',15);

  /* routes between chapters */
  cx.lineWidth=4; cx.lineCap='round';
  for(let i=1;i<MPN.length;i++){
    const a=MPN[i-1],b=MPN[i],done=S.cl[i-1],open=S.un>i;
    cx.setLineDash(done?[]:[8,8]);
    cx.strokeStyle=done?'rgba(255,224,130,.95)':open?'rgba(255,255,255,.82)':'rgba(255,255,255,.34)';
    cx.beginPath(); cx.moveTo(a[0],a[1]); cx.lineTo(b[0],b[1]); cx.stroke();
  }
  cx.setLineDash([]);

  /* pins */
  MPN.forEach((p,i)=>{
    const lk=S.un<=i,cl=S.cl[i],sel=mp==i,cur=!lk&&!cl&&i==Math.min(S.un-1,A.length-1);
    const R=sel?20:16;
    if(cur){
      cx.strokeStyle='rgba(255,213,84,'+(.6-.18*Math.sin(T*.08))+')'; cx.lineWidth=3;
      cx.beginPath(); cx.arc(p[0],p[1],27+Math.sin(T*.08)*3.5,0,TAU); cx.stroke();
    }
    cx.fillStyle='rgba(0,0,0,.42)'; cx.beginPath(); cx.arc(p[0]+1.5,p[1]+3.5,R+1,0,TAU); cx.fill();
    const g=cx.createRadialGradient(p[0]-R*.35,p[1]-R*.4,1,p[0],p[1],R);
    if(lk){ g.addColorStop(0,'#617083'); g.addColorStop(1,'#28313e'); }
    else if(cl){ g.addColorStop(0,'#8bf1b8'); g.addColorStop(1,'#1b8a4e'); }
    else { g.addColorStop(0,'#ffe08a'); g.addColorStop(1,'#d9810a'); }
    cx.fillStyle=g; cx.beginPath(); cx.arc(p[0],p[1],R,0,TAU); cx.fill();
    cx.strokeStyle=sel?'#ffffff':'rgba(255,255,255,.72)'; cx.lineWidth=sel?3:1.8; cx.stroke();
    if(lk) icoC('🔒',p[0],p[1],15,'#cdd8e5');
    else fitTxt(''+(i+1),p[0],p[1]+R*.5,R*1.5,R*1.08,lk?C.mute:'#221504','center',9);
    if(cl){
      cx.fillStyle='#ffd76e'; cx.beginPath(); cx.arc(p[0]+R*.8,p[1]-R*.8,7.5,0,TAU); cx.fill();
      cx.strokeStyle='rgba(70,42,4,.6)'; cx.lineWidth=1; cx.stroke();
      icoC('⭐',p[0]+R*.8,p[1]-R*.8,11,'#5a3a06',2.4);
    }
    /* label plate */
    cx.save(); cx.font='bold 11px '+FONT;
    const nm=A[i].n, tw=cx.measureText(nm).width;
    rr(p[0]-tw/2-8,p[1]+R+6,tw+16,18,9); cx.fillStyle=sel?'rgba(58,38,10,.92)':'rgba(6,10,17,.8)'; cx.fill();
    if(sel){ rr(p[0]-tw/2-7.5,p[1]+R+6.5,tw+15,17,8.5); cx.strokeStyle='rgba(255,176,46,.7)'; cx.lineWidth=1; cx.stroke(); }
    cx.fillStyle=lk?'#93a3b6':sel?'#ffe0a0':'#ffffff'; cx.textAlign='center'; cx.textBaseline='alphabetic';
    cx.fillText(nm,p[0],p[1]+R+19); cx.restore();
    ui.push([p[0]-24+OX,p[1]-24,48,48,()=>{mp=i}]);
  });

  /* chapter info card */
  const a=A[mp],lk=S.un<=mp;
  panelBox(16,62,334,152,{r:12,fill:'rgba(9,14,24,.94)'});
  face({col:a.ec,eye:'#f33',lk:a.boss[4]},316,104,27);
  fitTxt('CHAPTER '+(mp+1),30,82,180,9.5,C.gold,'left',8);
  fitTxt(a.n,30,105,240,21,C.text,'left',14);
  fitTxt(a.s,30,123,244,12,C.sub,'left',8.5);
  fitTxt('Boss: '+a.boss[0],30,143,250,12.5,'#ffd98a','left',9);
  fitTxt(lk?'Locked · beat chapter '+mp+' first':S.cl[mp]?'Cleared':'In progress: fight '+(S.pr[mp]?((S.pr[mp]|0)+1):1)+' / '+(a.foes.length+1),
    30,162,250,11.5,lk?'#ff9d9d':S.cl[mp]?'#8ff0c0':C.sub,'left',8.5);
  if(lk) btn(194,174,142,30,'Locked',null,'neutral',13);
  else btn(194,174,142,30,S.cl[mp]?'Travel again':'Travel here',()=>startAct(mp),'amber',13.5);
  fitTxt('Tap any pin to preview a chapter',784,437,250,10.5,'rgba(255,255,255,.78)','right',8);
  cx.restore();
};

/* ================================================================== */
/*  TOURNAMENT                                                         */
/* ================================================================== */
dTn=function(){
  tnA=Math.max(0,Math.min(tnA,S.un-1));
  begin('Tournament',()=>{sc='hub'});
  /* chapter tabs */
  for(let i=0;i<A.length;i++){
    const x=30+i*74,y=70,w=68,h=28,un=i<S.un,sel=i==tnA;
    rr(x,y,w,h,7);
    if(sel){ cx.fillStyle=lg(0,y,0,y+h,'#e79a26','#b96a0e'); cx.fill(); rr(x+.5,y+.5,w-1,h-1,6.5); cx.strokeStyle='#ffd98a'; cx.lineWidth=1; cx.stroke(); }
    else { cx.fillStyle=un?'rgba(59,156,255,.13)':'rgba(255,255,255,.028)'; cx.fill(); rr(x+.5,y+.5,w-1,h-1,6.5); cx.strokeStyle=un?'rgba(59,156,255,.32)':'rgba(255,255,255,.06)'; cx.lineWidth=1; cx.stroke(); }
    fitTxt('A'+(i+1),x+w/2,y+19,w-8,12.5,sel?'#22160a':un?C.text:C.mute,'center',9);
    ui.push([x+OX,y,w,h,un?()=>{tnA=i}:null]);
  }
  const pr=tnProg(tnA);
  fitTxt(A[tnA].n,32,127,150,15,C.text,'left',10.5);
  valBar(190,117,250,7,pr/10,'#ffb02e','#3fd68a');
  fitTxt(pr+' / 10 matches won',452,127,180,11.5,C.sub,'left',9);

  /* match cards */
  for(let m=0;m<10;m++){
    const x=30+(m%5)*150,y=140+((m/5)|0)*130,w=142,h=118;
    const r=tnRule(tnA,m), st=m<pr?2:m==pr?1:0;
    rr(x,y,w,h,11);
    if(st==2) cx.fillStyle=lg(0,y,0,y+h,'rgba(29,92,58,.55)','rgba(16,48,34,.62)');
    else if(st==1) cx.fillStyle=lg(0,y,0,y+h,'rgba(100,67,18,.66)','rgba(48,32,12,.72)');
    else cx.fillStyle='rgba(255,255,255,.028)';
    cx.fill();
    if(st==1){
      cx.save(); cx.shadowColor='rgba(255,176,46,.55)'; cx.shadowBlur=10+3*Math.sin(T*.12);
      rr(x+.5,y+.5,w-1,h-1,10.5); cx.strokeStyle='#ffb02e'; cx.lineWidth=1.6; cx.stroke(); cx.restore();
    } else {
      rr(x+.5,y+.5,w-1,h-1,10.5); cx.strokeStyle=st==2?'rgba(53,201,125,.5)':'rgba(255,255,255,.07)'; cx.lineWidth=1; cx.stroke();
    }
    fitTxt('Match '+(m+1),x+12,y+19,w-44,10,st==2?'#8ff0c0':st==1?'#ffd98a':C.mute,'left',8);
    /* state glyph top-right */
    const gx=x+w-19, gy=y+15;
    if(st==2){ cx.fillStyle='rgba(53,201,125,.22)'; cx.beginPath(); cx.arc(gx,gy,8,0,TAU); cx.fill(); icoC('✔',gx,gy,10,'#8ff0c0',2.6); }
    else if(st==1){ cx.fillStyle='rgba(255,176,46,.24)'; cx.beginPath(); cx.arc(gx,gy,8,0,TAU); cx.fill(); icoC('▶',gx+1,gy,10,'#ffe6ad',2.2); }
    else icoC('🔒',gx,gy,13,'#5d6c82');
    /* rule emblem */
    cx.beginPath(); cx.arc(x+w/2,y+49,20,0,TAU); cx.fillStyle=st==2?'rgba(53,201,125,.14)':st==1?'rgba(255,176,46,.16)':'rgba(255,255,255,.04)'; cx.fill();
    icoC(r[1],x+w/2,y+49,22,st==2?'#8ff0c0':st==1?'#ffd98a':'#7d8ba1',1.8);
    fitTxt(r[2],x+w/2,y+85,w-14,12.5,st==2?'#d7f5e3':st==1?'#ffe6ad':'#8e9cb0','center',8.5);
    fitPara(r[3],x+8,y+90,w-16,20,9.5,st==2?'rgba(190,230,205,.72)':st==1?'rgba(255,220,160,.76)':'#68788e',7,'center',1.25);
    ui.push([x+OX,y,w,h,st>0?()=>tnStart(tnA,m):null]);
  }
  fitTxt('Win all 10 matches to unlock the next chapter.',400,419,520,12.5,C.sub,'center',9);
  cx.restore();
};

/* ================================================================== */
/*  GAMES & EXTRAS                                                     */
/* ================================================================== */
dEx=function(){
  begin('Games & Extras',()=>{sc='hub'});
  const TILES=[
    ['🛺','Rickshaw Dash','Dodge traffic, grab points','amber',()=>mgStart('r'),'Best '+((S.mg&&S.mg.r)|0)],
    ['🏏','Cricket Throw','Time your shots perfectly','green',()=>mgStart('c'),'Best '+((S.mg&&S.mg.c)|0)],
    ['🪁','Kite Cutting','Cut rivals, dodge the birds','blue',()=>mgStart('k'),'Best '+((S.mg&&S.mg.k)|0)],
    ['🏅','Titles & Badges','Wear the titles you earned','gold',()=>{sc='tt'},''],
    ['📜','Side Quests','Goals that pay bonus coins','violet',()=>{sc='qs'},''],
    ['🗝','Secret Areas','Hidden bosses, big rewards','violet',()=>{sc='sx'},''],
    ['🎡','Lucky Spin','One free spin every day','amber',()=>{SP.msg='';sc='sp'},''],
    ['📤','Share Card','Show off your fighter','blue',()=>{SHm='';sc='sh'},'']
  ];
  TILES.forEach((t,i)=>{
    const x=31+(i%4)*188, y=80+((i/4)|0)*126, w=174, h=112, pal=vcol(t[3]);
    rr(x,y,w,h,12); cx.fillStyle=lg(0,y,0,y+h,'rgba(255,255,255,.05)','rgba(255,255,255,.022)'); cx.fill();
    rr(x+.5,y+.5,w-1,h-1,11.5); cx.strokeStyle='rgba(255,255,255,.075)'; cx.lineWidth=1; cx.stroke();
    tile(x+14,y+14,44,t[0],pal[2],pal[1]+'33',pal[2]+'55');
    if(t[5]){
      const bw=txtW(t[5],9.5)+16;
      badge(x+w-bw-12,y+14,t[5],'#ffe6ad','rgba(255,176,46,.12)','rgba(255,176,46,.3)');
    } else {
      icoC('▶',x+w-24,y+24,11,'rgba(255,255,255,.28)',2);
    }
    fitTxt(t[1],x+14,y+84,w-28,15.5,C.text,'left',10.5);
    fitTxt(t[2],x+14,y+101,w-28,10.5,C.sub,'left',7.5);
    ui.push([x+OX,y,w,h,t[4]]);
  });
  /* footer strip: boss rush best + tower finale */
  panelBox(31,332,738,96,{r:12,fill:'rgba(255,255,255,.03)'});
  tile(45,352,48,'💀','#ffd98a','rgba(255,176,46,.1)','rgba(255,176,46,.3)');
  fitTxt('BOSS RUSH BEST TIME',106,361,240,9.5,C.gold,'left',8);
  fitTxt(S.brt?Math.floor(S.brt/3600)+' min '+String(Math.floor(S.brt/60)%60).padStart(2,'0')+' sec':'Not finished yet',
    106,386,260,19,C.text,'left',13);
  fitTxt('Fight every chapter boss back to back.',106,406,260,10.5,C.mute,'left',8);
  cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(452,346,1,68);
  if((S.sb|0)>=100){
    tile(470,352,48,'🏯','#ffb4b4','rgba(239,91,91,.12)','rgba(239,91,91,.4)');
    fitTxt('TOWER FINALE',532,361,160,9.5,'#ff9d9d','left',8);
    fitTxt('Wave 100 reached',532,380,160,12.5,C.sub,'left',9);
    btn(640,370,116,38,'Enter',finaleOnly,'red',14);
  } else {
    tile(470,352,48,'🏯','#7d8ba1','rgba(255,255,255,.035)',C.line);
    fitTxt('TOWER FINALE',532,361,190,9.5,C.mute,'left',8);
    fitTxt('Locked · reach Survival wave 100',532,380,220,12,C.sub,'left',8.5);
    fitTxt('Best wave so far: '+((S.sb|0)),532,398,220,10.5,C.mute,'left',8);
  }
  cx.restore();
};

/* ================================================================== */
/*  ONLINE PLAY                                                        */
/* ================================================================== */
dNet=function(){
  OX=(W-800)/2;
  netPoll();
  if(sc!=='net') return;
  begin('Online Play',()=>{netClose();hub()});
  const c=NT.code, st=NT.st;
  if(st==='menu'){
    const v=PV();
    const MODES=[
      ['⚔️','Duel (PvP)','Fight your friend one-on-one','red','duel'],
      ['💀','Co-op Raid','Team up against a strong shared boss','amber','raid'],
      ['🌊','Co-op Survival','Endless waves with your friend','violet','surv']
    ];
    MODES.forEach((m,i)=>{
      const x=30,y=84+i*84,w=452,h=72,pal=vcol(m[3]);
      rr(x,y,w,h,12); cx.fillStyle=lg(x,y,x+w,y,'rgba(255,255,255,.05)','rgba(255,255,255,.02)'); cx.fill();
      rr(x+.5,y+.5,w-1,h-1,11.5); cx.strokeStyle='rgba(255,255,255,.075)'; cx.lineWidth=1; cx.stroke();
      tile(x+13,y+13,46,m[0],pal[2],pal[1]+'33',pal[2]+'55');
      fitTxt(m[1],x+72,y+33,330,18,C.text,'left',13);
      fitTxt(m[2],x+72,y+53,330,12,C.sub,'left',8.5);
      icoC('▶',x+w-26,y+36,12,'rgba(255,255,255,.35)',2);
      ui.push([x+OX,y,w,h,()=>{NT.mode=m[4];NT.st='code'}]);
    });
    /* ranking snapshot */
    panelBox(498,84,272,240,{r:12,fill:'rgba(255,255,255,.03)'});
    fitTxt('RATING',514,105,120,9.5,C.mute,'left',8);
    fitTxt(''+v.rt,514,137,110,30,'#ffe0a0','left',20);
    const rw=txtW(''+v.rt,30);
    fitTxt(L(rk(v.rt)),Math.min(626,514+rw+10),133,150,14,C.gold,'left',10);
    cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(514,150,240,1);
    const mini=(x,label,val,col)=>{
      rr(x,162,116,50,9); cx.fillStyle='rgba(255,255,255,.035)'; cx.fill();
      rr(x+.5,162.5,115,49,8.5); cx.strokeStyle='rgba(255,255,255,.06)'; cx.lineWidth=1; cx.stroke();
      fitTxt(L(label),x+12,179,92,9.5,C.mute,'left',8);
      fitTxt(''+val,x+12,201,92,18,col,'left',12);
    };
    mini(514,'Wins',v.w,'#8ff0c0');
    mini(638,'Losses',v.l,'#ffb4b4');
    fitTxt(L('Raids cleared'),514,236,180,12,C.sub,'left',9);
    fitTxt(''+(v.rw||0),742,236,26,13,C.text,'right',9);
    fitTxt(L('Best wave'),514,258,180,12,C.sub,'left',9);
    fitTxt(''+(v.cs||0),742,258,26,13,C.text,'right',9);
    fitTxt('Win duels to climb the ranks.',514,296,240,10.5,C.mute,'left',8);
    /* three steps */
    panelBox(30,348,740,60,{r:12,fill:'rgba(255,255,255,.025)'});
    const steps=[['1','Open Online Play on both devices'],['2','Type the same 4-digit code'],['3','Tap Join and start playing']];
    steps.forEach((s,i)=>{
      const x=48+i*242;
      cx.fillStyle='rgba(255,176,46,.16)'; cx.beginPath(); cx.arc(x+12,378,12,0,TAU); cx.fill();
      cx.strokeStyle='rgba(255,176,46,.5)'; cx.lineWidth=1; cx.stroke();
      fitTxt(s[0],x+12,383,20,13,'#ffd98a','center',9);
      fitTxt(s[1],x+32,383,192,12,C.sub,'left',8);
    });
    fitTxt('You both need the same game version and an internet connection.',400,431,620,10.5,C.mute,'center',8);
  } else if(st==='code'){
    const modeName=NT.mode==='duel'?'Duel (PvP)':NT.mode==='raid'?'Co-op Raid':'Co-op Survival';
    const modeIcon=NT.mode==='duel'?'⚔️':NT.mode==='raid'?'💀':'🌊';
    const modeTone=NT.mode==='duel'?'red':NT.mode==='raid'?'amber':'violet';
    const pal=vcol(modeTone);
    /* left column: chosen mode + its options */
    panelBox(30,74,350,354,{r:12,fill:'rgba(255,255,255,.03)'});
    tile(44,88,46,modeIcon,pal[2],pal[1]+'33',pal[2]+'55');
    fitTxt(modeName,102,109,178,17,C.text,'left',12);
    fitTxt('Both players enter the same code',102,127,180,10.5,C.sub,'left',7.5);
    softBtn(286,96,80,28,'Change',()=>{NT.st='menu'},'neutral',12);
    cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(44,150,322,1);
    if(NT.mode==='duel'){
      sectionCap(44,176,322,'Gear rule');
      const rowFn=()=>{NT.gear=!NT.gear};
      rr(44,188,322,48,10); cx.fillStyle='rgba(255,255,255,.035)'; cx.fill();
      rr(44.5,188.5,321,47,9.5); cx.strokeStyle='rgba(255,255,255,.07)'; cx.lineWidth=1; cx.stroke();
      tile(54,197,30,'🛡️',C.sub,'rgba(255,255,255,.04)',C.line);
      fitTxt(NT.gear?'My gear':'Fists only',94,209,180,14,C.text,'left',10);
      fitTxt(NT.gear?'Use your own weapons':'Pure fist fight',94,225,180,10.5,C.sub,'left',8);
      ui.push([44+OX,188,322,48,rowFn]);
      switchUI(312,201,!!NT.gear,rowFn);
      fitPara('Gear is used only if both players pick My gear.',44,260,310,44,12,C.sub,9.5);
    } else if(NT.mode==='surv'){
      sectionCap(44,176,322,'Mode');
      rr(44,188,322,58,10); cx.fillStyle='rgba(255,255,255,.035)'; cx.fill();
      rr(44.5,188.5,321,57,9.5); cx.strokeStyle='rgba(255,255,255,.07)'; cx.lineWidth=1; cx.stroke();
      tile(54,202,30,'🌊','#c7bfff','rgba(143,123,245,.14)','rgba(143,123,245,.4)');
      fitTxt('Endless waves',94,212,240,14,C.text,'left',10);
      fitTxt('Revive each other. Survive together.',94,229,240,10.5,C.sub,'left',8);
    } else {
      sectionCap(44,176,322,'Raid difficulty');
      const diffFn=()=>{NT.diff=(NT.diff+1)%4};
      rr(44,188,322,44,10); cx.fillStyle='rgba(255,255,255,.035)'; cx.fill();
      rr(44.5,188.5,321,43,9.5); cx.strokeStyle='rgba(255,255,255,.07)'; cx.lineWidth=1; cx.stroke();
      fitTxt('Level',58,215,80,11.5,C.mute,'left',8.5);
      fitTxt(RLV[NT.diff].n,322,216,170,15,C.text,'right',11);
      icoC('▶',344,211,9,'rgba(255,255,255,.45)',2);
      ui.push([44+OX,188,322,44,diffFn]);
      const bossLine='Boss: '+A[Math.min(S.un-1,A.length-1)].boss[0]+(NT.diff==3?'  ·  '+DT[dailyIdx()][1]:'');
      fitPara(bossLine,44,252,314,44,12.5,'#ffd98a',9.5);
    }
    cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(44,306,322,1);
    fitPara('Your friend must open this same game and type the same code.',44,320,316,58,12,C.sub,9.5);

    /* right column: code entry + keypad */
    panelBox(396,74,374,354,{r:12,fill:'rgba(255,255,255,.03)'});
    fitTxt('ENTER 4-DIGIT CODE',583,98,260,9.5,C.gold,'center',8);
    for(let i=0;i<4;i++){
      const bx=456+i*66, by=108, filled=i<c.length, act=(i===c.length&&c.length<4);
      rr(bx,by,56,64,11);
      cx.fillStyle=filled?lg(0,by,0,by+64,'rgba(224,150,40,.28)','rgba(110,68,14,.34)'):'rgba(6,10,17,.55)'; cx.fill();
      rr(bx+.5,by+.5,55,63,10.5);
      cx.strokeStyle=filled?'rgba(255,176,46,.8)':act?('rgba(255,176,46,'+(.5+.35*Math.sin(T*.12))+')'):'rgba(255,255,255,.12)';
      cx.lineWidth=act?1.8:1; cx.stroke();
      if(filled) fitTxt(c[i],bx+28,by+45,42,32,'#ffe6ad','center',18);
      else if(act){ cx.fillStyle='#ffb02e'; cx.fillRect(bx+26,by+20,3,24); }
    }
    for(let n=1;n<=9;n++){
      const kx=429+((n-1)%3)*106, ky=188+(((n-1)/3)|0)*44;
      btn(kx,ky,96,36,''+n,()=>{if(NT.code.length<4)NT.code+=n},'neutral',18);
    }
    btn(429,320,96,36,'⌫',()=>{NT.code=NT.code.slice(0,-1)},'red',17);
    btn(535,320,96,36,'0',()=>{if(NT.code.length<4)NT.code+='0'},'neutral',18);
    btn(641,320,96,36,'Join',c.length==4?netJoin:null,c.length==4?'green':'neutral',15);
    fitTxt(c.length==4?'Ready · tap Join':'Join unlocks after 4 digits',583,384,300,11,C.mute,'center',8.5);
    fitTxt('Works over Wi-Fi or mobile data',583,406,300,10.5,C.mute,'center',8);
  } else if(st==='wait'){
    panelBox(180,96,440,326,{r:16,fill:'rgba(255,255,255,.032)'});
    const px=400,py=164;
    cx.save(); cx.lineWidth=4; cx.lineCap='round';
    cx.strokeStyle='rgba(255,255,255,.09)'; cx.beginPath(); cx.arc(px,py,24,0,TAU); cx.stroke();
    cx.strokeStyle=C.gold; cx.beginPath(); cx.arc(px,py,24,T*.13,T*.13+1.7); cx.stroke(); cx.restore();
    fitTxt(NT.rm?'Waiting for your friend…':'Connecting…',400,226,380,23,C.text,'center',16);
    for(let i=0;i<4;i++){
      const bx=400-112+i*58;
      rr(bx,240,46,44,9); cx.fillStyle='rgba(6,10,17,.6)'; cx.fill();
      rr(bx+.5,240.5,45,43,8.5); cx.strokeStyle='rgba(255,176,46,.4)'; cx.lineWidth=1; cx.stroke();
      fitTxt(c[i]||'·',bx+23,270,34,24,c[i]?'#ffe6ad':C.mute,'center',14);
    }
    fitPara(NT.rm?'Your friend must open this same game and type the same code.':'Setting up a private room with this code.',204,302,392,40,12.5,C.sub,9.5,'center');
    softBtn(320,356,160,34,'Cancel',()=>{netClose();hub()},'neutral',13);
  } else {
    panelBox(150,86,500,330,{r:16,fill:'rgba(239,91,91,.04)'});
    cx.fillStyle='rgba(239,91,91,.16)'; cx.beginPath(); cx.arc(400,146,28,0,TAU); cx.fill();
    cx.strokeStyle='rgba(239,91,91,.55)'; cx.lineWidth=1.6; cx.stroke();
    fitTxt('!',400,158,40,32,'#ff9d9d','center',20);
    fitTxt('Could not connect',400,204,420,21,C.text,'center',15);
    fitPara(NT.err,188,222,424,86,13.5,C.sub,10,'center',1.4);
    btn(300,334,200,42,'Try again',()=>{NT.st='code'},'amber',16);
  }
  cx.restore();
};

/* ================================================================== */
/*  TITLES & BADGES                                                    */
/* ================================================================== */
dTt=function(){
  begin('Titles & Badges',()=>{sc='ex'});
  const q=ttList(); let got=0;
  q.forEach(t=>{ if(t[2]()) got++; });
  fitTxt(got+' of '+q.length+' earned',32,86,140,12,C.sub,'left',9);
  valBar(164,78,170,6,got/q.length,'#ffb02e','#3fd68a');
  fitTxt('Tap an earned title to wear it',764,86,260,11,C.mute,'right',8.5);
  q.forEach((t,i)=>{
    const ok=!!t[2](), on=S.ti==t[0];
    const x=30+(i%3)*248, y=100+((i/3)|0)*40, w=238, h=34;
    rr(x,y,w,h,9);
    cx.fillStyle=on?lg(0,y,0,y+h,'rgba(120,82,20,.92)','rgba(64,42,12,.94)'):ok?'rgba(255,255,255,.045)':'rgba(255,255,255,.018)'; cx.fill();
    rr(x+.5,y+.5,w-1,h-1,8.5);
    cx.strokeStyle=on?'#ffb02e':ok?'rgba(255,255,255,.11)':'rgba(255,255,255,.045)'; cx.lineWidth=on?1.4:1; cx.stroke();
    tile(x+6,y+6,22,on?'⭐':ok?'🏅':'🔒',on?'#ffe0a0':ok?C.gold:'#5d6c82',on?'rgba(255,176,46,.14)':ok?'rgba(255,255,255,.04)':'rgba(255,255,255,.02)',on?'rgba(255,176,46,.45)':ok?'rgba(255,255,255,.1)':'rgba(255,255,255,.05)');
    const nw=on?w-36-44:w-36-12;
    fitTxt(t[0],x+35,y+15.5,nw,12.5,on?'#ffe6ad':ok?C.text:'#7f8ea4','left',9);
    fitTxt(t[1],x+35,y+27.5,nw,9.5,on?'rgba(255,224,160,.75)':ok?C.mute:'#5d6c82','left',7);
    if(on){
      rr(x+w-43,y+9,36,16,8); cx.fillStyle='rgba(255,176,46,.22)'; cx.fill();
      rr(x+w-42.5,y+9.5,35,15,7.5); cx.strokeStyle='rgba(255,176,46,.6)'; cx.lineWidth=1; cx.stroke();
      fitTxt('WORN',x+w-25,y+20.5,30,8,'#ffe6ad','center',7);
    }
    ui.push([x+OX,y,w,h,ok?()=>{S.ti=t[0];save()}:null]);
  });
  fitTxt('Titles appear on your profile and share card.',400,430,520,10.5,C.mute,'center',8);
  cx.restore();
};

/* ================================================================== */
/*  SIDE QUESTS                                                        */
/* ================================================================== */
dQs=function(){
  begin('Side Quests',()=>{sc='ex'},{coins:S.coins});
  S.qb=S.qb||{}; S.qd=S.qd||{};
  let cleared=0; QST.forEach((q,i)=>{ if(S.qd[i]) cleared++; });
  fitTxt(cleared+' of '+QST.length+' claimed',32,86,140,12,C.sub,'left',9);
  valBar(150,78,200,6,cleared/QST.length,'#ffb02e','#3fd68a');
  fitTxt('Each quest starts when you reach its act',764,86,300,11,C.mute,'right',8.5);
  const QI={k:'💀',h:'👊'};
  QST.forEach((q,i)=>{
    const y=96+i*33, ok=S.un>i;
    if(ok&&S.qb[i]==null) S.qb[i]=S.st[q[0]]|0;
    const p=ok?Math.min(q[1],(S.st[q[0]]|0)-S.qb[i]):0, r=150+120*i, dn=!!S.qd[i], can=ok&&!dn&&p>=q[1];
    const x=30,w=740,h=29;
    rr(x,y,w,h,9);
    cx.fillStyle=dn?'rgba(53,201,125,.055)':can?'rgba(255,176,46,.07)':ok?'rgba(255,255,255,.035)':'rgba(255,255,255,.015)'; cx.fill();
    rr(x+.5,y+.5,w-1,h-1,8.5);
    cx.strokeStyle=dn?'rgba(53,201,125,.28)':can?'rgba(255,176,46,.38)':ok?'rgba(255,255,255,.07)':'rgba(255,255,255,.04)'; cx.lineWidth=1; cx.stroke();
    tile(x+5,y+4,21,ok?QI[q[0]]:'🔒',dn?'#8ff0c0':can?'#ffd98a':ok?C.sub:'#5d6c82',dn?'rgba(53,201,125,.1)':ok?'rgba(255,255,255,.035)':'rgba(255,255,255,.02)',dn?'rgba(53,201,125,.3)':C.line);
    fitTxt('Act '+(i+1)+': '+q[2],x+34,y+19,220,12.5,dn?'#bfe8d0':ok?C.text:'#73839a','left',9);
    /* progress */
    valBar(x+262,y+11,190,7,ok?p/q[1]:0,dn?'#2fa564':can?'#ffb02e':'#2a7bf0',dn?'#57d996':can?'#ffd76e':'#6fb4ff');
    fitTxt(ok?(dn?q[1]+' / '+q[1]:p+' / '+q[1]):'—',x+460,y+19,64,11.5,ok?C.sub:C.mute,'left',8.5);
    /* reward */
    coin(x+551,y+14.5,6);
    fitTxt('+'+r,x+562,y+19,12.5,ok?C.gold:'#7a6a48','left',8.5);
    /* action */
    if(can) btn(x+w-104,y+3,96,23,'Claim',()=>{S.qd[i]=1;S.coins+=r;gainXp(10+i*4);save()},'amber',12);
    else if(dn){
      cx.fillStyle='rgba(53,201,125,.2)'; cx.beginPath(); cx.arc(x+w-78,y+14.5,7,0,TAU); cx.fill();
      icoC('✔',x+w-78,y+14.5,9,'#8ff0c0',2.6);
      fitTxt('Claimed',x+w-67,y+18.5,60,11.5,'#8ff0c0','left',8.5);
    } else if(!ok){
      icoC('🔒',x+w-86,y+14.5,12,'#5d6c82');
      fitTxt('Reach act '+(i+1),x+w-76,y+18.5,72,10.5,C.mute,'left',7.5);
    } else {
      fitTxt((p>0?'In progress':'Just started'),x+w-12,y+18.5,104,10,C.mute,'right',7.5);
    }
  });
  cx.restore();
};

/* ================================================================== */
/*  SECRET AREAS                                                       */
/* ================================================================== */
dSx=function(){
  begin('Secret Areas',()=>{sc='ex'});
  const szDone=A.filter((_,i)=>S.sx&&S.sx[i]).length;
  fitTxt('Beat an act’s boss to open its secret arena. The hidden boss matches your strength.',30,85,590,12,C.sub,'left',8.5);
  fitTxt(szDone+' / '+A.length+' defeated',764,85,150,12,C.gold,'right',9);
  for(let i=0;i<A.length;i++){
    const ok=!!S.cl[i], dn=!!(S.sx&&S.sx[i]);
    const x=30+(i%2)*376, y=100+((i>>1)|0)*64, w=364, h=56;
    rr(x,y,w,h,11);
    cx.fillStyle=dn?'rgba(53,201,125,.06)':ok?'rgba(143,123,245,.08)':'rgba(255,255,255,.025)'; cx.fill();
    rr(x+.5,y+.5,w-1,h-1,10.5);
    cx.strokeStyle=dn?'rgba(53,201,125,.32)':ok?'rgba(143,123,245,.42)':'rgba(255,255,255,.06)'; cx.lineWidth=1; cx.stroke();
    tile(x+10,y+10,36,dn?'✔':ok?'🗝':'🔒',dn?'#8ff0c0':ok?'#c7bfff':'#6b7b92',dn?'rgba(53,201,125,.1)':ok?'rgba(143,123,245,.14)':'rgba(255,255,255,.03)',dn?'rgba(53,201,125,.35)':ok?'rgba(143,123,245,.45)':'rgba(255,255,255,.07)');
    fitTxt(SXN[i],x+56,y+25,220,14.5,dn?'#d7f5e3':ok?C.text:'#8291a6','left',11);
    fitTxt(dn?'Hidden boss defeated':'Secret arena '+(i+1),x+56,y+42,220,10.5,dn?'rgba(143,240,192,.75)':ok?'rgba(199,191,255,.8)':C.mute,'left',8);
    if(dn) badge(x+w-72,y+10,'CLEARED','#8ff0c0','rgba(53,201,125,.14)','rgba(53,201,125,.35)');
    else if(ok){
      rr(x+w-78,y+16,68,24,7); cx.fillStyle='rgba(143,123,245,.18)'; cx.fill();
      rr(x+w-77.5,y+16.5,67,23,6.5); cx.strokeStyle='rgba(143,123,245,.55)'; cx.lineWidth=1; cx.stroke();
      fitTxt('Enter',x+w-44,y+32.5,56,12,'#d9d1ff','center',9);
    } else {
      fitTxt('Clear act '+(i+1),x+w-12,y+31,84,10,C.mute,'right',7.5);
    }
    ui.push([x+OX,y,w,h,ok?()=>secretStart(i):null]);
  }
  cx.restore();
};

/* ================================================================== */
/*  LUCKY SPIN                                                         */
/* ================================================================== */
dSp=function(){
  const spBack=()=>{sc='ex'};
  begin('Lucky Spin',spBack,{back:false});
  if(SP.st==1){ const p=Math.min(1,(T-SP.t0)/200); SP.th=(Math.PI*10-(SP.res+.5)*Math.PI/4)*(1-Math.pow(1-p,3)); if(p>=1)spEnd(); }
  if(SP.st!=1) btn(684,16,86,34,'Back',spBack,'neutral',15);
  const done=S.sp===today();
  const wx=218, wy=246, R=146;
  /* wheel base */
  cx.save();
  cx.fillStyle='rgba(0,0,0,.5)'; cx.beginPath(); cx.arc(wx,wy+5,R+10,0,TAU); cx.fill();
  cx.beginPath(); cx.arc(wx,wy,R+9,0,TAU); cx.fillStyle=lg(0,wy-R-9,0,wy+R+9,'#3a2c16','#1b140a'); cx.fill();
  cx.strokeStyle='rgba(255,196,92,.85)'; cx.lineWidth=2; cx.stroke();
  cx.beginPath(); cx.arc(wx,wy,R+3,0,TAU); cx.strokeStyle='rgba(255,255,255,.14)'; cx.lineWidth=1; cx.stroke();
  cx.beginPath(); cx.arc(wx,wy,R+9,0,TAU); cx.fillStyle='rgba(0,0,0,.0)'; cx.fill();
  /* small rim studs */
  for(let i=0;i<16;i++){
    const a=i*TAU/16+.1;
    cx.fillStyle='#ffcf6a'; cx.beginPath(); cx.arc(wx+Math.cos(a)*(R+5),wy+Math.sin(a)*(R+5),1.9,0,TAU); cx.fill();
  }
  cx.restore();
  /* wedges */
  const cl=['#d64545','#2f7fd6','#8a5cd6','#2fa564','#e88a2e','#5f55c9','#1fa0b0','#d9a520'];
  cx.save(); cx.translate(wx,wy); cx.rotate(SP.st?SP.th:0);
  for(let i=0;i<8;i++){
    const a0=-Math.PI/2+i*Math.PI/4, a1=a0+Math.PI/4;
    cx.fillStyle=cl[i]; cx.beginPath(); cx.moveTo(0,0); cx.arc(0,0,R,a0,a1); cx.closePath(); cx.fill();
    /* subtle shade near hub */
    const sg=cx.createRadialGradient(0,0,18,0,0,R);
    sg.addColorStop(0,'rgba(0,0,0,.28)'); sg.addColorStop(.45,'rgba(0,0,0,0)'); sg.addColorStop(1,'rgba(255,255,255,.10)');
    cx.fillStyle=sg; cx.beginPath(); cx.moveTo(0,0); cx.arc(0,0,R,a0,a1); cx.closePath(); cx.fill();
    cx.strokeStyle='rgba(8,10,16,.35)'; cx.lineWidth=1.5; cx.beginPath(); cx.moveTo(0,0); cx.lineTo(Math.cos(a0)*R,Math.sin(a0)*R); cx.stroke();
    cx.save(); cx.rotate(-Math.PI/2+(i+.5)*Math.PI/4); cx.translate(94,0);
    cx.shadowColor='rgba(0,0,0,.55)'; cx.shadowBlur=3; cx.shadowOffsetY=1;
    if(SPW[i][1]) tx(SPW[i][0],0,5,15,'#fff','center');
    else { icoC('🥋',0,-8,17,'#fff',2); tx('Costume',0,12,10.5,'#fff','center'); }
    cx.restore();
  }
  if(SP.st==2&&SP.msg){
    const a0=-Math.PI/2+SP.res*Math.PI/4;
    cx.strokeStyle='rgba(255,255,255,.95)'; cx.lineWidth=3.5; cx.beginPath(); cx.arc(0,0,R-2,a0+.03,a0+Math.PI/4-.03); cx.stroke();
  }
  cx.restore();
  /* hub */
  cx.save();
  cx.fillStyle='rgba(0,0,0,.45)'; cx.beginPath(); cx.arc(wx,wy+2,35,0,TAU); cx.fill();
  const hg=cx.createRadialGradient(wx-8,wy-10,3,wx,wy,33); hg.addColorStop(0,'#26344c'); hg.addColorStop(1,'#0d1422');
  cx.fillStyle=hg; cx.beginPath(); cx.arc(wx,wy,33,0,TAU); cx.fill();
  cx.strokeStyle='rgba(255,196,92,.9)'; cx.lineWidth=2.4; cx.stroke();
  cx.beginPath(); cx.arc(wx,wy,26,0,TAU); cx.strokeStyle='rgba(255,255,255,.14)'; cx.lineWidth=1; cx.stroke();
  cx.fillStyle='#ffd76e'; cx.font='bold 28px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic'; cx.fillText('৳',wx,wy+9);
  cx.restore();
  /* pointer at the top */
  cx.save();
  cx.fillStyle='rgba(0,0,0,.45)'; cx.beginPath(); cx.moveTo(wx+2,76+4); cx.lineTo(wx-12+2,104+4); cx.lineTo(wx+12+2,104+4); cx.closePath(); cx.fill();
  const pg=cx.createLinearGradient(0,68,0,102); pg.addColorStop(0,'#fff0c2'); pg.addColorStop(.5,'#ffbf45'); pg.addColorStop(1,'#d9800f');
  cx.fillStyle=pg; cx.beginPath(); cx.moveTo(wx,68); cx.lineTo(wx-14,100); cx.lineTo(wx,93); cx.lineTo(wx+14,100); cx.closePath(); cx.fill();
  cx.strokeStyle='rgba(70,42,6,.8)'; cx.lineWidth=1.4; cx.lineJoin='round'; cx.stroke();
  cx.restore();
  fitTxt('One free spin every day',wx,430,220,11,C.mute,'center',8.5);

  /* ---------- right column ---------- */
  panelBox(400,74,364,82,{r:12,fill:'rgba(255,255,255,.03)'});
  tile(412,88,42,'🎁',done?'#8ff0c0':'#ffd98a',done?'rgba(53,201,125,.1)':'rgba(255,176,46,.1)',done?'rgba(53,201,125,.35)':'rgba(255,176,46,.32)');
  fitTxt('DAILY SPIN',464,96,220,9.5,done?'#8ff0c0':C.gold,'left',8);
  const msg=SP.msg||(done?'Come back tomorrow for another spin.':(SP.st==1?'Spinning the wheel…':'Your free spin is ready.'));
  fitTxt(msg,464,118,288,14,SP.msg?'#8ff0c0':done?C.sub:C.text,'left',10);
  fitTxt(SP.msg?'Prize added to your account.':done?'Resets at midnight.':'Prizes: coins or a new costume.',464,138,288,10.5,C.mute,'left',8);
  const canSpin=!done&&SP.st!=1;
  btn(408,168,348,48,SP.st==1?'Spinning…':done?'Come back tomorrow':'SPIN NOW',canSpin?spSpin:null,canSpin?'amber':'neutral',18);
  /* wardrobe */
  sectionCap(404,246,356,'Wardrobe');
  fitTxt('Looks only · no bonuses',764,244,220,10,C.mute,'right',8);
  const wl=['Hero'].concat(SPC.map(c=>c[0]).concat(['Tower Champion']).filter(n=>S.own.includes(n)));
  wl.forEach((n,i)=>{
    const x=404+(i%2)*184, y=262+((i>>1)|0)*34, w=172, h=28, on=best('k')[0]==n;
    btn(x,y,w,h,(on?'★ ':'')+n,()=>{S.eq=S.eq||{};S.eq.k=n;save()},on?'amber':'neutral',12);
  });
  const ly=262+Math.ceil(wl.length/2)*34+6;
  if(ly<420) fitTxt('Win more looks on the wheel.',404,ly+8,340,10.5,C.mute,'left',8.5);
  cx.restore();
};

/* ================================================================== */
/*  SHARE CARD                                                         */
/* ================================================================== */
drawCard=function(g){
  const R=(x,y,w,h,r)=>{ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); };
  let gr=g.createLinearGradient(0,0,800,450); gr.addColorStop(0,'#0a101b'); gr.addColorStop(.55,'#111827'); gr.addColorStop(1,'#1c1408');
  g.fillStyle=gr; g.fillRect(0,0,800,450);
  gr=g.createRadialGradient(690,420,10,690,420,340); gr.addColorStop(0,'rgba(255,150,40,.34)'); gr.addColorStop(1,'rgba(255,150,40,0)');
  g.fillStyle=gr; g.fillRect(0,0,800,450);
  gr=g.createRadialGradient(90,30,10,90,30,300); gr.addColorStop(0,'rgba(59,156,255,.2)'); gr.addColorStop(1,'rgba(59,156,255,0)');
  g.fillStyle=gr; g.fillRect(0,0,800,450);
  /* diagonal texture */
  g.save(); g.globalAlpha=.045; g.strokeStyle='#ffffff'; g.lineWidth=2;
  for(let i=-450;i<800;i+=34){ g.beginPath(); g.moveTo(i,450); g.lineTo(i+450,0); g.stroke(); }
  g.restore();
  /* frames */
  R(14,14,772,422,18); g.strokeStyle='rgba(255,176,46,.85)'; g.lineWidth=2.5; g.stroke();
  R(22,22,756,406,13); g.strokeStyle='rgba(255,255,255,.09)'; g.lineWidth=1; g.stroke();
  /* corner ticks */
  g.strokeStyle='#ffb02e'; g.lineWidth=3; g.lineCap='round';
  [[40,40,1],[760,40,-1]].forEach(c=>{ g.beginPath(); g.moveTo(c[0]+18*c[2],c[1]); g.lineTo(c[0],c[1]); g.lineTo(c[0],c[1]+18); g.stroke(); });
  [[40,410,1,-1],[760,410,-1,-1]].forEach(c=>{ g.beginPath(); g.moveTo(c[0]+18*c[2],c[1]); g.lineTo(c[0],c[1]); g.lineTo(c[0],c[1]-18); g.stroke(); });
  /* header */
  g.textAlign='center'; g.textBaseline='alphabetic';
  g.fillStyle='rgba(0,0,0,.5)'; g.font='bold 50px '+FONT; g.fillText('DESI FIGHTER',402,88);
  gr=g.createLinearGradient(0,44,0,92); gr.addColorStop(0,'#fff3c4'); gr.addColorStop(.5,'#ffc64a'); gr.addColorStop(1,'#e08a1e');
  g.fillStyle=gr; g.font='bold 50px '+FONT; g.fillText('DESI FIGHTER',400,86);
  g.fillStyle='#9fb2cc'; g.font='bold 12px '+FONT; g.fillText('S H A D O W   W A R R I O R   O F   B A N G L A D E S H',400,108);
  g.fillStyle='rgba(255,255,255,.12)'; g.fillRect(170,120,460,1);
  /* name */
  let nm=S.nm||'Fighter', nf=38; g.font='bold '+nf+'px '+FONT;
  if(g.measureText(nm).width>620){ nf=Math.max(22,nf*620/g.measureText(nm).width); }
  g.fillStyle='rgba(0,0,0,.45)'; g.font='bold '+nf+'px '+FONT; g.fillText(nm,401,165);
  g.fillStyle='#ffffff'; g.fillText(nm,400,163);
  /* title chip */
  const tt='★ '+(S.ti||'Newcomer'); g.font='bold 16px '+FONT;
  const tw=g.measureText(tt).width+36;
  R(400-tw/2,178,tw,32,16); g.fillStyle='rgba(255,176,46,.15)'; g.fill(); R(400-tw/2+.5,178.5,tw-1,31,15.5); g.strokeStyle='rgba(255,176,46,.55)'; g.lineWidth=1; g.stroke();
  g.fillStyle='#ffd98a'; g.fillText(tt,400,200);
  /* stats grid */
  const stats=[['CHAPTERS CLEARED',S.cl.filter(x=>x).length+' / '+A.length],['ENEMIES DEFEATED',''+(S.st.k|0)],['BEST COMBO',(S.st.c|0)+' hits'],['BEST SURVIVAL',(S.sb|0)+' waves']];
  stats.forEach((s,i)=>{
    const bx=100+(i%2)*310, by=226+((i/2)|0)*66, bw=290, bh=54;
    R(bx,by,bw,bh,10); g.fillStyle='rgba(255,255,255,.05)'; g.fill(); R(bx+.5,by+.5,bw-1,bh-1,9.5); g.strokeStyle='rgba(255,255,255,.09)'; g.lineWidth=1; g.stroke();
    g.textAlign='left'; g.fillStyle='#9fb2cc'; g.font='bold 11px '+FONT; g.fillText(s[0],bx+16,by+21);
    g.fillStyle='#ffffff'; g.font='bold 21px '+FONT; g.fillText(s[1],bx+16,by+43);
    g.textAlign='center';
  });
  g.fillStyle='#ffd98a'; g.font='bold 16px '+FONT; g.fillText('Can you beat me?',400,408);
};
dSh=function(){
  begin('Share Card',()=>{sc='ex'});
  cx.save(); cx.translate(128,64); cx.scale(.68,.68); drawCard(cx); cx.restore();
  fitTxt(SHm,400,384,650,11.5,'#8ff0c0','center',8);
  btn(210,392,190,36,'Share',shareCard,'green',15);
  btn(412,392,150,36,'Back',()=>{sc='ex'},'neutral',15);
  cx.restore();
};

/* ================================================================== */
/*  INTRO (Dadu explains)                                              */
/* ================================================================== */
dIntro=function(){
  const ti=INT[IX.k][0],[l1,l2]=itx(IX.k);
  IX.t++;
  bg(Math.min(S.un-1,A.length-1)); OX=(W-800)/2;
  cx.save(); cx.translate(OX,0);
  panelBox(24,16,752,418,{r:16,fill:lg(0,16,0,434,'rgba(16,24,39,.97)','rgba(8,13,22,.98)')});
  /* header */
  face(mk(0,{col:'#ffb02e',eye:'#fff',lk:LK.Dadu}),72,64,26);
  fitTxt('DADU EXPLAINS',114,54,240,9.5,C.gold,'left',8);
  fitTxt(ti,114,84,500,26,C.text,'left',16);
  /* demo window */
  cx.save();
  cx.fillStyle='rgba(0,0,0,.35)'; rr(48,108,338,258,12); cx.fill();
  cx.translate(52,112);
  cx.beginPath(); cx.rect(0,0,330,250); cx.clip();
  cx.fillStyle='rgba(18,26,44,.95)'; cx.fillRect(0,0,330,250);
  demo(IX.k,IX.t);
  cx.restore();
  rr(48,108,338,258,10); cx.strokeStyle='rgba(255,176,46,.55)'; cx.lineWidth=1.5; cx.stroke();
  /* briefing text */
  panelBox(402,108,346,258,{r:12,fill:'rgba(255,255,255,.035)'});
  fitTxt('BRIEFING',424,132,160,9.5,C.gold,'left',8);
  const qx=424,qw=304;
  let f1=17,f2=14.5,l1s=[],l2s=[],tot=0;
  for(let k=0;k<24;k++){
    l1s=paraLines(l1,f1,qw); l2s=l2?paraLines(l2,f2,qw):[];
    tot=l1s.length*f1*1.4+(l2s.length?(12+l2s.length*f2*1.38):0);
    if(tot<=192||f1<=11) break;
    f1-=.5; f2=Math.max(10.5,f2-.4);
  }
  cx.save(); cx.textAlign='left'; cx.textBaseline='alphabetic';
  cx.font='600 '+f1+'px '+FONT; cx.fillStyle=C.text;
  l1s.forEach((ln,i)=>cx.fillText(ln,qx,158+i*f1*1.4));
  if(l2s.length){
    cx.font='600 '+f2+'px '+FONT; cx.fillStyle=C.sub;
    const y0=158+l1s.length*f1*1.4+6;
    l2s.forEach((ln,i)=>cx.fillText(ln,qx,y0+(i+1)*f2*1.38));
  }
  cx.restore();
  /* actions */
  btn(402,378,176,42,'Replay',()=>speak(l1+' '+l2,'Dadu',1),'neutral',15);
  icoC('🔊',434,399,17,C.sub);
  btn(592,378,186,42,'Let’s go',()=>{
    if(!IX) return;
    const f=IX.fn; IX=null;
    try{ SY&&SY.cancel(); window.vq=0; window.vsp=0; }catch(e){}
    f();
  },'amber',16);
  icoC('▶',750,399,12,'#ffffff',2.2);
  fitTxt('Replay repeats Dadu’s voice-over',52,405,320,10.5,C.mute,'left',8);
  cx.restore();
};

/* ================================================================== */
/*  STORY DIALOGUE                                                     */
/* ================================================================== */
dStory=function(){
  bg(dlg.b); OX=(W-800)/2;
  ui.push([0,0,W,H,nx]);
  cx.save(); cx.translate(OX,0);
  /* bottom scrim helps the dialogue card sit on any scene */
  let g=cx.createLinearGradient(0,220,0,H); g.addColorStop(0,'rgba(4,7,13,0)'); g.addColorStop(.55,'rgba(4,7,13,.55)'); g.addColorStop(1,'rgba(4,7,13,.9)');
  cx.fillStyle=g; cx.fillRect(-OX,220,W,H-220);
  const who=dlg.l[dlg.i][0], t=dlg.l[dlg.i][1];
  /* portrait glow + face */
  const pg=cx.createRadialGradient(112,200,10,112,200,96); pg.addColorStop(0,'rgba(255,176,46,.22)'); pg.addColorStop(1,'rgba(255,176,46,0)');
  cx.fillStyle=pg; cx.beginPath(); cx.arc(112,200,96,0,TAU); cx.fill();
  face(mk(0,{col:'#ffb02e',eye:'#fff',lk:LK[who]||LK.Dadu}),112,204,60);
  /* dialogue card */
  panelBox(28,282,744,150,{r:16,fill:lg(0,282,0,432,'rgba(16,24,39,.97)','rgba(8,13,22,.98)')});
  const name=L(who);
  const nw=Math.max(84,txtW(name,14)+34);
  rr(56,266,nw,30,8); cx.fillStyle=lg(0,266,0,296,'#f0a232','#c97914'); cx.fill();
  rr(56.5,266.5,nw-1,29,7.5); cx.strokeStyle='rgba(255,230,173,.55)'; cx.lineWidth=1; cx.stroke();
  fitTxt(name,56+nw/2,286.5,nw-16,14,'#22160a','center',10);
  wrap(t,60,316,680,27);
  fitTxt('Tap anywhere to continue',748,416,220,10.5,C.mute,'right',8);
  icoC('▶',754,411,9,C.gold,2.2);
  btn(690,14,88,34,'Skip',()=>dlg.cb(),'neutral',14);
  cx.restore();
};

/* ================================================================== */
/*  SAVE CODE                                                          */
/* ================================================================== */
dCode=function(){
  const hideCode=()=>{ if(CTA) CTA.style.display='none'; };
  begin('Save code',()=>{hideCode();sc='set'});
  fitTxt('Keep this code safe (Notes, or a WhatsApp message to yourself).',400,86,700,12.5,C.sub,'center',9);
  fitTxt('To restore: clear the box, paste your code and tap Load.',400,104,700,12,C.sub,'center',9);
  panelBox(170,114,460,164,{r:12,fill:'rgba(6,10,17,.55)'});
  if(!CTA){
    CTA=document.createElement('textarea');
    CTA.spellcheck=false; CTA.autocomplete='off'; CTA.id='save-code';
    CTA.addEventListener('keydown',e=>e.stopPropagation());
    CTA.addEventListener('keyup',e=>e.stopPropagation());
    document.body.appendChild(CTA);
    CTA.value=mkCode();
  }
  const cv=document.querySelector('canvas'),r=cv.getBoundingClientRect(),k=Math.min(r.width/W,r.height/H),ox=r.left+(r.width-W*k)/2,oy=r.top+(r.height-H*k)/2;
  const fx=180,fy=124,fw=440,fh=144;
  CTA.style.display='block';
  CTA.style.left=(ox+(OX+fx)*k)+'px';
  CTA.style.top=(oy+fy*k)+'px';
  CTA.style.width=fw*k+'px';
  CTA.style.height=fh*k+'px';
  CTA.style.fontSize=Math.max(11,12.5*k)+'px';
  btn(170,290,150,42,'Copy',()=>{
    CTA.focus(); CTA.select();
    let ok=0; try{ ok=document.execCommand('copy') }catch(e){}
    try{ navigator.clipboard&&navigator.clipboard.writeText(CTA.value).catch(()=>{}) }catch(e){}
    CTm=ok?'Copied!':'Select the text and copy it';
  },'green',15);
  btn(332,290,168,42,'Load code',()=>{
    if(loadCode(CTA.value)){ CTA.style.display='none'; hub(); }
    else CTm='That code is not valid';
  },'amber',15);
  btn(512,290,112,42,'Back',()=>{ CTA.style.display='none'; sc='set'; },'neutral',15);
  if(CTm){
    const okc=CTm==='Copied!';
    const col=okc?'#8ff0c0':CTm==='That code is not valid'?'#ff9d9d':'#ffd98a';
    cx.fillStyle=okc?'rgba(53,201,125,.14)':CTm==='That code is not valid'?'rgba(239,91,91,.14)':'rgba(255,176,46,.14)';
    const bw=Math.min(620,txtW(CTm,13.5)+46);
    rr(400-bw/2,350,bw,30,15); cx.fill();
    if(okc) icoC('✔',400-bw/2+20,365,12,col,2.6);
    else { cx.fillStyle=col; cx.beginPath(); cx.arc(400-bw/2+20,365,7,0,TAU); cx.fill(); cx.fillStyle='#1a1206'; cx.font='bold 11px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic'; cx.fillText('!',400-bw/2+20,369); }
    fitTxt(CTm,400-bw/2+34,369.5,bw-46,13.5,col,'left',9);
  } else {
    fitTxt('Your progress is saved on this device. Use this code to move it to another device.',400,367,640,11.5,C.mute,'center',8.5);
  }
  fitTxt('Anyone with this code can load your progress · keep it private',400,402,640,10.5,C.mute,'center',8);
  cx.restore();
};

/* ================================================================== */
/*  MINI-GAMES (Rickshaw Dash · Kite Cutting · Cricket Throw)          */
/* ================================================================== */
dMg=function(){
  if(!MG) mgStart('r');
  const m=MG;
  let n=0; while(m.lt<T&&n++<6){ mgStep(); m.lt++; }
  m.lt=T;
  OX=(W-800)/2;
  /* full-screen tap zones: left half = up, right half = down / throw */
  ui.push([0,0,W/2,H,()=>mgIn(-1)]);
  ui.push([W/2,0,W/2,H,()=>mgIn(1)]);
  cx.save(); cx.translate(OX,0);
  const bestS=(S.mg&&S.mg[m.k])|0;
  const kt=m.k==='k';
  if(m.k!=='c'){
    /* ---------- lane games ---------- */
    let g=cx.createLinearGradient(0,0,0,H);
    if(kt){ g.addColorStop(0,'#0b2b4c'); g.addColorStop(.5,'#14578a'); g.addColorStop(1,'#0c3154'); }
    else { g.addColorStop(0,'#19110c'); g.addColorStop(.45,'#2c1e13'); g.addColorStop(1,'#150e0a'); }
    cx.fillStyle=g; cx.fillRect(-OX,0,W,H);
    if(kt){
      /* sun + drifting clouds */
      const sg=cx.createRadialGradient(660,66,4,660,66,58); sg.addColorStop(0,'rgba(255,236,180,.55)'); sg.addColorStop(1,'rgba(255,236,180,0)');
      cx.fillStyle=sg; cx.beginPath(); cx.arc(660,66,58,0,TAU); cx.fill();
      cx.fillStyle='rgba(255,240,200,.75)'; cx.beginPath(); cx.arc(660,66,20,0,TAU); cx.fill();
      cx.fillStyle='rgba(255,255,255,.10)';
      for(let i=0;i<3;i++){
        const cxx=((T*.35+i*300)%1000)-100, cyy=84+i*12, cw=90+i*22;
        cx.beginPath(); cx.ellipse(cxx,cyy,cw*.5,11,0,0,TAU); cx.ellipse(cxx+cw*.3,cyy-6,cw*.32,10,0,0,TAU); cx.ellipse(cxx-cw*.3,cyy+3,cw*.28,8,0,0,TAU); cx.fill();
      }
    } else {
      /* distant city silhouette */
      cx.fillStyle='rgba(8,8,12,.55)';
      const bs=[[0,56,70],[80,34,54],[150,70,84],[240,42,60],[310,26,50],[372,64,74],[460,38,60],[530,58,80],[622,30,52],[690,48,64],[752,40,60]];
      bs.forEach(b=>cx.fillRect(b[0],112-b[1],b[2],b[1]));
      cx.fillStyle='rgba(255,196,92,.35)';
      bs.forEach((b,i)=>{ for(let q=0;q<3;q++) cx.fillRect(b[0]+8+q*14,112-b[1]+10+((i+q)%3)*11,5,6); });
    }
    /* playfield bands */
    cx.fillStyle=kt?'rgba(6,20,38,.42)':'rgba(10,8,6,.45)'; cx.fillRect(0,112,800,284);
    cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(0,112,800,1.5); cx.fillRect(0,394.5,800,1.5);
    /* separator dashes */
    const off=-(T*6)%56;
    cx.save(); cx.strokeStyle=kt?'rgba(255,255,255,.24)':'rgba(255,240,210,.24)'; cx.lineWidth=3; cx.setLineDash([26,30]); cx.lineDashOffset=off;
    [210,300].forEach(y=>{ cx.beginPath(); cx.moveTo(0,y); cx.lineTo(800,y); cx.stroke(); });
    cx.restore();
    /* active lane highlight */
    const ly=125+m.l*90;
    cx.fillStyle=kt?'rgba(255,255,255,.085)':'rgba(255,176,46,.10)'; cx.fillRect(0,ly,800,80);
    cx.fillStyle=kt?'rgba(255,255,255,.26)':'rgba(255,176,46,.38)'; cx.fillRect(0,ly,800,1.5); cx.fillRect(0,ly+78.5,800,1.5);
    /* player */
    const py=ly+40;
    cx.fillStyle='rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(140,py+27,25,6,0,0,TAU); cx.fill();
    const glow=cx.createRadialGradient(140,py,4,140,py,40); glow.addColorStop(0,kt?'rgba(255,224,138,.28)':'rgba(255,176,46,.3)'); glow.addColorStop(1,'rgba(255,176,46,0)');
    cx.fillStyle=glow; cx.beginPath(); cx.arc(140,py,40,0,TAU); cx.fill();
    cx.fillStyle=kt?'rgba(255,224,138,.16)':'rgba(255,176,46,.18)'; cx.beginPath(); cx.arc(140,py,27,0,TAU); cx.fill();
    cx.strokeStyle=kt?'rgba(255,224,138,.75)':'rgba(255,196,92,.8)'; cx.lineWidth=1.6; cx.beginPath(); cx.arc(140,py,27,0,TAU); cx.stroke();
    icoC(kt?'🪁':'🛺',140,py,36,'#ffe08a',1.9);
    /* obstacles */
    for(const o of m.o){
      if(o.x<-50||o.x>850) continue;
      const oy=125+o.l*90+40;
      const col=o.e==='🐄'?'#f1f5fb':o.e==='🚌'?'#ffd76a':o.e==='🚗'?'#ff9f7a':o.e==='🦅'?'#e8eef8':'#ff8f9b';
      cx.fillStyle='rgba(0,0,0,.32)'; cx.beginPath(); cx.ellipse(o.x,oy+22,20,5,0,0,TAU); cx.fill();
      icoC(o.e,o.x,oy,o.e==='🚌'?44:38,col,1.9);
    }
    /* HUD */
    panelBox(16,12,242,58,{r:12,fill:'rgba(9,14,24,.86)',shadow:false});
    fitTxt(kt?'KITE CUTTING':'RICKSHAW DASH',30,31,150,9.5,C.gold,'left',8);
    fitTxt('Score '+m.s,30,56,150,21,C.text,'left',13);
    fitTxt('BEST',198,30,44,8.5,C.mute,'left',7);
    fitTxt(''+bestS,198,52,48,17,'#ffd98a','left',10);
    if(!m.over) btn(690,12,94,34,'Quit',()=>{sc='ex'},'neutral',14);
    fitTxt(kt?'Cut the rival kites and avoid the birds  ·  left half: up  ·  right half: down':'Dodge the traffic  ·  left half: up  ·  right half: down',400,429,700,12,C.sub,'center',8.5);
  } else {
    /* ---------- cricket throw ---------- */
    let g=cx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#0b291b'); g.addColorStop(.45,'#175232'); g.addColorStop(1,'#0c2c1c');
    cx.fillStyle=g; cx.fillRect(-OX,0,W,H);
    g=cx.createRadialGradient(400,110,20,400,180,430); g.addColorStop(0,'rgba(255,240,190,.18)'); g.addColorStop(1,'rgba(255,240,190,0)');
    cx.fillStyle=g; cx.fillRect(-OX,0,W,H);
    /* pitch strip */
    cx.beginPath(); cx.moveTo(318,96); cx.lineTo(482,96); cx.lineTo(606,450); cx.lineTo(194,450); cx.closePath();
    cx.fillStyle='rgba(196,224,150,.12)'; cx.fill();
    cx.strokeStyle='rgba(255,255,255,.08)'; cx.lineWidth=1.5; cx.stroke();
    cx.fillStyle='rgba(255,255,255,.22)'; cx.fillRect(318,166,164,1.5);
    /* target guide below stumps */
    cx.save(); cx.strokeStyle='rgba(255,255,255,.16)'; cx.lineWidth=1.5; cx.setLineDash([5,8]);
    cx.beginPath(); cx.moveTo(m.tx,172); cx.lineTo(m.tx,392); cx.stroke(); cx.restore();
    /* stumps */
    cx.fillStyle='rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(m.tx,163,22,5,0,0,TAU); cx.fill();
    for(const dx of [-10,0,10]){
      rr(m.tx+dx-2.6,118,5.2,42,2.4); cx.fillStyle='#f3e3b5'; cx.fill();
      rr(m.tx+dx-2.1,118.5,4.2,41,2); cx.strokeStyle='rgba(120,90,30,.45)'; cx.lineWidth=1; cx.stroke();
    }
    rr(m.tx-12.5,114,11,4.4,2); cx.fillStyle='#ffd98a'; cx.fill();
    rr(m.tx+1.5,114,11,4.4,2); cx.fillStyle='#ffd98a'; cx.fill();
    /* batter */
    cx.fillStyle='rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(m.ax,424,25,6,0,0,TAU); cx.fill();
    const bg2=cx.createRadialGradient(m.ax,398,4,m.ax,398,38); bg2.addColorStop(0,'rgba(255,196,92,.3)'); bg2.addColorStop(1,'rgba(255,176,46,0)');
    cx.fillStyle=bg2; cx.beginPath(); cx.arc(m.ax,398,38,0,TAU); cx.fill();
    cx.fillStyle='rgba(255,176,46,.18)'; cx.beginPath(); cx.arc(m.ax,398,25,0,TAU); cx.fill();
    cx.strokeStyle='rgba(255,196,92,.82)'; cx.lineWidth=1.6; cx.beginPath(); cx.arc(m.ax,398,25,0,TAU); cx.stroke();
    icoC('🏏',m.ax,398,34,'#ffe08a',1.9);
    /* ball */
    if(m.b){
      const bx=m.b.x,by=m.b.y;
      cx.save();
      const tg=cx.createLinearGradient(0,by-8,0,by+8); tg.addColorStop(0,'#ffffff'); tg.addColorStop(1,'#cfd6e2');
      cx.fillStyle='rgba(0,0,0,.3)'; cx.beginPath(); cx.arc(bx+1.5,by+2.5,9.5,0,TAU); cx.fill();
      cx.fillStyle=tg; cx.beginPath(); cx.arc(bx,by,9.5,0,TAU); cx.fill();
      cx.strokeStyle='rgba(120,132,150,.55)'; cx.lineWidth=1; cx.stroke();
      cx.strokeStyle='#e0484d'; cx.lineWidth=1.6; cx.beginPath(); cx.moveTo(bx,by-8.5); cx.quadraticCurveTo(bx+4,by,bx,by+8.5); cx.stroke();
      cx.restore();
    }
    /* feedback message */
    if(m.m){
      const mc=m.m==='MISS'?'#ff9d9d':m.m==='PERFECT!'?'#ffd76e':'#8ff0c0';
      cx.save(); cx.font='bold 32px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic';
      cx.fillStyle='rgba(0,0,0,.55)'; cx.fillText(L(m.m),402,254);
      cx.fillStyle=mc; cx.fillText(L(m.m),400,252); cx.restore();
    }
    /* HUD */
    panelBox(16,12,206,58,{r:12,fill:'rgba(9,14,24,.86)',shadow:false});
    fitTxt('CRICKET THROW',30,31,160,9.5,C.gold,'left',8);
    fitTxt('Score '+m.s,30,56,160,21,C.text,'left',13);
    panelBox(232,12,152,58,{r:12,fill:'rgba(9,14,24,.86)',shadow:false});
    fitTxt('BALLS LEFT',246,31,120,9.5,C.mute,'left',8);
    for(let i=0;i<8;i++){
      cx.beginPath(); cx.arc(252+i*15,49,4.6,0,TAU);
      cx.fillStyle=i<8-m.n?'#ffb02e':'rgba(255,255,255,.14)'; cx.fill();
    }
    panelBox(394,12,114,58,{r:12,fill:'rgba(9,14,24,.86)',shadow:false});
    fitTxt('BEST',408,31,80,9.5,C.mute,'left',8);
    fitTxt(''+bestS,408,53,80,18,'#ffd98a','left',11);
    if(!m.over) btn(690,12,94,34,'Quit',()=>{sc='ex'},'neutral',14);
    fitTxt('Tap anywhere to release the ball toward the stumps',400,429,700,12,C.sub,'center',8.5);
  }
  /* ---------- game over overlay ---------- */
  if(m.over){
    cx.fillStyle='rgba(4,7,13,.72)'; cx.fillRect(-OX,0,W,H);
    panelBox(220,100,360,258,{r:16,fill:lg(0,100,0,358,'rgba(22,31,48,.985)','rgba(11,17,29,.99)')});
    rr(372,100,56,4,2); cx.fillStyle=C.gold; cx.fill();
    fitTxt('Game Over',400,147,300,26,C.text,'center',18);
    fitTxt(m.k==='r'?'Rickshaw Dash':m.k==='k'?'Kite Cutting':'Cricket Throw',400,168,300,11.5,C.gold,'center',8.5);
    /* score + best tiles */
    rr(240,182,150,58,10); cx.fillStyle='rgba(255,255,255,.04)'; cx.fill();
    rr(240.5,182.5,149,57,9.5); cx.strokeStyle='rgba(255,255,255,.08)'; cx.lineWidth=1; cx.stroke();
    fitTxt('SCORE',256,202,110,9.5,C.mute,'left',8);
    fitTxt(''+m.s,256,228,118,26,'#ffe6ad','left',18);
    rr(410,182,150,58,10); cx.fillStyle='rgba(255,255,255,.04)'; cx.fill();
    rr(410.5,182.5,149,57,9.5); cx.strokeStyle='rgba(255,255,255,.08)'; cx.lineWidth=1; cx.stroke();
    fitTxt('BEST',426,202,110,9.5,C.mute,'left',8);
    fitTxt(''+bestS,426,228,118,26,C.text,'left',18);
    /* reward chip */
    const rtxt='+'+m.r+' coins', rw=txtW(rtxt,13.5), tot=16+8+rw;
    rr(400-tot/2-10,252,tot+20,28,14); cx.fillStyle='rgba(53,201,125,.14)'; cx.fill();
    rr(400-tot/2-9.5,252.5,tot+19,27,13.5); cx.strokeStyle='rgba(53,201,125,.45)'; cx.lineWidth=1; cx.stroke();
    coin(400-tot/2+8,266,7.5);
    fitTxt(rtxt,400-tot/2+20,270.5,rw+6,13.5,'#8ff0c0','left',9.5);
    btn(240,296,150,42,'Again',()=>mgStart(m.k),'green',15);
    btn(410,296,150,42,'Back',()=>{sc='ex'},'neutral',15);
  }
  cx.restore();
};

/* ================================================================== */
/*  IN-FIGHT UPGRADE PICKER                                            */
/* ================================================================== */
dFightUp=function(){
  dFight();
  if(!G.upc){
    if(G.res){ resultOverlay(); return; }
    if(G.pz && !G.cl){ pauseOverlay(); return; }
    return;
  }
  ui.length=0;
  const cw0=W/2;
  cx.save();
  cx.fillStyle='rgba(4,7,13,.76)'; cx.fillRect(0,0,W,H);
  fitTxt('LEVEL UP',cw0,80,300,11,C.gold,'center',8.5);
  fitTxt('Choose an upgrade',cw0,114,560,28,C.text,'center',18);
  fitTxt('Pick one card to power up for the rest of this fight',cw0,135,460,12,C.sub,'center',9);
  const UPI={ud:'⚔️',udef:'🛡️',ul:'❤',us:'⚡',uc:'🎁',uw:'❤'};
  const UPT={ud:'red',udef:'blue',ul:'green',us:'amber',uc:'gold',uw:'green'};
  const cw=214, ch=208, gap=18, sx=cw0-(3*cw+2*gap)/2, sy=154;
  G.upc.forEach((u,i)=>{
    const lv=(G.lv&&G.lv[u[0]])|0;
    const x=sx+i*(cw+gap), y=sy, pal=vcol(UPT[u[0]]||'blue');
    cx.save();
    cx.fillStyle='rgba(0,0,0,.45)'; rr(x,y+5,cw,ch,15); cx.fill();
    rr(x,y,cw,ch,15); cx.fillStyle=lg(0,y,0,y+ch,'rgba(24,33,53,.985)','rgba(11,17,29,.99)'); cx.fill();
    rr(x+.5,y+.5,cw-1,ch-1,14.5); cx.strokeStyle='rgba(255,255,255,.10)'; cx.lineWidth=1; cx.stroke();
    /* tone accent bar + glow wash */
    const wash=cx.createLinearGradient(0,y,0,y+86); wash.addColorStop(0,pal[2]+'26'); wash.addColorStop(1,pal[2]+'00');
    rr(x+1,y+1,cw-2,86,14); cx.fillStyle=wash; cx.fill();
    rr(x+20,y+11,cw-40,3,1.5); cx.fillStyle=pal[2]; cx.fill();
    /* icon medallion */
    const mx=x+cw/2, my=y+56;
    cx.fillStyle=pal[1]+'55'; cx.beginPath(); cx.arc(mx,my,29,0,TAU); cx.fill();
    cx.strokeStyle=pal[2]+'AA'; cx.lineWidth=1.6; cx.beginPath(); cx.arc(mx,my,29,0,TAU); cx.stroke();
    icoC(UPI[u[0]]||'⚡',mx,my,28,'#ffffff',1.9);
    /* name + effect */
    fitTxt(u[1],mx,y+108,cw-24,17,C.text,'center',12);
    fitTxt(u[2],mx,y+130,cw-24,12.5,'#cfdcf0','center',9);
    if(u[0]!=='uw'){
      const px0=mx-70, py=y+148;
      for(let q=0;q<5;q++){
        rr(px0+q*29,py,24,6,3);
        cx.fillStyle=q<lv?pal[2]:q===lv?pal[2]+'88':'rgba(255,255,255,.10)'; cx.fill();
      }
      fitTxt('Level '+lv+'  ›  '+(lv+1)+' of 5',mx,y+176,cw-24,11.5,C.sub,'center',8.5);
    } else {
      fitTxt('Instant heal  ·  +40% health',mx,y+168,cw-24,11.5,'#8ff0c0','center',8.5);
    }
    /* choose pill */
    rr(x+57,y+182,cw-114,20,10); cx.fillStyle=pal[1]+'44'; cx.fill();
    rr(x+57.5,y+182.5,cw-114-1,19,9.5); cx.strokeStyle=pal[2]+'88'; cx.lineWidth=1; cx.stroke();
    fitTxt('CHOOSE',mx,y+195.5,cw-124,9.5,'#ffffff','center',8);
    cx.restore();
    ui.push([x,y,cw,ch,()=>upApply(u)]);
  });
  cx.restore();
};

/* ================================================================== */
/*  FIGHT OVERLAYS (pause · result · combo guide · quick chat)        */
/* ================================================================== */
let pauseGfx=false;
function gfxFn(){return GFX_LABELS[Math.max(0,Math.min(4,((S.gq|0)||2)-1))]}
function pauseGfxOverlay(){
  cx.fillStyle='rgba(0,0,0,.72)'; cx.fillRect(0,0,W,H);
  const w=420,h=336,x=Math.round(W/2-w/2),y=Math.round(H/2-h/2);
  panelBox(x,y,w,h,{r:16,fill:lg(0,y,0,y+h,'rgba(20,28,46,.99)','rgba(10,15,26,.995)')});
  fitTxt('GRAPHIC QUALITY',x+w/2,y+34,w,12,C.gold,'center',9);
  fitTxt('Background detail and combat effects',x+w/2,y+54,w,11,C.sub,'center',8.5);
  for(let i=0;i<5;i++){
    const yy=y+80+i*40,on=(S.gq|0)===i+1;
    rr(x+24,yy,w-48,34,10); cx.fillStyle=on?'rgba(255,176,46,.14)':'rgba(255,255,255,.04)'; cx.fill();
    rr(x+24.5,yy+.5,w-49,33,9.5); cx.strokeStyle=on?'rgba(255,176,46,.6)':'rgba(255,255,255,.1)'; cx.lineWidth=1; cx.stroke();
    fitTxt((i+1)+'  ·  '+GFX_LABELS[i],x+42,yy+23,w-100,14,on?C.text:C.sub,'left',10);
    if(on){cx.fillStyle=C.gold;cx.font='bold 14px '+FONT;cx.textAlign='right';cx.fillText('✔',x+w-50,yy+24);}
    ui.push([x+24,yy,w-48,34,()=>{S.gq=i+1;save();pauseGfx=false}]);
  }
  btn(x+w/2-70,y+h-52,140,36,'Back',()=>{pauseGfx=false},'neutral',14);
}

function pauseOverlay(){
  ui.length=0;
  const g=cx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0a101d'); g.addColorStop(1,'#05080f');
  cx.fillStyle=g; cx.fillRect(0,0,W,H);
  const hg=cx.createRadialGradient(W/2,0,10,W/2,0,520); hg.addColorStop(0,'rgba(59,156,255,.14)'); hg.addColorStop(1,'rgba(59,156,255,0)');
  cx.fillStyle=hg; cx.fillRect(0,0,W,H);
  cx.save(); cx.globalAlpha=.035; cx.strokeStyle='#fff'; cx.lineWidth=2;
  for(let i=-450;i<W;i+=40){ cx.beginPath(); cx.moveTo(i,H); cx.lineTo(i+450,0); cx.stroke(); }
  cx.restore();
  const pw=340, ph=396, px=Math.round(W/2-pw/2), py=44;
  panelBox(px,py,pw,ph,{r:16,fill:lg(0,py,0,py+ph,'rgba(20,28,46,.99)','rgba(10,15,26,.995)')});
  rr(W/2-22,py,44,4,2); cx.fillStyle=C.gold; cx.fill();
  /* pause mark */
  cx.fillStyle='rgba(255,176,46,.10)'; cx.beginPath(); cx.arc(W/2,py+50,25,0,TAU); cx.fill();
  cx.strokeStyle='rgba(255,176,46,.45)'; cx.lineWidth=1.5; cx.beginPath(); cx.arc(W/2,py+50,25,0,TAU); cx.stroke();
  rr(W/2-9,py+40,6.5,20,2); cx.fillStyle=C.gold; cx.fill();
  rr(W/2+2.5,py+40,6.5,20,2); cx.fill();
  fitTxt('PAUSED',W/2,py+104,280,25,C.text,'center',17);
  fitTxt('Take a breath — the fight waits for you.',W/2,py+125,290,11.5,C.sub,'center',8.5);
  btn(px+42,py+146,pw-84,44,'Resume',()=>{G.pz=0;pauseGfx=false},'green',17);
  btn(px+42,py+198,pw-84,40,'Controls & Guide',()=>{G.cl=4;pauseGfx=false},'neutral',15);
  btn(px+42,py+246,pw-84,40,'Music: '+(mus?'ON':'OFF'),()=>{mus=!mus;ac()},'neutral',15);
  btn(px+42,py+294,pw-84,40,'Graphics: '+gfxFn(),()=>{pauseGfx=true},'neutral',15);
  btn(px+42,py+340,pw-84,40,'Quit to Home',()=>{pauseGfx=false;hub()},'red',15);
  if(pauseGfx)pauseGfxOverlay();
}

function resultOverlay(){
  ui.length=0;
  const win=G.res==1, mid=W/2;
  const g=cx.createLinearGradient(0,0,0,H); g.addColorStop(0,win?'#0d1526':'#180e13'); g.addColorStop(1,'#05080e');
  cx.fillStyle=g; cx.fillRect(0,0,W,H);
  const rg=cx.createRadialGradient(mid,70,10,mid,70,560); rg.addColorStop(0,win?'rgba(255,176,46,.22)':'rgba(239,91,91,.18)'); rg.addColorStop(1,'rgba(0,0,0,0)');
  cx.fillStyle=rg; cx.fillRect(0,0,W,H);
  cx.save(); cx.globalAlpha=.04; cx.strokeStyle='#fff'; cx.lineWidth=2;
  for(let i=-450;i<W;i+=44){ cx.beginPath(); cx.moveTo(i,H); cx.lineTo(i+450,0); cx.stroke(); }
  cx.restore();
  const cw=540, win2=win, ch=win?296:252, x=Math.round(mid-cw/2), y=Math.round((H-ch)/2)-4;
  panelBox(x,y,cw,ch,{r:18,fill:lg(0,y,0,y+ch,win?'rgba(24,33,52,.99)':'rgba(30,21,28,.99)','rgba(9,13,22,.995)')});
  rr(mid-30,y,60,4,2); cx.fillStyle=win?C.gold:'#ef5b5b'; cx.fill();
  /* emblem */
  const ey=y+46;
  cx.fillStyle=win?'rgba(255,176,46,.12)':'rgba(239,91,91,.12)'; cx.beginPath(); cx.arc(mid,ey,27,0,TAU); cx.fill();
  cx.strokeStyle=win?'rgba(255,176,46,.5)':'rgba(239,91,91,.5)'; cx.lineWidth=1.6; cx.beginPath(); cx.arc(mid,ey,27,0,TAU); cx.stroke();
  icoC(win?'🏆':'💔',mid,ey,24,win?'#ffd98a':'#ff9d9d',1.8);
  /* title + subtitle */
  const title=win?'VICTORY!':(G.sv==2?'BOSS RUSH OVER':(G.sv||G.csv)?'SURVIVAL OVER':'DEFEATED');
  fitTxt(title,mid,y+100,460,34,win?'#ffcf6a':'#ff8f8f','center',21);
  const rt=rtl()||'';
  const sub=win?(G.sv==1?'TOWER CONQUERED!  ·  Earned '+(G.svc||0)+' ৳':G.sv?'Bosses defeated: '+G.n+'  ·  Earned '+(G.svc||0)+' ৳':G.coop?'Raid cleared together!':G.tn?(G.tn.m>=9&&tnProg(G.tn.a)>=10?'Tournament complete! Next chapter can unlock':'Match '+(G.tn.m+1)+' of 10 won'):'Rounds '+G.pw+' - '+G.ew)
    :(G.sv?((G.sv==2?'Bosses defeated: ':'Floors cleared: ')+G.n+'  ·  Earned: '+(G.svc||0)+' ৳  ·  Best: '+(G.sv==2?S.br||0:S.sb||0)):(rt||'Better luck next round — you keep everything you earned.'));
  fitTxt(sub,mid,y+122,480,13,C.sub,'center',9.5);
  let msgY;
  if(win){
    /* reward plaque */
    const rtxt='+'+G.rw+' ৳';
    cx.save(); cx.font='bold 20px '+FONT; const tw=cx.measureText(rtxt).width;
    const pw=Math.max(170,tw+66), px=mid-pw/2, py=y+138;
    rr(px,py,pw,34,11); cx.fillStyle='rgba(255,176,46,.10)'; cx.fill();
    rr(px+.5,py+.5,pw-1,33,10.5); cx.strokeStyle='rgba(255,176,46,.4)'; cx.lineWidth=1; cx.stroke();
    coin(px+26,py+17,9.5);
    cx.fillStyle='#ffe6ad'; cx.textAlign='left'; cx.textBaseline='alphabetic'; cx.fillText(rtxt,px+44,py+24);
    cx.restore();
    if(rt) fitTxt(rt,mid,y+192,470,12,'#9fd8ff','center',9);
    msgY=rt?y+212:y+194;
  } else {
    if(G.sv&&rt) fitTxt(rt,mid,y+142,470,12,'#9fd8ff','center',9);
    msgY=G.sv?y+164:y+148;
  }
  const msgs=[];
  if((G.net||G.coop)&&NT.rmq) msgs.push(['Your friend wants a rematch!','#ffd98a']);
  if(G.left) msgs.push([G.coop?'FRIEND LEFT':'OPPONENT LEFT','#ff8a80']);
  if(G.tnHint) msgs.push(['Win the Tournament to unlock the next chapter!','#ffd98a']);
  msgs.slice(0,2).forEach((m,i)=>fitTxt(m[0],mid,msgY+i*19,470,12.5,m[1],'center',9.5));
  /* actions */
  const by=y+ch-60;
  if(win){
    if(G.net||G.coop){
      btn(mid-234,by,224,46,NT.rq>NT.rd?'Waiting…':'Rematch',rematch,'green',16);
      btn(mid+10,by,224,46,'Home',hub,'neutral',16);
    } else if(G.tn){
      btn(mid-234,by,224,46,G.tn.m<9?'Next match':'Tournament',()=>G.tn.m<9?tnStart(G.tn.a,G.tn.m+1):(sc='tn'),'green',16);
      btn(mid+10,by,224,46,'Home',hub,'neutral',16);
    } else {
      const lbl=G.sv||G.sx!=null?'Back home':G.boss?'Continue story':'Next fight';
      btn(mid-140,by,280,46,lbl,()=>G.sv||G.sx!=null?hub():G.boss?talk(OUT[G.a],G.a,hub):go(G.a,G.i+1),'green',17);
    }
  } else {
    const rlbl=G.net||G.coop?(NT.rq>NT.rd?'Waiting…':'Rematch'):'Retry';
    const rfn=()=>G.net||G.coop?rematch():G.tn?tnStart(G.tn.a,G.tn.m):G.sv==2?rush():G.sv?(G.fin?finaleOnly():surv()):G.sx!=null?secretStart(G.sx):fight(G.a,G.i);
    btn(mid-234,by,224,46,rlbl,rfn,(G.net||G.coop)?'green':'amber',16);
    btn(mid+10,by,224,46,'Home',hub,'neutral',16);
  }
  fitTxt(win?(G.rw>0?'Rewards have been added to your account.':'Well fought, Shaheen.'):'Tip: upgrade your gear in the Store before the next run.',mid,y+ch+28,560,11.5,C.mute,'center',9);
}

comboList=function(){
  const pg=G.cl, L2={p:'Punch',k:'Kick',s:'Slide',a:'Air Kick',f:'Fly Punch'};
  cx.fillStyle='rgba(4,7,13,.82)'; cx.fillRect(0,0,W,H);
  const cw=684, ch=392, x=Math.round(W/2-cw/2), y=28;
  panelBox(x,y,cw,ch,{r:16,fill:lg(0,y,0,y+ch,'rgba(15,22,37,.99)','rgba(8,13,22,.995)')});
  /* header */
  tile(x+20,y+14,32,'📜',C.gold,'rgba(255,176,46,.10)','rgba(255,176,46,.3)');
  fitTxt('COMBO GUIDE',x+62,y+24,200,9.5,C.gold,'left',8);
  const titles=['Basic combos','Special combos','Advanced moves','Controls'];
  fitTxt(titles[pg-1]||titles[0],x+62,y+43,260,17,C.text,'left',12);
  for(let i=0;i<4;i++){
    const px=x+cw-22-(4-i)*30+6, py=y+18, on=pg===i+1;
    rr(px,py,24,22,7); cx.fillStyle=on?'rgba(255,176,46,.9)':'rgba(255,255,255,.05)'; cx.fill();
    rr(px+.5,py+.5,23,21,6.5); cx.strokeStyle=on?'rgba(255,230,173,.7)':'rgba(255,255,255,.10)'; cx.lineWidth=1; cx.stroke();
    cx.fillStyle=on?'#22160a':C.sub; cx.font='bold 11px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic'; cx.fillText(''+(i+1),px+12,py+15);
    ui.push([px+OX,py,24,22,()=>{G.cl=i+1}]);
  }
  cx.fillStyle='rgba(255,255,255,.07)'; cx.fillRect(x+20,y+54,cw-40,1);

  if(pg<3){
    const sp=k=>/[saf]/.test(k), ks=Object.keys(CB).filter(k=>pg==1?!sp(k):sp(k));
    const areaX=x+18, areaW=cw-36;
    fitTxt('COMBO',areaX+14,y+72,120,8.5,C.mute,'left',7.5);
    fitTxt('INPUT',areaX+areaW*.5+20,y+72,120,8.5,C.mute,'center',7.5);
    fitTxt('BONUS',areaX+areaW-14,y+72,80,8.5,C.mute,'right',7.5);
    const n=Math.max(1,ks.length), rh=Math.min(27,240/n), startY=y+80;
    ks.forEach((k,i)=>{
      const ry=startY+i*rh, ky=ry+(rh-3)/2;
      rr(areaX,ry,areaW,rh-3,7); cx.fillStyle=i%2?'rgba(255,255,255,.022)':'rgba(255,255,255,.045)'; cx.fill();
      fitTxt(CB[k][1],areaX+14,ky+4.5,200,12.5,'#f2f6fc','left',9);
      /* key chips */
      cx.save(); cx.font='bold 11px '+FONT;
      const chips=k.split('').map(l=>{ const s=L2[l]; return [s,cx.measureText(s).width+18]; });
      const tot=chips.reduce((a,c)=>a+c[1],0)+(chips.length-1)*14;
      let cxp=areaX+areaW*.5+20-tot/2;
      chips.forEach((c,ci)=>{
        rr(cxp,ky-9,c[1],18,6); cx.fillStyle='rgba(111,180,255,.11)'; cx.fill();
        rr(cxp+.5,ky-8.5,c[1]-1,17,5.5); cx.strokeStyle='rgba(111,180,255,.32)'; cx.lineWidth=1; cx.stroke();
        cx.fillStyle='#cfe4ff'; cx.font='bold 11px '+FONT; cx.textAlign='center'; cx.textBaseline='alphabetic'; cx.fillText(c[0],cxp+c[1]/2,ky+4);
        cxp+=c[1];
        if(ci<chips.length-1){ cx.fillStyle='#73839a'; cx.fillText('›',cxp+7,ky+4.5); cxp+=14; }
      });
      cx.restore();
      /* bonus chip */
      const bt='x'+CB[k][0];
      rr(areaX+areaW-60,ky-9,46,18,9); cx.fillStyle='rgba(255,176,46,.13)'; cx.fill();
      rr(areaX+areaW-59.5,ky-8.5,45,17,8.5); cx.strokeStyle='rgba(255,176,46,.4)'; cx.lineWidth=1; cx.stroke();
      fitTxt(bt,areaX+areaW-37,ky+4,40,11.5,'#ffe0a0','center',8.5);
    });
    if(pg==1) fitTxt('Tap the buttons in order, one after another. No cooldown.',W/2,y+336,600,11,C.sub,'center',8.5);
    else fitTxt('Special combos end with a special move and share one 1 second cooldown.',W/2,y+336,600,11,C.sub,'center',8.5);
  } else {
    const list=(pg==3?[
      'SLIDE: hold the joystick DOWN and press Kick','AIR KICK: push the joystick UP (jump), then press Kick','FLY PUNCH: push the joystick UP (jump), then press Punch',
      'BLOCK: hold it to stop all damage. The meter fills, then breaks','PERFECT PARRY: raise Block just before a hit to stun the enemy','PERFECT COUNTER: after blocking, press Punch fast for x2 damage',
      'DODGE: flick the joystick sideways quickly','HEADSHOT: about 1 in 5 hits deals extra damage','All special moves share one 1 second cooldown (⚡ icon)'
    ]:[
      'JOYSTICK: move left and right, up to jump, down to crouch','PUNCH / KICK: basic attacks (weapons swing in their own style)','RANGED (from chapter 2): throw or shoot, 2 second cooldown',
      'MAGIC (from chapter 3): a strong spell, 5 second cooldown','BLOCK: hold to stop damage. Raise it just before a hit to parry','NOOR: fills as you fight. At 100% unleash a huge blast',
      'COMBO icon (top left): the shared combo cooldown','PAUSE: the X button at the top centre'
    ]);
    const areaX=x+18, areaW=cw-36, n=list.length, rh=Math.min(29,252/n), startY=y+66;
    list.forEach((s,i)=>{
      const ry=startY+i*rh, cy=ry+rh/2;
      rr(areaX,ry,areaW,rh-4,7); cx.fillStyle=i%2?'rgba(255,255,255,.022)':'rgba(255,255,255,.045)'; cx.fill();
      const di=s.indexOf(': ');
      if(di>0){
        const key=s.slice(0,di), rest=s.slice(di+2);
        cx.fillStyle='rgba(255,176,46,.13)'; cx.beginPath(); cx.arc(areaX+18,cy,3.5,0,TAU); cx.fill();
        fitTxt(key,areaX+134,cy+4.2,104,10.5,C.gold,'right',8.5);
        cx.fillStyle='rgba(255,255,255,.12)'; cx.fillRect(areaX+142,cy-8,1,16);
        fitTxt(rest,areaX+152,cy+4.2,areaW-168,12,'#e9eef6','left',9.5);
      } else {
        cx.fillStyle='rgba(143,123,245,.55)'; cx.beginPath(); cx.arc(areaX+18,cy,3,0,TAU); cx.fill();
        fitTxt(s,areaX+34,cy+4.2,areaW-48,12,C.sub,'left',9.5);
      }
    });
  }
  /* footer */
  const by=y+ch-46;
  softBtn(x+22,by,124,32,'‹  Prev',pg>1?()=>{G.cl--}:null,'neutral',14);
  btn(W/2-64,by,128,32,'Close',()=>{G.cl=0;G.pz=0},'red',14);
  softBtn(x+cw-146,by,124,32,'Next  ›',pg<4?()=>{G.cl++}:null,'neutral',14);
};

emoUI=function(){
  if(G.pz||G.upc) return;
  const bx=Math.round(W/2-22), by=H-48;
  rr(bx,by,44,38,12); cx.fillStyle=NT.eo?'rgba(255,176,46,.92)':'rgba(14,21,36,.86)'; cx.fill();
  rr(bx+.5,by+.5,43,37,11.5); cx.strokeStyle=NT.eo?'rgba(255,230,173,.75)':'rgba(255,255,255,.20)'; cx.lineWidth=1; cx.stroke();
  icoC('💬',bx+22,by+19,19,NT.eo?'#1a1206':'#dfe7f2',1.8);
  ui.push([bx+OX,by,44,38,()=>{NT.eo=!NT.eo}]);
  if(NT.eo) EMO.forEach((m,i)=>{
    const ex=Math.round(W/2-228+i*51), ey=H-140, ew=47, eh=38, isTxt=m.length>2;
    rr(ex,ey,ew,eh,10); cx.fillStyle=isTxt?'rgba(255,176,46,.16)':'rgba(14,21,36,.92)'; cx.fill();
    rr(ex+.5,ey+.5,ew-1,eh-1,9.5); cx.strokeStyle=isTxt?'rgba(255,176,46,.45)':'rgba(255,255,255,.18)'; cx.lineWidth=1; cx.stroke();
    fitTxt(m,ex+ew/2,ey+24.5,ew-6,isTxt?12:19,'#f2f6fc','center',8);
    ui.push([ex+OX,ey,ew,eh,()=>emo(i)]);
  });
  if(NT.bub&&NT.bub.t>0){ NT.bub.t--; bubble(G.net?E:AL,EMO[NT.bub.i]); }
  if(NT.mb&&NT.mb.t>0){ NT.mb.t--; bubble(P,EMO[NT.mb.i]); }
};

/*__NEXT__*/
})();
