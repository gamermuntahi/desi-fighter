/* Desi Fighter - combat visual effects layer.
   Loaded after game.js and fighter-anim.js. Wraps render/visual hooks only:
   motion trails, weapon/kick arcs, punch streaks, impact bursts, dust, finisher aura and Noor blast flair.
   No damage, hit detection, timers, input, saves or network rules are changed. */
(function(){
'use strict';

const PI=Math.PI, TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const rnd=(a,b)=>a+Math.random()*(b-a);

/* palette keys such as '#9cf', '#b388ff' or '#80deea' get remapped by the game palette,
   so the accent colours below are deliberately chosen outside ORANGE_PALETTE */
const GOLD='#ffd166', CYAN='#7df9ff', RED='#ff3b5c', HOT='#ffe066', ICE='#a8f0ff';
const clock=()=>performance.now();

let bursts=[], parts=[], trail=[];

/* ---------- small shared colour selector (combo heat) ---------- */
function comboColor(o){
  if(!o) return ICE;
  if(o.fin) return HOT;
  const c=o.cb||0;
  if((o.cw||0)>0){
    if(c>=5) return GOLD;
    if(c>=3) return CYAN;
    if(c>=1) return '#c9f8ff';
  }
  return ICE;
}

/* ============================================================
   SLASH / KICK / PUNCH ARCS  (called by the hero rig in local space)
   ============================================================ */
function crescent(X,Y,r,a0,a1,thick,col,alpha,glow){
  if(alpha<=.01 || Math.abs(a1-a0)<.025) return;
  const N=20, outer=[], inner=[];
  for(let i=0;i<=N;i++){
    const u=i/N, ang=lerp(a0,a1,u);
    const w=thick*Math.pow(Math.sin(PI*u),.72);
    outer.push([X+Math.cos(ang)*(r+w*.5), Y+Math.sin(ang)*(r+w*.5)]);
    inner.push([X+Math.cos(ang)*(r-w*.5), Y+Math.sin(ang)*(r-w*.5)]);
  }
  const path=()=>{
    cx.beginPath(); cx.moveTo(outer[0][0],outer[0][1]);
    for(let i=1;i<=N;i++) cx.lineTo(outer[i][0],outer[i][1]);
    for(let i=N;i>=0;i--) cx.lineTo(inner[i][0],inner[i][1]);
    cx.closePath();
  };
  cx.save();
  cx.globalCompositeOperation='lighter';
  cx.lineJoin='round';
  if(glow){
    cx.fillStyle=col; cx.globalAlpha=alpha*.45;
    cx.shadowColor=col; cx.shadowBlur=glow;
    path(); cx.fill();
  }
  cx.shadowBlur=0;
  cx.fillStyle=col; cx.globalAlpha=alpha*.82;
  path(); cx.fill();
  /* white-hot inner core */
  const cw=thick*.32;
  cx.fillStyle='#ffffff'; cx.globalAlpha=alpha*.66;
  cx.beginPath();
  for(let i=0;i<=N;i++){
    const u=i/N, ang=lerp(a0,a1,u), w=cw*Math.pow(Math.sin(PI*u),.8);
    const px=X+Math.cos(ang)*(r+w*.5), py=Y+Math.sin(ang)*(r+w*.5);
    if(i) cx.lineTo(px,py); else cx.moveTo(px,py);
  }
  for(let i=N;i>=0;i--){
    const u=i/N, ang=lerp(a0,a1,u), w=cw*Math.pow(Math.sin(PI*u),.8);
    cx.lineTo(X+Math.cos(ang)*(r-w*.5), Y+Math.sin(ang)*(r-w*.5));
  }
  cx.closePath(); cx.fill();
  cx.restore();
}

function arcTicks(X,Y,r,ang,alpha,col,n,len){
  cx.save();
  cx.globalCompositeOperation='lighter';
  cx.strokeStyle=col; cx.lineCap='round';
  for(let i=0;i<n;i++){
    const a=ang+(i-(n-1)/2)*.06;
    const r1=Math.max(4,r-2-i*1.5), r2=r+len*(1-i*.13);
    cx.globalAlpha=alpha*(1-i*.15);
    cx.lineWidth=Math.max(1,2.8-i*.45);
    cx.beginPath();
    cx.moveTo(X+Math.cos(a)*r1, Y+Math.sin(a)*r1);
    cx.lineTo(X+Math.cos(a)*r2, Y+Math.sin(a)*r2);
    cx.stroke();
  }
  cx.restore();
}

function slashArc(o,sh,q,t){
  const sq=o.sq||'', prev=sq.length>1?sq.charAt(sq.length-2):'';
  const nP=(sq.match(/p+$/)||[''])[0].length;
  const air=o.y>0 || o.ak==='f';
  let variant=0;
  if(air) variant=3;
  else if(prev==='p') variant=2;
  else if(prev==='k') variant=1;
  if(nP>=3) variant=0;
  if(o.fin) variant=prev==='p'?2:(prev==='k'?1:0);

  const sw=smooth(clamp((t-.08)/.34,0,1));
  const gq=GQ();
  const fade=clamp(q*1.3,0,1)*(t>.86?(1-t)/.14:1)*gqAmp();
  if(fade<=.01) return;
  const gold=!!o.fin;
  const col=gold?'#ffbe2e':comboColor(o);
  const col2=gold?CYAN:ICE;
  const sx=(sh&&sh.x)||0, sy=(sh&&sh.y)||0;

  let X,Y,a0,a1,r,thick;
  if(variant===1){ /* rising uppercut slash */
    X=sx+8; Y=sy+14; a0=2.35; a1=-.95; r=gold?76:68; thick=gold?32:25;
  }else if(variant===2){ /* wide horizontal sweep */
    X=sx-4; Y=sy+4; a0=-1.5; a1=1.2; r=gold?88:80; thick=gold?32:26;
  }else if(variant===3){ /* air slash */
    X=sx+10; Y=sy+18; a0=-2.5; a1=.78; r=gold?82:74; thick=gold?34:29;
  }else{ /* overhead / diagonal downward slash */
    X=sx+6; Y=sy+10; a0=-2.35; a1=.95; r=gold?76:68; thick=gold?32:25;
  }
  const head=lerp(a0,a1,sw);
  const tail=lerp(a0,a1,Math.max(0,sw-.62));
  crescent(X,Y,r,tail,head,thick,col,fade,18);

  /* trailing secondary arc, slightly delayed and thinner */
  const sw2=smooth(clamp((t-.12)/.36,0,1));
  const head2=lerp(a0,a1,sw2), tail2=lerp(a0,a1,Math.max(0,sw2-.5));
  if(gq>=2 && sw2>.05) crescent(X,Y,r+ (variant===2?14:12),tail2,head2,thick*.42,col2,fade*.55,10);
  /* reversed back-swing echo on horizontal sweeps */
  if(variant===2 && gq>=2){
    const sw3=smooth(clamp((t-.16)/.32,0,1));
    if(sw3>.05) crescent(X,Y,r-16,lerp(a1,a0,Math.max(0,sw3-.55)),lerp(a1,a0,sw3),thick*.34,col2,fade*.38,8);
  }
  /* wind-blade line behind the sweep */
  if((variant===2||variant===3) && gq>=2){
    cx.save(); cx.globalCompositeOperation='lighter'; cx.lineCap='round';
    cx.strokeStyle=col2; cx.globalAlpha=fade*.55; cx.lineWidth=2.2;
    const x0=X+16, x1=X+(variant===2?104:96)*sw;
    cx.beginPath(); cx.moveTo(x0,sy+(variant===2?8:20)); cx.lineTo(x1,sy+(variant===2?4:14)); cx.stroke();
    cx.restore();
  }
  /* tip ticks at the arc head */
  if(gq>=2 && sw>.5){
    arcTicks(X,Y,r+thick*.16,head,fade*clamp((sw-.5)/.3,0,1),col,gold?4:3,gold?20:15);
  }
  /* golden finisher: second chromatic crescent + spark ring at the head */
  if(gold && gq>=2){
    const hx=X+Math.cos(head)*r, hy=Y+Math.sin(head)*r;
    const pk=clamp((t-.36)/.4,0,1), pa=Math.sin(PI*pk)*fade;
    cx.save(); cx.globalCompositeOperation='lighter';
    cx.strokeStyle=CYAN; cx.globalAlpha=pa*.8; cx.lineWidth=2.6;
    cx.beginPath(); cx.arc(hx,hy,8+22*pk,0,TAU); cx.stroke();
    cx.strokeStyle=HOT; cx.globalAlpha=pa*.75; cx.lineWidth=2;
    cx.beginPath(); cx.arc(hx,hy,4+14*pk,0,TAU); cx.stroke();
    cx.fillStyle='#fff'; cx.globalAlpha=pa*.9;
    for(let i=0;i<6;i++){
      const a=i*TAU/6+pk*1.4, d=10+pk*26;
      cx.beginPath(); cx.arc(hx+Math.cos(a)*d, hy+Math.sin(a)*d, 2.2*(1-pk*.6), 0, TAU); cx.fill();
    }
    cx.restore();
  }
}

function kickArc(o,sh,q,t){
  let info=null, pose=null;
  try{ if(window.DesiAnim){ pose=window.DesiAnim.getPose(o); info=pose.info; } }catch(e){}
  info=info||{};
  const variant=info.variant||'mid';
  const fin=!!o.fin;
  const high=variant==='high'||fin, air=variant==='air'||o.ak==='a'||(o.y||0)>0;
  /* small timing differences make the leg arc feel snappier than the weapon arc */
  const sw=smooth(clamp((t-.1)/.28,0,1));
  const gq=GQ();
  const fade=clamp(q*1.35,0,1)*(t>.88?(1-t)/.12:1)*gqAmp();
  if(fade<=.01) return;
  const col=fin?'#ffbe2e':(variant==='mid'?GOLD:(high||air?HOT:GOLD));
  const col2=fin?CYAN:ICE;
  const X=1, Y=-(pose?pose.h:44)+8;
  let a0=1.3, a1=-.46, r=52, thick=20;
  if(air){ a0=1.25; a1=-.62; r=62; thick=25; }
  else if(high){ a0=1.38; a1=-.8; r=66; thick=24; }
  const head=lerp(a0,a1,sw), tail=lerp(a0,a1,Math.max(0,sw-.64));
  crescent(X,Y,r,tail,head,thick,col,fade,16);
  const sw2=smooth(clamp((t-.14)/.3,0,1));
  if(gq>=2 && sw2>.05){
    crescent(X,Y,r+11,lerp(a0,a1,Math.max(0,sw2-.5)),lerp(a0,a1,sw2),thick*.4,col2,fade*.55,9);
  }
  /* sharp foot-edge slash mark at the head */
  if(gq>=2 && sw>.55){
    arcTicks(X,Y,r+thick*.2,head,fade*clamp((sw-.55)/.3,0,1),col,fin?4:3,fin?19:14);
  }
  /* high kicks / finishers get an outer shock crescent */
  if(gq>=2 && (fin||high||air)){
    const sw3=smooth(clamp((t-.2)/.34,0,1));
    if(sw3>.05&&(fin||air)){
      crescent(X,Y,r+22,lerp(a0,a1,Math.max(0,sw3-.45)),lerp(a0,a1,sw3),10,col2,fade*.5,8);
    }
  }
}

function punchFx(o,sh,q,t){
  let info=null, rig=null;
  try{ if(window.DesiAnim){ info=window.DesiAnim.getPose(o).info; rig=window.DesiAnim.getRig(o); } }catch(e){}
  info=info||{}; if(!rig) return;
  const arm=info.arm==='B'?'B':'F';
  const hand=arm==='B'?rig.armB.end:rig.armF.end;
  const fin=!!o.fin, comb=comboColor(o);
  const col=fin?HOT:comb;
  const col2=fin?CYAN:ICE;
  const sw=smooth(clamp((t-.1)/.24,0,1));
  const gq=GQ();
  const fade=clamp(q*1.25,0,1);
  const hx=hand.x, hy=hand.y;

  cx.save();
  cx.globalCompositeOperation='lighter';
  cx.lineCap='round';
  /* air streaks trailing behind the fist */
  const len=(fin?44:32)*(0.35+0.65*sw);
  const streaks=gq<=1?2:gq<=2?3:4;
  for(let i=0;i<streaks;i++){
    const yy=hy+(i-1.5)*4.3;
    const x1=hx-4-6*(1-sw);
    const x0=x1-len*(1-i*.16);
    cx.strokeStyle=i%2?col:col2;
    cx.globalAlpha=fade*(.5-i*.08);
    cx.lineWidth=Math.max(1,2.7-i*.4);
    cx.beginPath(); cx.moveTo(x0,yy+(i-1.5)*1.3); cx.lineTo(x1,yy); cx.stroke();
  }
  /* curved hook / uppercut swoosh */
  if(gq>=2 && /hook|upper/.test(info.variant||'')){
    const up=/upper/.test(info.variant||'');
    cx.globalAlpha=fade*.55; cx.strokeStyle=col2;
    cx.lineWidth=2.4;
    cx.beginPath();
    if(up) cx.arc(hx-8, hy+16, 18+8*sw, -2.5, -0.4);
    else cx.arc(hx-14, hy-6, 20+8*sw, -1.15, 0.6);
    cx.stroke();
  }
  /* knuckle burst at full extension */
  const pk=clamp((t-.34)/.14,0,1), pk2=clamp((t-.48)/.32,0,1);
  if(pk>0 && pk2<1 && gq>=2){
    if(gq>=3){
      const a=(1-pk2)*(0.35+0.65*pk);
      const r0=fin?26:18;
      cx.strokeStyle=col; cx.globalAlpha=a*.95; cx.lineWidth=fin?3:2.4;
      cx.beginPath();
      for(let i=0;i<8;i++){
        const ang=i*PI/4+.22, r2=r0*(fin?2.2:1.9)*pk;
        cx.moveTo(hx+Math.cos(ang)*r2*.35, hy+Math.sin(ang)*r2*.35);
        cx.lineTo(hx+Math.cos(ang)*r2, hy+Math.sin(ang)*r2);
      }
      cx.stroke();
      cx.strokeStyle=col2; cx.globalAlpha=a*.65; cx.lineWidth=2;
      cx.beginPath(); cx.arc(hx,hy,5+(fin?30:20)*pk,0,TAU); cx.stroke();
      cx.fillStyle='#fff'; cx.globalAlpha=a;
      cx.beginPath(); cx.arc(hx,hy,2+(fin?6.5:4.5)*pk,0,TAU); cx.fill();
    }else{
      const a=(1-pk2)*(0.35+0.65*pk);
      cx.strokeStyle=col; cx.globalAlpha=a*.8; cx.lineWidth=2;
      cx.beginPath(); cx.arc(hx,hy,5+(fin?30:20)*pk,0,TAU); cx.stroke();
      cx.fillStyle='#fff'; cx.globalAlpha=a*.9;
      cx.beginPath(); cx.arc(hx,hy,2+(fin?6.5:4.5)*pk,0,TAU); cx.fill();
    }
  }
  cx.restore();
}

const origSwipe=swipe;
swipe=function(o,sh,q){
  if(o!==P || !S){ origSwipe(o,sh,q); return; }
  if(!(o.at>0) || !o.ak || q<=.04) return;
  const t=clamp(1-(o.at||0)/(o.ad||1),0,1);
  const k=o.ak;
  if(o.wn && (k==='p'||k==='f')) slashArc(o,sh,q,t);
  else if(k==='k'||k==='a') kickArc(o,sh,q,t);
  else if(k==='p'||k==='f') punchFx(o,sh,q,t);
};

/* ============================================================
   IMPACT BURSTS + PARTICLES
   ============================================================ */
function spawnImpact(b,f){
  if(!G || !b || !S) return;
  const gq=GQ();
  const t0=clock();
  const byPlayer=b!==P;
  const fin=byPlayer && P && !!P.fin;
  const col=byPlayer ? (HC[G.lw]||GOLD) : RED;
  const baseY=GY-(b.y||0)-58*SZ(b);
  bursts.push({
    x:b.x, y:baseY, t0, life:fin?470:(byPlayer?350:310),
    f:f<0?-1:1, col, byPlayer, big:fin?1.5:(byPlayer&&(P.cb||0)>=4?1.15:1),
    hurt:!byPlayer, seed:Math.random()*TAU
  });
  const bCap=gq<=1?12:gq<=2?18:26;
  if(bursts.length>bCap) bursts.splice(0,bursts.length-bCap);
  const nf=gq<=1?.45:gq<=2?.68:gq<=4?1:1.3;
  const n=Math.max(2,Math.round((fin?15:byPlayer?8:5)*nf));
  for(let i=0;i<n;i++){
    const a=rnd(-PI,PI), sp=rnd(60,fin?430:300);
    parts.push({
      kind:'spark', x:b.x+rnd(-6,6), y:baseY+rnd(-8,8),
      vx:Math.cos(a)*sp*(byPlayer?1:.7), vy:Math.sin(a)*sp-70, g:520, drag:.9,
      t0, life:rnd(240,fin?640:460), size:rnd(1.9,fin?4.4:3.2),
      col:i%3===0?'#fff':(i%3===1?col:(fin?CYAN:col))
    });
  }
}

const prevHitFx=hitFx;
hitFx=function(b,f){
  prevHitFx(b,f);
  try{ spawnImpact(b,f); }catch(e){}
};

function drawBursts(now){
  cx.save();
  cx.lineCap='round';
  const gq=GQ();
  for(let bi=bursts.length-1;bi>=0;bi--){
    const e=bursts[bi], age=(now-e.t0)/e.life;
    if(age>=1){ bursts.splice(bi,1); continue; }
    if(age<0) continue;
    const p=age, q=1-p, a=q*q, e1=1-Math.pow(1-p,2.2);
    const x=e.x, y=e.y, f=e.f, big=e.big||1;
    if(e.dustOnly){
      cx.globalCompositeOperation='source-over';
      cx.globalAlpha=a*.6; cx.strokeStyle=e.col; cx.lineWidth=Math.max(.8,2.4*q);
      const rr=10+34*e1;
      cx.beginPath(); cx.ellipse(x,y,rr,rr*.3,0,0,TAU); cx.stroke();
      continue;
    }
    const R=(e.hurt?24:34)+big*30*e1;
    cx.globalCompositeOperation='lighter';
    /* hot flash core */
    if(p<.42){
      const fp=1-p/.42, rad=(e.hurt?24:34)*(.7+big*.3)*(0.45+fp*.55);
      const g=cx.createRadialGradient(x,y,1,x,y,rad);
      g.addColorStop(0,'rgba(255,255,255,'+(fp*.95).toFixed(3)+')');
      g.addColorStop(.35,e.col);
      g.addColorStop(1,'rgba(0,0,0,0)');
      cx.globalAlpha=fp*.72; cx.fillStyle=g;
      cx.beginPath(); cx.arc(x,y,rad,0,TAU); cx.fill();
    }
    /* chromatic rings */
    cx.globalAlpha=a*.82; cx.strokeStyle=e.col; cx.lineWidth=Math.max(1,4.8*q*big);
    cx.beginPath(); cx.arc(x,y,R,0,TAU); cx.stroke();
    if(gq>=2){
      cx.globalAlpha=a*.5; cx.strokeStyle=CYAN; cx.lineWidth=Math.max(.8,2.3*q);
      cx.beginPath(); cx.arc(x-f*3.4*p, y-2.2*p, R*.82, 0, TAU); cx.stroke();
    }
    if(gq>=3){
      cx.globalAlpha=a*.45; cx.strokeStyle=e.hurt?GOLD:HOT; cx.lineWidth=Math.max(.8,1.9*q);
      cx.beginPath(); cx.arc(x+f*3.4*p, y+2.2*p, R*.68, 0, TAU); cx.stroke();
    }
    /* delayed white shock ring */
    const p2=clamp((p-.12)/.88,0,1), a2=(1-p2)*(1-p2);
    if(p2>0){
      cx.globalAlpha=a2*.55; cx.strokeStyle='#ffffff'; cx.lineWidth=Math.max(.8,2.4*(1-p2)*big);
      cx.beginPath(); cx.arc(x,y,10+R*1.25*p2,0,TAU); cx.stroke();
    }
    /* radial star spikes */
    const spikes=Math.max(3,Math.round((e.hurt?6:8)*(gq<=1?.5:gq<=2?.75:1)));
    cx.globalAlpha=a*.9; cx.strokeStyle=p<.25?'#ffffff':e.col; cx.lineWidth=Math.max(1,3.4*q*big);
    const L0=(e.hurt?20:26)+big*22, rot=e.seed+p*.4*f;
    cx.beginPath();
    for(let i=0;i<spikes;i++){
      const ang=rot+i*TAU/spikes, r1=L0*(.35+.9*e1), r2=L0*(.75+.95*e1);
      cx.moveTo(x+Math.cos(ang)*r1, y+Math.sin(ang)*r1*.92);
      cx.lineTo(x+Math.cos(ang)*r2, y+Math.sin(ang)*r2*.92);
    }
    cx.stroke();
    /* directional hit shards pushing in the strike direction */
    if(e.byPlayer){
      cx.globalAlpha=a*.75; cx.fillStyle=e.col;
      const shards=gq<=1?2:gq<=2?3:5;
      for(let i=0;i<shards;i++){
        const yy=y+(i-2)*13*q, xx=x+f*(R*.8+(i%2?12:0));
        cx.beginPath();
        cx.moveTo(xx,yy);
        cx.lineTo(xx+f*16*q, yy-2.2*q-.4);
        cx.lineTo(xx+f*16*q, yy+2.2*q+.4);
        cx.closePath(); cx.fill();
      }
    }
    /* finisher: ground shock ellipses */
    if(big>1.2){
      const rx=R*1.4, gy=GY+3;
      cx.globalAlpha=a*.6; cx.strokeStyle=HOT; cx.lineWidth=Math.max(1,3*q);
      cx.beginPath(); cx.ellipse(x,gy,rx,rx*.28,0,0,TAU); cx.stroke();
      cx.globalAlpha=a*.35; cx.strokeStyle=CYAN; cx.lineWidth=Math.max(.8,2*q);
      cx.beginPath(); cx.ellipse(x,gy,rx*1.6,rx*.4,0,0,TAU); cx.stroke();
    }
    /* hurt burst: brief red vignette tick marks around player */
    if(e.hurt && p<.3){
      cx.globalAlpha=(1-p/.3)*.5; cx.strokeStyle=RED; cx.lineWidth=3;
      const rr=46+30*p;
      cx.beginPath();
      for(let i=0;i<4;i++){ const ang=i*PI/2+.78; cx.moveTo(x+Math.cos(ang-0.25)*rr, y+Math.sin(ang-0.25)*rr*.7); cx.lineTo(x+Math.cos(ang)*rr*1.16, y+Math.sin(ang)*rr*1.16*.7); cx.lineTo(x+Math.cos(ang+0.25)*rr, y+Math.sin(ang+0.25)*rr*.7); }
      cx.stroke();
    }
  }
  cx.restore();
}

function dustPuff(x,y,n,col,spread,size,life,dirx,diry){
  const t0=clock();
  const gq=GQ(), nf=gq<=1?.45:gq<=2?.68:1;
  n=Math.max(1,Math.round(n*nf));
  col=col||'rgba(216,199,174,.62)';
  for(let i=0;i<n;i++){
    const a=rnd(-PI,PI)*(spread==null?.55:spread), sp=rnd(10,58);
    parts.push({
      kind:'dust', x:x+rnd(-6,6), y:y+rnd(-2,2),
      vx:Math.cos(a)*sp+(dirx||0)*rnd(10,48),
      vy:Math.sin(a)*sp*.45-(diry===undefined?.4:-diry)*rnd(14,46),
      g:40, drag:.87, t0, life:rnd(life||260,(life||260)*1.7),
      size:rnd(size||2.4,(size||2.4)*1.8), col
    });
  }
}

function stepParts(now){
  if(stepParts.last==null) stepParts.last=now;
  const dt=Math.min(.05,Math.max(0,(now-stepParts.last)/1000));
  stepParts.last=now;
  for(let i=parts.length-1;i>=0;i--){
    const q=parts[i];
    q.x+=q.vx*dt; q.y+=q.vy*dt; q.vy+=(q.g||0)*dt;
    const dr=Math.pow(q.drag==null?.9:q.drag, dt*60);
    q.vx*=dr; q.vy*=dr;
    if(now-q.t0>=q.life || (q.kind==='dust' && q.y>GY+24)) parts.splice(i,1);
  }
  const pCap=GQ()<=1?90:GQ()<=2?150:GQ()<=4?260:400;
  if(parts.length>pCap) parts.splice(0,parts.length-pCap);
}

function drawParts(now){
  cx.save();
  for(const q of parts){
    const age=now-q.t0;
    if(age<0 || age>=q.life) continue;
    const p=age/q.life, a=1-p;
    if(q.kind==='spark'){
      cx.globalCompositeOperation='lighter';
      cx.globalAlpha=a; cx.strokeStyle=q.col;
      const sp=Math.hypot(q.vx,q.vy), L=Math.min(16,sp*.035);
      const ux=sp?q.vx/sp:0, uy=sp?q.vy/sp:0;
      cx.lineWidth=Math.max(.8,q.size*(.5+.5*a)); cx.lineCap='round';
      cx.beginPath(); cx.moveTo(q.x,q.y); cx.lineTo(q.x-ux*L,q.y-uy*L); cx.stroke();
    }else if(q.kind==='dust'){
      cx.globalCompositeOperation='source-over';
      cx.globalAlpha=a*.55; cx.fillStyle=q.col;
      cx.beginPath(); cx.arc(q.x,q.y,q.size*(1+p*1.7),0,TAU); cx.fill();
    }else if(q.kind==='ember'){
      cx.globalCompositeOperation='lighter';
      cx.globalAlpha=a*(.55+.45*Math.sin(now*.012+q.seed));
      cx.fillStyle=q.col;
      const s=q.size*(.6+.4*a);
      cx.save(); cx.translate(q.x,q.y); cx.rotate(now*.004+q.seed);
      cx.fillRect(-s,-s*.4,s*2,s*.8); cx.fillRect(-s*.4,-s,s*.8,s*2);
      cx.restore();
    }
  }
  cx.restore();
}

/* ============================================================
   HERO-AURA / AFTERIMAGE / DUST HOOKS
   ============================================================ */
const prevPhys=phys;
phys=function(a){
  const py=a.y||0, pvy=a.vy||0, pdg=a.dg||0, pat=a.at||0, pak=a.ak;
  prevPhys(a);
  if(a!==P || !S || !G) return;
  try{
    const t=clock();
    /* landing dust + ground ring */
    if(py>2.5 && a.y===0 && pvy<0 && !a.dead){
      const k=clamp(-pvy/12,.4,1.4);
      dustPuff(a.x, GY+2, 6+Math.round(k*5), null, .9, 3.0+2.2*k, 300, 0, .6);
      bursts.push({x:a.x, y:GY+2, t0:t, life:340, f:a.f||1, col:'#d8c7ae', byPlayer:false, big:.55, hurt:false, dustOnly:true, seed:0});
    }
    /* dodge / dash kick-off */
    if(pdg===0 && a.dg>0){
      dustPuff(a.x-(a.f||1)*10, GY+2, 7, null, .8, 3.0, 280, -(a.f||1), .5);
      for(let i=0;i<4;i++) parts.push({kind:'spark',x:a.x-(a.f||1)*rnd(4,26),y:GY-rnd(10,46),vx:-(a.f||1)*rnd(80,220),vy:rnd(-40,20),g:0,drag:.86,t0:t,life:rnd(180,300),size:rnd(1.6,2.8),col:i%2?CYAN:ICE});
    }
    /* slide dust */
    if(pak==='s' && pat>0 && ((pat+a.ad)%5===0 || Math.random()<.5)){
      dustPuff(a.x-(a.f||1)*26, GY+2, 1, null, .5, 2.6, 240, -(a.f||1)*1.4, .25);
    }
    /* running scuffs */
    const sp=Math.abs(window.DesiAnim?window.DesiAnim.speedOf(a):0);
    if(a.y===0 && sp>2.0 && a.dg<=0 && pak!=='s' && (T%6===0)) dustPuff(a.x-(a.f||1)*8, GY+2, 1, null, .4, 1.8, 190, -(a.f||1)*.8, .15);
  }catch(e){}
};

/* snapshots of the hero rig in world space for motion silhouettes */
function captureSnapshot(o){
  const rig=window.DesiAnim.getRig(o);
  const s=SZ(o)*((o.lk&&o.lk.nw)||1), f=o.f||1;
  let ang=0; const rcx=18, rcy=-44;
  if(o.dg>0&&!o.dead){
    const dir=((o.vx||0)*(o.f||1)<0)?-1:1;
    ang=dir*clamp(1-(o.dg||0)/14,0,1)*TAU;
  }
  const ca=Math.cos(ang), sa=Math.sin(ang);
  const W=pt=>{
    let lx=pt.x, ly=pt.y;
    if(ang){ const dx=lx-rcx, dy=ly-rcy; lx=rcx+dx*ca-dy*sa; ly=rcy+dx*sa+dy*ca; }
    return [o.x+f*s*lx, GY-(o.y||0)+s*ly];
  };
  const segs=[
    [rig.hip,rig.legB.joint,rig.legB.end],
    [rig.hip,rig.sh],
    [rig.shB,rig.armB.joint,rig.armB.end],
    [rig.hip,rig.legF.joint,rig.legF.end],
    [rig.shF,rig.armF.joint,rig.armF.end]
  ].map(pts=>pts.map(W));
  return {
    segs, head:W(rig.head), headR:10.6*s, t0:clock(),
    col: o.fin?HOT:(o.dg>0?CYAN:comboColor(o))
  };
}

let lastSnapT=-1;
function sampleTrail(o){
  if(!window.DesiAnim || !S) return;
  if(lastSnapT===T) return;
  let active=false;
  try{
    active=(o.at>0&&o.ak) || (o.dg||0)>0 || Math.abs(window.DesiAnim.speedOf(o))>1.8 || (o.hit||0)>0;
  }catch(e){}
  if(active){
    lastSnapT=T;
    try{
      trail.push(captureSnapshot(o));
      const tCap=GQ()<=1?3:GQ()<=2?5:7;
      if(trail.length>tCap) trail.shift();
    }catch(e){}
  }else if(trail.length && lastSnapT!==T){
    lastSnapT=T;
  }
}

function drawTrail(now){
  if(!trail.length) return;
  while(trail.length && now-trail[0].t0>260) trail.shift();
  if(trail.length<1) return;
  const n=trail.length;
  cx.save();
  cx.globalCompositeOperation='lighter';
  cx.lineCap=cx.lineJoin='round';
  for(let gi=0;gi<n;gi++){
    const sn=trail[gi], age=now-sn.t0, fade=clamp(1-age/250,0,1)*(0.14+0.30*((gi+1)/n));
    if(fade<=.01) continue;
    cx.strokeStyle=sn.col; cx.globalAlpha=fade*.75;
    for(const pts of sn.segs){
      cx.lineWidth=pts.length===2?7.6:6.3;
      cx.beginPath(); cx.moveTo(pts[0][0],pts[0][1]);
      for(let i=1;i<pts.length;i++) cx.lineTo(pts[i][0],pts[i][1]);
      cx.stroke();
    }
    cx.globalAlpha=fade*.45; cx.fillStyle=sn.col;
    cx.beginPath(); cx.arc(sn.head[0],sn.head[1],sn.headR,0,TAU); cx.fill();
    cx.globalAlpha=fade*.55; cx.strokeStyle='#ffffff';
    for(const pts of sn.segs){
      cx.lineWidth=pts.length===2?2.2:1.8;
      cx.beginPath(); cx.moveTo(pts[0][0],pts[0][1]);
      for(let i=1;i<pts.length;i++) cx.lineTo(pts[i][0],pts[i][1]);
      cx.stroke();
    }
  }
  cx.restore();
}

/* in-character-space effects behind the hero */
function heroBackFx(o,now){
  const fin=!!o.fin && (o.at||0)>0;
  const dg=(o.dg||0)>0;
  const slide=o.ak==='s' && (o.at||0)>0;
  if(!fin && !dg && !slide) return;
  const s=SZ(o)*((o.lk&&o.lk.nw)||1), f=o.f||1;
  cx.save();
  cx.translate(o.x,GY-(o.y||0));
  cx.scale(f*s,s);
  cx.globalCompositeOperation='lighter';
  if(dg || slide){
    const k=dg?1:clamp(Math.sin(PI*(1-(o.at||0)/(o.ad||1)))*1.5,0,1);
    cx.lineCap='round';
    for(let i=0;i<5;i++){
      const yy=-6-i*10+Math.sin(T*.33+i*1.7)*2.6;
      const len=28+i*9+Math.sin(T*.5+i)*5;
      cx.strokeStyle=i%2?CYAN:ICE;
      cx.globalAlpha=k*(.34-i*.05)*(.75+.25*Math.sin(T*.9+i));
      cx.lineWidth=2.8-i*.35;
      cx.beginPath(); cx.moveTo(-12-len, yy); cx.lineTo(-10, yy); cx.stroke();
    }
  }
  if(fin){
    const pu=.5+.5*Math.sin(now*.012);
    /* glowing back aura */
    const g=cx.createRadialGradient(2,-52,4,2,-52,66);
    g.addColorStop(0,'rgba(255,224,102,.34)');
    g.addColorStop(.45,'rgba(255,209,102,.16)');
    g.addColorStop(1,'rgba(255,209,102,0)');
    cx.globalAlpha=.7+.3*pu; cx.fillStyle=g;
    cx.beginPath(); cx.ellipse(2,-52,58,70,0,0,TAU); cx.fill();
    /* trailing energy streaks behind the shoulders */
    cx.lineCap='round';
    for(let i=0;i<6;i++){
      const yy=-96+i*11+Math.sin(T*.21+i)*3, len=20+((T*2+i*13)%28);
      cx.strokeStyle=i%2?GOLD:CYAN; cx.globalAlpha=.34+.2*Math.sin(T*.3+i);
      cx.lineWidth=2.3; cx.beginPath(); cx.moveTo(-16-len,yy); cx.lineTo(-13,yy); cx.stroke();
    }
    /* rotating ground sigil */
    const rx=36+3*pu, ry=rx*.3;
    cx.save(); cx.translate(0,2);
    cx.strokeStyle=GOLD; cx.globalAlpha=.8; cx.lineWidth=2.6;
    cx.beginPath(); cx.ellipse(0,0,rx,ry,0,0,TAU); cx.stroke();
    cx.strokeStyle=CYAN; cx.globalAlpha=.55; cx.lineWidth=1.6;
    cx.beginPath(); cx.ellipse(0,0,rx*.72,ry*.72,0,0,TAU); cx.stroke();
    cx.strokeStyle=HOT; cx.globalAlpha=.85; cx.lineWidth=3;
    for(let i=0;i<4;i++){
      const a0=T*.07+i*TAU/4, a1=a0+.7;
      /* draw as 6 straight segments on the squashed ellipse */
      cx.beginPath();
      for(let k=0;k<=6;k++){ const a=lerp(a0,a1,k/6), X=Math.cos(a)*rx, Y=Math.sin(a)*ry; if(k) cx.lineTo(X,Y); else cx.moveTo(X,Y); }
      cx.stroke();
    }
    cx.restore();
  }
  cx.restore();
}

/* in-character-space effects drawn after the hero */
function heroFrontFx(o,now){
  const at=o.at||0, ad=o.ad||1, t=clamp(1-at/ad,0,1);
  const k=o.ak;
  if(!(at>0) || !k) return;
  const s=SZ(o)*((o.lk&&o.lk.nw)||1), f=o.f||1;
  const mf=k==='m', rg=k==='r' && at>0;
  const fin=!!o.fin;
  if(!mf && !rg && !fin) return;
  let rig=null;
  try{ rig=window.DesiAnim.getRig(o); }catch(e){}
  if(!rig) return;
  cx.save();
  cx.translate(o.x,GY-(o.y||0));
  cx.scale(f*s,s);
  cx.globalCompositeOperation='lighter';
  cx.lineCap='round';

  /* finisher orbiting embers + hot edge accents */
  if(fin){
    const pu=.5+.5*Math.sin(now*.012);
    for(let i=0;i<7;i++){
      const a=T*.09+i*TAU/7, rr=30+6*Math.sin(T*.13+i);
      const X=Math.cos(a)*rr, Y=-50+Math.sin(a)*rr*1.15;
      cx.globalAlpha=.45+.35*Math.sin(T*.27+i*2.1);
      cx.fillStyle=i%2?HOT:CYAN;
      cx.save(); cx.translate(X,Y); cx.rotate(a+T*.1);
      cx.fillRect(-3.6,-1.2,7.2,2.4); cx.fillRect(-1.2,-3.6,2.4,7.2);
      cx.restore();
    }
    /* crackling arcs between hand and body */
    const hand=rig.armF.end;
    cx.globalAlpha=.5+.3*pu; cx.strokeStyle=GOLD; cx.lineWidth=1.6;
    cx.beginPath();
    for(let i=0;i<3;i++){
      let px=rig.sh.x, py=rig.sh.y;
      cx.moveTo(px,py);
      for(let j=1;j<=4;j++){
        const u=j/4;
        px=lerp(rig.sh.x,hand.x,u)+Math.sin(T*.7+i*5+j*2.3)*6*(1-u);
        py=lerp(rig.sh.y,hand.y,u)+Math.cos(T*.6+i*3+j*1.9)*5*(1-u);
        cx.lineTo(px,py);
      }
    }
    cx.stroke();
  }

  /* ranged muzzle flash */
  if(k==='r' && at>0){
    const mfA=clamp((at-7)/5,0,1);
    if(mfA>0.01){
      const h=rig.armF.end;
      const g=cx.createRadialGradient(h.x+4,h.y,1,h.x+4,h.y,30);
      g.addColorStop(0,'rgba(255,255,255,'+(mfA*.95)+')');
      g.addColorStop(.4,'rgba(125,249,255,'+(mfA*.6)+')');
      g.addColorStop(1,'rgba(125,249,255,0)');
      cx.fillStyle=g; cx.beginPath(); cx.arc(h.x+4,h.y,30,0,TAU); cx.fill();
      cx.strokeStyle=ICE; cx.globalAlpha=mfA*.9; cx.lineWidth=2.6;
      cx.beginPath();
      for(let i=0;i<6;i++){
        const a=i*TAU/6+.25, r1=7, r2=12+16*mfA;
        cx.moveTo(h.x+4+Math.cos(a)*r1, h.y+Math.sin(a)*r1);
        cx.lineTo(h.x+4+Math.cos(a)*r2, h.y+Math.sin(a)*r2);
      }
      cx.stroke();
      cx.strokeStyle=CYAN; cx.globalAlpha=mfA*.7; cx.lineWidth=2;
      cx.beginPath(); cx.arc(h.x+4,h.y,8+14*(1-mfA),0,TAU); cx.stroke();
    }
  }

  /* magic charge + release */
  if(k==='m' && at>0){
    const noor=ad>=24;
    const h=rig.armF.end;
    const colA=noor?CYAN:comboColor(o), colB=noor?GOLD:ICE;
    const charge=clamp((t-.02)/.36,0,1), release=clamp((t-.38)/.3,0,1);
    if(t<.5){
      /* converging motes */
      const n=noor?16:10, maxR=noor?66:46;
      for(let i=0;i<n;i++){
        const ph=((now*.0016 + i*.137)%1), a=i*2.399+ph*4.4+T*.06;
        const rad=(1-ph)*maxR+7;
        const px=h.x+Math.cos(a)*rad, py=h.y+Math.sin(a)*rad*.85;
        cx.globalAlpha=(.25+.7*ph)*(1-release*.6);
        cx.strokeStyle=i%3===0?colB:colA; cx.lineWidth=i%3===0?2.4:1.8;
        cx.beginPath(); cx.moveTo(px,py);
        cx.lineTo(px-Math.cos(a)*7*(0.5+ph), py-Math.sin(a)*7*(0.5+ph)); cx.stroke();
      }
      /* charge core */
      const cr=(noor?11:8)+3*Math.sin(now*.02);
      const g=cx.createRadialGradient(h.x+5,h.y,1,h.x+5,h.y,cr*2.6);
      g.addColorStop(0,'rgba(255,255,255,.95)');
      g.addColorStop(.35,colA);
      g.addColorStop(1,'rgba(125,249,255,0)');
      cx.globalAlpha=.75+.25*charge; cx.fillStyle=g;
      cx.beginPath(); cx.arc(h.x+5,h.y,cr*2.6,0,TAU); cx.fill();
      cx.strokeStyle=colB; cx.globalAlpha=.6+.3*Math.sin(now*.025); cx.lineWidth=2;
      cx.beginPath(); cx.arc(h.x+5,h.y,cr+4+2*Math.sin(now*.018),0,TAU); cx.stroke();
    }
    if(release>0){
      /* release flare + bolt cone in facing direction */
      const fa=clamp((1-release)*1.4,0,1);
      if(fa>0.01){
        const g=cx.createRadialGradient(h.x+10,h.y,2,h.x+10,h.y,(noor?70:44));
        g.addColorStop(0,'rgba(255,255,255,'+(fa*.95)+')');
        g.addColorStop(.3,colA);
        g.addColorStop(1,'rgba(125,249,255,0)');
        cx.fillStyle=g; cx.globalAlpha=fa*.9;
        cx.beginPath(); cx.arc(h.x+10,h.y,(noor?70:44),0,TAU); cx.fill();
        /* forward beam lines */
        cx.strokeStyle='#ffffff'; cx.globalAlpha=fa*.9; cx.lineWidth=3;
        for(let i=-1;i<=1;i++){
          const len=(noor?88:52)*fa;
          cx.beginPath(); cx.moveTo(h.x+8,h.y+i*6); cx.lineTo(h.x+8+len,h.y+i*13*fa); cx.stroke();
        }
        cx.strokeStyle=colB; cx.globalAlpha=fa*.8; cx.lineWidth=2.4;
        for(let r=0;r<2;r++){
          const rr=(10+r*16)+(noor?62:40)*release;
          cx.beginPath(); cx.arc(h.x+8,h.y,rr,0,TAU); cx.stroke();
        }
        if(noor){
          cx.strokeStyle=GOLD; cx.globalAlpha=fa*.85; cx.lineWidth=3;
          cx.beginPath();
          for(let i=0;i<10;i++){
            const a=i*TAU/10+.2, r1=18+release*22, r2=r1+(30+16*Math.sin(i*2.1+now*.012));
            cx.moveTo(h.x+8+Math.cos(a)*r1, h.y+Math.sin(a)*r1*.7);
            cx.lineTo(h.x+8+Math.cos(a)*r2, h.y+Math.sin(a)*r2*.7);
          }
          cx.stroke();
        }
      }
    }
  }
  cx.restore();
}

/* ============================================================
   OVERLAY (after all fight draw layers, before HUD result/pause UI is skipped)
   ============================================================ */
function drawOverlay(now){
  stepParts(now);
  drawBursts(now);
  drawParts(now);
  if(!P || !S || !G) return;

  /* Noor blast world-space shockwaves */
  if(G.sw!=null && G.sw<30 && P.ak==='m' && (P.ad||0)>=24){
    const x=P.x, y=GY-(P.y||0)-58*SZ(P), p=clamp(G.sw/30,0,1), q=1-p, a=q*q;
    cx.save();
    cx.globalCompositeOperation='lighter';
    cx.lineCap='round';
    for(let i=0;i<3;i++){
      const pp=clamp((G.sw-i*3)/26,0,1);
      if(pp<=0) continue;
      const aa=(1-pp)*(1-pp);
      cx.strokeStyle=i===0?CYAN:i===1?GOLD:'#ffffff';
      cx.globalAlpha=aa*(i===0?.9:.6);
      cx.lineWidth=Math.max(1,(i===0?7:4)*(1-pp));
      const rx=(26+G.sw*15)*(1-i*.18);
      cx.beginPath(); cx.ellipse(x,y,rx,rx*.78,0,0,TAU); cx.stroke();
    }
    /* radial blast rays */
    cx.globalAlpha=a*.7; cx.strokeStyle=CYAN; cx.lineWidth=2.4;
    cx.beginPath();
    for(let i=0;i<14;i++){
      const ang=i*TAU/14+.08*p, r1=20+p*90, r2=r1+26+30*q;
      cx.moveTo(x+Math.cos(ang)*r1, y+Math.sin(ang)*r1*.8);
      cx.lineTo(x+Math.cos(ang)*r2, y+Math.sin(ang)*r2*.8);
    }
    cx.stroke();
    /* ground shock rings */
    const gr=28+p*120;
    cx.globalAlpha=a*.85; cx.strokeStyle=GOLD; cx.lineWidth=Math.max(1,4*q);
    cx.beginPath(); cx.ellipse(P.x,GY+3,gr,gr*.24,0,0,TAU); cx.stroke();
    const gr2=gr*1.32;
    cx.globalAlpha=a*.6; cx.strokeStyle=CYAN; cx.lineWidth=Math.max(.8,2.6*q);
    cx.beginPath(); cx.ellipse(P.x,GY+3,gr2,gr2*.24,0,0,TAU); cx.stroke();
    cx.restore();
  }

  /* finisher embers rising from the ground ring */
  if(P.fin && P.at>0 && !P.dead){
    const ground=GY-(P.y||0)+2;
    for(let i=0;i<8;i++){
      const cyc=((now*.0011*(0.6+i*.07)+i*.173)%1);
      const px=P.x+Math.sin(i*2.7+now*.002)*rnd(16,34);
      const py=ground-cyc*86;
      const al=(1-cyc)*(0.4+0.6*Math.abs(Math.sin(i*1.3+now*.006)));
      cx.save();
      cx.globalCompositeOperation='lighter';
      cx.globalAlpha=al*.85; cx.fillStyle=i%2?HOT:CYAN;
      cx.translate(px,py); cx.rotate(cyc*3+i);
      const s=2.0+2.4*(1-cyc);
      cx.fillRect(-s,-s*.38,s*2,s*.76); cx.fillRect(-s*.38,-s,s*.76,s*2);
      cx.restore();
    }
  }
}

/* ============================================================
   INSTALL WRAPPERS
   ============================================================ */
const prevDfFx=dF;
dF=function(o){
  if(o===P && S && window.DesiAnim){
    const now=clock();
    const skip=(typeof G==='undefined'||!G||G.pz||G.res||(typeof endG!=='undefined'&&G===endG));
    if(!skip){
      if(trail.length) drawTrail(now);
      try{ heroBackFx(o,now); }catch(e){}
    }
    sampleTrail(o);
    prevDfFx(o);
    if(!skip){
      try{ heroFrontFx(o,now); }catch(e){}
    }
    return;
  }
  prevDfFx(o);
};

const prevFightFx=dFight;
dFight=function(){
  prevFightFx();
  try{
    if(typeof sc==='undefined' || sc!=='fight') return;
    if(!G || !P || !S || G.pz || G.res || G.upc) return;
    if(typeof endG!=='undefined' && G===endG) return;
    drawOverlay(clock());
  }catch(e){}
};

/* read-only debug API for tests */
window.DesiFx={
  bursts, parts, trail,
  spawnImpact, dustPuff,
  _drawOverlay:drawOverlay
};
})();
