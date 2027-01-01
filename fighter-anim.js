/* Desi Fighter - procedural hero animation (rig, IK, state poses and custom renderer).
   Loaded after game.js. It only overrides how the player (P) is drawn; combat rules,
   hitboxes, damage, saves and network code are untouched. */
(function(){
'use strict';

/* ---------- constants & tiny math helpers ---------- */
const UPPER=17, FORE=17, THIGH=24, SHIN=24, SPINE=36, NECK=15, HEAD_R=10.6;
const PI=Math.PI, TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth01=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const vlerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
const vadd=(a,b)=>[(a.x!=null?a.x:a[0])+b[0], (a.y!=null?a.y:a[1])+b[1]];
const C=c=>(typeof ORANGE_PALETTE!=='undefined'&&ORANGE_PALETTE[String(c).toLowerCase()])||c;

/* keyframe curve: keys = [[time, number|vector], ...] sorted by time */
function kf(t, keys){
  if(t<=keys[0][0]) return keys[0][1];
  for(let i=0;i<keys.length-1;i++){
    const a=keys[i], b=keys[i+1];
    if(t<=b[0]){
      const u=smooth01((t-a[0])/((b[0]-a[0])||1));
      if(Array.isArray(a[1])) return vlerp(a[1], b[1], u);
      return lerp(a[1], b[1], u);
    }
  }
  return keys[keys.length-1][1];
}

/* two-bone IK. Angles are measured from straight-down toward local forward (+x).
   bendSign +1 folds knees forward, -1 folds elbows down/behind the hand line. */
function ik2(root, target, l1, l2, bendSign){
  let dx=target[0]-root.x, dy=target[1]-root.y;
  let d=Math.hypot(dx,dy)||.0001;
  const max=l1+l2-.02, min=Math.abs(l1-l2)+.02;
  const dc=clamp(d,min,max);
  const ux=dx/d, uy=dy/d;
  const base=Math.atan2(dx,dy);
  const cosA=clamp((l1*l1+dc*dc-l2*l2)/(2*l1*dc),-1,1);
  const A=Math.acos(cosA);
  const a1=base+bendSign*A;
  const joint={x:root.x+Math.sin(a1)*l1, y:root.y+Math.cos(a1)*l1};
  const end={x:root.x+ux*dc, y:root.y+uy*dc};
  return {joint, end, a1};
}

function shoulderOf(x,h,lean){return {x:x+Math.sin(lean)*SPINE, y:-h-Math.cos(lean)*SPINE};}
function mkStance(x,h,lean,tilt,fF,fB,gF,gB,info,extra){
  const sh=shoulderOf(x,h,lean);
  const p={x,h,lean,tilt,fF,fB,
    handF:[sh.x+gF[0], sh.y+gF[1]],
    handB:[sh.x-1.3+gB[0], sh.y+gB[1]],
    armF:-1, armB:-1, info:info||{mode:'idle'}};
  if(extra) Object.assign(p,extra);
  return p;
}

function blendPose(a,b,t,info){
  return {
    x:lerp(a.x,b.x,t), h:lerp(a.h,b.h,t), lean:lerp(a.lean,b.lean,t), tilt:lerp(a.tilt,b.tilt,t),
    fF:vlerp(a.fF,b.fF,t), fB:vlerp(a.fB,b.fB,t),
    handF:vlerp(a.handF,b.handF,t), handB:vlerp(a.handB,b.handB,t),
    armF:t>.5?b.armF:a.armF, armB:t>.5?b.armB:a.armB,
    info:info||(t>.5?b.info:a.info)
  };
}

/* ---------- speed tracker (local; never touches gameplay timers) ---------- */
function speedOf(o){
  if(o._faT!==T){
    o._faS=o._faX==null?0:o.x-o._faX;
    o._faX=o.x; o._faT=T;
  }
  return o._faS||0;
}

/* ---------- state poses ---------- */
function idlePose(o){
  const t=T*.048+((o.x||0)*.011);
  const br=Math.sin(t*1.15), br2=Math.sin(t*1.15+.7), sw=Math.sin(t*.55);
  const x=sw*.95, h=44.4+.6*br, lean=.13+.014*Math.sin(t+.7), tilt=-.012+.02*Math.sin(t+.35);
  return mkStance(x,h,lean,tilt,[11.8+.15*sw,0],[-12.2,0],
    [20.6+.8*br, -1.3+1.0*br2], [10.8+.5*br, 3.6+.8*Math.sin(t+1.1)], {mode:'idle'});
}

function crouchPose(o){
  const t=T*.052+((o.x||0)*.011);
  const br=Math.sin(t*1.2), sw=Math.sin(t*.6);
  return mkStance(-1+.45*sw, 29.6+.45*br, .24+.02*sw, -.055,
    [17.5+.3*sw,0],[-16.5,0], [19.2+.6*br, 1.6],[8.6+.4*br, 6.2], {mode:'crouch'});
}

function blockPose(o){
  const br=Math.sin(T*.06+(o.x||0)*.01);
  return mkStance(-1.8+.3*br, 41+.3*br, .055, .04,
    [14.5,0],[-15.5,0], [19.6+.4*br, -1.4+.3*br],[11.6+.3*br, 2.0+.3*br], {mode:'block'});
}

function runWalkPose(o, run){
  const dir=((o.vx||0)*(o.f||1)<-.25)?-1:1;
  const ph=((o.ph||0)*(run?1.6:1.0))*dir+(run?.35:0);
  const stride=run?14:9.5, fC=run?4.6:3.8, bC=run?-5.4:-4.4;
  const hBase=run?41.8:43.8, hAmp=run?1.25:.55, liftAmp=run?11.5:5.4;
  const x=(run?1.5:.8)+.25*Math.sin(ph);
  const h=hBase+hAmp*Math.sin(2*ph+.3);
  const lean=run?.265+.02*Math.sin(2*ph):.105+.012*Math.sin(2*ph);
  const tilt=run?-.035:-.01;
  const fF=[fC+stride*Math.cos(ph), -liftAmp*Math.max(0,-Math.sin(ph))];
  const fB=[bC+stride*Math.cos(ph+PI), -liftAmp*Math.max(0,-Math.sin(ph+PI))];
  const sh=shoulderOf(x,h,lean);
  const c=Math.cos(ph);
  let handF, handB;
  if(run){
    handF=[sh.x+4.5-15.5*c, sh.y+16.5+3.5*c];
    handB=[sh.x-1.3+4.5+15.5*c, sh.y+16.5-3.5*c];
  }else{
    handF=[sh.x+5.5-11*c, sh.y+19-2.5*c];
    handB=[sh.x-1.3+5.5+11*c, sh.y+19+2.5*c];
  }
  return {x,h,lean,tilt,fF,fB,handF,handB,armF:-1,armB:-1,info:{mode:run?'run':'walk'}};
}

function airPose(o){
  const vy=o.vy||0;
  const wR=clamp(vy/11,0,1), wF=clamp(-vy/10,0,1), wA=clamp(1-wR-wF,0,1);
  const x=-1.2+Math.sin((T*.05)+(o.x||0)*.01)*.4;
  const h=44.2-.5*wR;
  const lean=.05+.10*wF;
  const tilt=-.04*wR+.02*wF;
  const sh=shoulderOf(x,h,lean);
  const fF=[12*wR+10*wF+11*wA, -18*wR-10*wF-14*wA];
  const fB=[-8*wR-10*wF-9*wA, -5*wR-14*wF-9*wA];
  const aF=[sh.x+17,sh.y-9], aB=[sh.x-12,sh.y-12];
  const bF=[sh.x+24,sh.y+6], bB=[sh.x-17,sh.y+8];
  const cF=[sh.x+20,sh.y-4], cB=[sh.x-14,sh.y-2];
  const handF=[aF[0]*wR+bF[0]*wF+cF[0]*wA, aF[1]*wR+bF[1]*wF+cF[1]*wA];
  const handB=[aB[0]*wR+bB[0]*wF+cB[0]*wA, aB[1]*wR+bB[1]*wF+cB[1]*wA];
  return {x,h,lean,tilt,fF,fB,handF,handB,armF:-1,armB:-1,info:{mode:'jump'}};
}

/* ---------- attacks ---------- */
function punchPose(o,t){
  const sq=o.sq||'', prev=sq.length>1?sq.charAt(sq.length-2):'';
  const nP=(sq.match(/p+$/)||[''])[0].length;
  const fin=!!o.fin;
  let arm='F', variant='jab';
  if(prev==='k'){variant='hook';arm='F';}
  else if(prev==='s'){variant='upper';arm='B';}
  else if(nP>=2){arm='B';variant='cross';}
  if(fin) variant = prev==='k'?'hookFin':(prev==='s'?'upperFin':'finisher');

  let x,h,lean,tilt,ext,footB;
  if(arm==='F'){
    x=kf(t,[[0,0],[.17,-1.4],[.4,3.3],[.56,2.8],[.78,0],[1,0]]);
    h=kf(t,[[0,44.4],[.17,44.0],[.4,44.8],[.56,44.7],[1,44.4]]);
    lean=kf(t,[[0,.13],[.17,.09],[.4,.24],[.56,.23],[.78,.13],[1,.13]]);
    tilt=kf(t,[[0,0],[.17,.05],[.4,-.03],[.6,-.02],[1,0]]);
    ext=kf(t,[[0,0],[.17,-.28],[.4,1],[.56,.97],[.72,.55],[1,0]]);
    footB=[-13.5,-kf(t,[[0,0],[.18,0],[.4,3.0],[.58,2.2],[.8,0],[1,0]])];
  }else{
    x=kf(t,[[0,0],[.17,-2.2],[.4,6.2],[.56,5.3],[.78,0],[1,0]]);
    h=kf(t,[[0,44.4],[.17,43.7],[.4,44.1],[.56,44.0],[1,44.4]]);
    lean=kf(t,[[0,.13],[.17,.05],[.4,.32],[.56,.30],[.78,.13],[1,.13]]);
    tilt=kf(t,[[0,0],[.17,.06],[.4,-.05],[.6,-.04],[1,0]]);
    ext=kf(t,[[0,0],[.17,-.28],[.4,1],[.56,.97],[.72,.55],[1,0]]);
    footB=[-13.5,-kf(t,[[0,0],[.18,0],[.4,5.2],[.58,4.0],[.9,0],[1,0]])];
  }
  let footF=[12,0];
  if(variant==='hook'||variant==='hookFin'){
    x=kf(t,[[0,0],[.19,-2.4],[.42,4.5],[.58,4.0],[.78,0],[1,0]]);
    h=kf(t,[[0,44.4],[.19,43.6],[.42,45.0],[.58,44.8],[1,44.4]]);
    lean=kf(t,[[0,.13],[.19,.05],[.42,.29],[.58,.27],[.78,.13],[1,.13]]);
    tilt=kf(t,[[0,0],[.19,.07],[.42,-.04],[1,0]]);
    ext=kf(t,[[0,0],[.19,-.35],[.42,1],[.58,.95],[.75,.5],[1,0]]);
    footB=[-13.8,-kf(t,[[0,0],[.2,0],[.42,4.2],[.6,3.2],[.9,0],[1,0]])];
  }else if(variant==='upper'||variant==='upperFin'){
    x=kf(t,[[0,0],[.2,-2.3],[.44,3.8],[.6,3.3],[.8,0],[1,0]]);
    h=kf(t,[[0,44.4],[.2,42.8],[.44,46.0],[.6,45.6],[.82,44.4],[1,44.4]]);
    lean=kf(t,[[0,.13],[.2,.22],[.44,.03],[.6,.05],[.82,.13],[1,.13]]);
    tilt=kf(t,[[0,0],[.2,.05],[.44,.02],[.7,0],[1,0]]);
    ext=kf(t,[[0,0],[.2,-.32],[.45,1],[.62,1],[.78,.55],[1,0]]);
    footB=[-13.8,-kf(t,[[0,0],[.2,0],[.45,6.0],[.64,4.2],[.95,0],[1,0]])];
  }
  if(fin){x+=.011*Math.sin(t*PI)*6;lean+=t<.6?0:.0;}
  const sh=shoulderOf(x,h,lean), shB={x:sh.x-1.3,y:sh.y+0};
  const gF=[sh.x+20.6, sh.y-1.3], gB=[shB.x+10.8, shB.y+3.6];
  let handF, handB, full;
  const pull=clamp(ext,0,1);
  if(arm==='F'){
    if(variant==='hook'||variant==='hookFin') full=[sh.x+29.5, sh.y-4.5];
    else full=[sh.x+33.2, sh.y-1.2+(fin?-.5:0)];
    handF=vlerp(gF, full, ext);
    handB=vlerp(gB, [shB.x+9.0, shB.y+2.5], pull);
  }else{
    if(variant==='upper'||variant==='upperFin') full=[shB.x+22.5, shB.y-26];
    else full=[shB.x+33.4, shB.y+1.0];
    handB=vlerp(gB, full, ext);
    handF=vlerp(gF, [sh.x+15.6, sh.y+2.0], pull);
  }
  return {x,h,lean,tilt,fF:footF,fB:footB,handF,handB,armF:-1,armB:-1,
    info:{mode:'punch', arm, variant, t, fin}};
}

const _guardF=[20.5,-1.5], _guardB=[10.8,3.5];
function groundSlashPose(o,t,variant){
  const fin=!!o.fin;
  let x,h,lean,tilt,hkF,hkB;
  if(variant===1){ /* rising slash */
    x=kf(t,[[0,0],[.2,-2.0],[.43,3.6],[.6,3.2],[.82,0],[1,0]]);
    h=kf(t,[[0,44.4],[.2,42.8],[.43,44.8],[.6,44.5],[1,44.4]]);
    lean=kf(t,[[0,.13],[.2,.22],[.43,.05],[.6,.08],[.82,.13],[1,.13]]);
    tilt=kf(t,[[0,0],[.2,.05],[.43,.01],[1,0]]);
    hkF=[[0,_guardF],[.2,[-13,24]],[.43,[27,-23]],[.6,[19,-28]],[.82,[18,-6]],[1,_guardF]];
    hkB=[[0,_guardB],[.2,[13,9]],[.43,[9,2]],[.6,[9,4]],[1,_guardB]];
  }else if(variant===2){ /* horizontal slash */
    x=kf(t,[[0,0],[.2,-2.2],[.43,5.0],[.6,4.4],[.82,0],[1,0]]);
    h=kf(t,[[0,44.4],[.2,44.0],[.43,43.9],[.6,44.0],[1,44.4]]);
    lean=kf(t,[[0,.13],[.2,.04],[.43,.34],[.6,.31],[.82,.13],[1,.13]]);
    tilt=kf(t,[[0,0],[.2,.06],[.43,-.05],[.6,-.04],[1,0]]);
    hkF=[[0,_guardF],[.2,[-16,3]],[.43,[34,-3]],[.6,[27,-6]],[.82,[18,-3]],[1,_guardF]];
    hkB=[[0,_guardB],[.2,[12,4]],[.43,[5,6]],[.6,[5,6]],[1,_guardB]];
  }else{ /* overhead slash */
    x=kf(t,[[0,0],[.19,-2.0],[.42,4.0],[.58,4.5],[.8,1],[1,0]]);
    h=kf(t,[[0,44.4],[.19,44.6],[.42,43.5],[.58,43.4],[1,44.4]]);
    lean=kf(t,[[0,.13],[.19,.04],[.42,.33],[.58,.29],[.8,.13],[1,.13]]);
    tilt=kf(t,[[0,0],[.19,.07],[.42,-.05],[.58,-.04],[1,0]]);
    hkF=[[0,_guardF],[.19,[-9,-27]],[.42,[28,18]],[.58,[26,26]],[.8,[19,8]],[1,_guardF]];
    hkB=[[0,_guardB],[.19,[13,7]],[.42,[8,6]],[.58,[8,6]],[1,_guardB]];
  }
  if(fin){x+=.5*Math.sin(clamp(t*PI,0,PI));lean+=.015;}
  const sh=shoulderOf(x,h,lean), shB={x:sh.x-1.3,y:sh.y};
  const handF=vadd(sh,kf(t,hkF)), handB=vadd(shB,kf(t,hkB));
  return {x,h,lean,tilt,fF:[12.5,0],fB:[-14.2,-kf(t,[[0,0],[.2,0],[.42,4.0],[.6,3.0],[.9,0],[1,0]])],
    handF,handB,armF:-1,armB:-1,info:{mode:'slash', variant, t, fin, air:false}};
}
function airSlashPose(o,t){
  const fin=!!o.fin;
  const x=kf(t,[[0,0],[.18,-.8],[.4,3.4],[.68,3.0],[.9,.5],[1,.1]]);
  const h=kf(t,[[0,43.8],[.18,44.2],[.4,42.8],[.68,42.9],[1,43.8]]);
  const lean=kf(t,[[0,.28],[.18,.25],[.4,.52],[.68,.48],[.9,.3],[1,.28]]);
  const tilt=kf(t,[[0,-.06],[.18,.02],[.4,-.08],[1,-.06]]);
  const sh=shoulderOf(x,h,lean);
  const hkF=[[0,[18,4]],[.18,[-10,-22]],[.4,[30,14]],[.58,[25,24]],[.82,[17,8]],[1,[18,4]]];
  const e=kf(t,[[0,0],[.2,0],[.4,1],[.68,1],[1,0]]);
  const handF=vadd(sh,kf(t,hkF));
  const handB=[sh.x-1.3+lerp(13,7,e), sh.y+lerp(5,10,e)];
  const fF=vlerp([11,-15],[12,-21],e);
  const fB=vlerp([-9,-10],[-26,-33],e);
  return {x,h,lean,tilt,fF,fB,handF,handB,armF:-1,armB:-1,
    info:{mode:'slash', variant:0, t, fin, air:true}};
}
function slashPose(o,t,air){
  if(air) return airSlashPose(o,t);
  const sq=o.sq||'', prev=sq.length>1?sq.charAt(sq.length-2):'';
  const nP=(sq.match(/p+$/)||[''])[0].length;
  let variant=0;
  if(prev==='p') variant=2;
  else if(prev==='k') variant=1;
  if(nP>=3) variant=0;
  if(o.fin) variant=prev==='p'?2:(prev==='k'?1:0);
  return groundSlashPose(o,t,variant);
}

function kickPose(o,t){
  const sq=o.sq||'', prev=sq.length>1?sq.charAt(sq.length-2):'';
  const tk=(sq.match(/k+$/)||[''])[0].length;
  const fin=!!o.fin;
  let leg='F';
  if(prev==='k') leg=tk%2===0?'B':'F';
  if(fin){
    if(prev==='p'&&tk===1) leg='B';
    else if(prev==='k') leg=tk%2===0?'B':'F';
    if(prev===''||prev==='s') leg='B';
  }
  const high=fin||(prev==='k'&&tk>=2);
  let x,h,lean,tilt;
  let footF,footB;
  if(leg==='F'){
    x=kf(t,[[0,0],[.15,-2.6],[.4,-3.4],[.68,-3.3],[.86,-2.2],[1,0]]);
    h=kf(t,[[0,44.3],[.15,43.2],[.4,high?45.25:44.4],[.68,high?45.25:44.4],[.86,43.3],[1,44.3]]);
    lean=kf(t,[[0,.13],[.15,.03],[.4,high?-.24:-.12],[.68,high?-.22:-.11],[.86,.03],[1,.13]]);
    tilt=kf(t,[[0,0],[.15,-.09],[.4,high?.065:.02],[.68,high?.06:.02],[.86,-.05],[1,0]]);
    footF=kf(t,[[0,[11.8,0]],[.15,[9,high?-27:-24]],[.4,high?[44,-84]:[46,-64]],[.68,high?[44,-84]:[46,-64]],[.86,[9,high?-24:-21]],[1,[11.8,0]]]);
    footB=[-11.2,0];
  }else{
    x=kf(t,[[0,0],[.15,1.8],[.4,2.2],[.68,2.2],[.86,1.4],[1,0]]);
    h=kf(t,[[0,44.3],[.15,43.2],[.4,high?45.0:44.0],[.68,high?45.0:44.0],[.86,43.3],[1,44.3]]);
    lean=kf(t,[[0,.13],[.15,.03],[.4,high?-.22:-.10],[.68,high?-.20:-.10],[.86,.03],[1,.13]]);
    tilt=kf(t,[[0,0],[.15,-.08],[.4,high?.06:.02],[.68,high?.055:.02],[.86,-.04],[1,0]]);
    footB=kf(t,[[0,[-12.2,0]],[.15,[3,high?-27:-24]],[.4,high?[42,-84]:[45,-64]],[.68,high?[42,-84]:[45,-64]],[.86,[3,high?-24:-21]],[1,[-12.2,0]]]);
    footF=[7.5,0];
  }
  const sh=shoulderOf(x,h,lean), shB={x:sh.x-1.3,y:sh.y};
  const swing=kf(t,[[0,0],[.15,-.2],[.4,1],[.68,.92],[.86,.2],[1,0]]);
  let handF, handB;
  if(leg==='F'){
    handF=[sh.x+14.8, sh.y+(high?1.2:3.2)];
    handB=[shB.x+9.5-25*swing, shB.y+(high?3.4:6.4)-3*swing];
  }else{
    handB=[shB.x+11.5, shB.y+(high?1.6:3.6)];
    handF=[sh.x+9.5-23*swing, sh.y+7.0-3.5*swing];
  }
  return {x,h,lean,tilt,fF:footF,fB:footB,handF,handB,armF:-1,armB:-1,
    info:{mode:'kick', kickLeg:leg, variant:high?'high':'mid', t, fin}};
}

function airKickPose(o,t){
  const fin=!!o.fin;
  const ext=kf(t,[[0,.12],[.12,.3],[.28,1],[.74,1],[.9,.38],[1,.05]]);
  const e=clamp(ext,0,1);
  const x=lerp(-.8,-1.5,e), h=lerp(42.8,42.4,e), lean=lerp(.06,-.28,e), tilt=lerp(-.02,.06,e);
  const sh=shoulderOf(x,h,lean), shB={x:sh.x-1.3,y:sh.y};
  const fF=vlerp([11,-13],[44,-36],e);
  const fB=vlerp([-9,-9],[-12,-17],e);
  const handF=[sh.x+lerp(19,13.5,e), sh.y+lerp(-1,4,e)];
  const handB=[shB.x+lerp(-13,-11,e), shB.y+lerp(-4,11,e)];
  return {x,h,lean,tilt,fF,fB,handF,handB,armF:-1,armB:-1,
    info:{mode:'kick', kickLeg:'F', variant:'air', t, fin}};
}

function flyPunchPose(o,t){
  const fin=!!o.fin;
  const ext=kf(t,[[0,0],[.13,-.22],[.26,1],[.68,1],[.82,.6],[1,0]]);
  const e=clamp(ext,0,1);
  const x=lerp(-.3,3.3,e), h=lerp(42.7,43.4,e), lean=lerp(.24,.55,e), tilt=lerp(-.04,-.12,e);
  const sh=shoulderOf(x,h,lean), shB={x:sh.x-1.3,y:sh.y};
  const handB=vlerp([shB.x+13,shB.y+5],[shB.x+33.2,shB.y+3.0],ext);
  const handF=vlerp([sh.x+19,sh.y-1],[sh.x+12,sh.y+7],e);
  const fF=vlerp([11,-15],[12,-21],e);
  const fB=vlerp([-9,-10],[-27,-33],e);
  return {x,h,lean,tilt,fF,fB,handF,handB,armF:-1,armB:-1,
    info:{mode:'punch', arm:'B', variant:'fly', t, fin}};
}

function slidePose(o,t){
  const base=idlePose(o);
  const low=mkStance(-2.2,19.2,-.52,.33,[40,0],[5,-2],[26,8],[11,30],{mode:'slide'});
  const w=kf(t,[[0,0],[.18,1],[.8,1],[1,0]]);
  return blendPose(base,low,w,{mode:'slide', t, fin:false});
}

function rangedPose(o,t){
  const shape=rshape(o);
  const bow=shape==='arrow', gun=shape==='bullet';
  const x=kf(t,[[0,-1.5],[.22,2.0],[.42,-3.0],[.65,-1.2],[1,0]]);
  const h=kf(t,[[0,44.0],[.22,43.4],[.42,43.9],[1,44.4]]);
  const lean=kf(t,[[0,.07],[.22,.17],[.42,.05],[.7,.10],[1,.13]]);
  const tilt=kf(t,[[0,0],[.22,.02],[.42,-.03],[1,0]]);
  const sh=shoulderOf(x,h,lean), shB={x:sh.x-1.3,y:sh.y};
  const front=bow?[[0,[21,-1]],[.22,[33,-1]],[.42,[31,1]],[.72,[27,2]],[1,_guardF]]
                 :[[0,[20,1]],[.22,[33,-1]],[.42,[31.5,.5]],[.72,[26,2]],[1,_guardF]];
  let back;
  if(bow) back=[[0,[2,0]],[.22,[-6,-1]],[.44,[9,2]],[.72,[10,4]],[1,_guardB]];
  else if(gun) back=[[0,[22,4]],[.26,[18,4]],[.5,[16,5]],[1,_guardB]];
  else back=[[0,[0,1]],[.22,[-10,3]],[.42,[18,0]],[.7,[12,4]],[1,_guardB]];
  const handF=vadd(sh,kf(t,front));
  const handB=vadd(shB,kf(t,back));
  return {x,h,lean,tilt,fF:[13.5,0],fB:[-14.6,0],handF,handB,armF:-1,armB:-1,
    info:{mode:'ranged', shape, t}};
}

function magicPose(o,t){
  const noor=(o.ad||0)>=24;
  let px,ph,lean,tilt,front,back;
  if(noor){
    px=kf(t,[[0,0],[.15,-3.5],[.38,2.2],[.72,1.8],[1,0]]);
    ph=kf(t,[[0,44.4],[.15,41.5],[.38,43.8],[.72,43.4],[1,44.4]]);
    lean=kf(t,[[0,.13],[.15,.02],[.38,-.10],[.72,-.08],[1,.13]]);
    tilt=kf(t,[[0,0],[.15,.08],[.38,.06],[.72,.04],[1,0]]);
    front=[[0,_guardF],[.15,[12,3]],[.36,[33,-3]],[.72,[32,-2]],[1,_guardF]];
    back=[[0,_guardB],[.15,[14,8]],[.36,[26,6]],[.72,[25,7]],[1,_guardB]];
    const sh=shoulderOf(px,ph,lean);
    return {x:px,h:ph,lean,tilt,fF:[15.5,0],fB:[-17,0],handF:vadd(sh,kf(t,front)),handB:vadd({x:sh.x-1.3,y:sh.y},kf(t,back)),
      armF:-1,armB:-1,info:{mode:'magic', noor:true, t}};
  }
  px=kf(t,[[0,-1],[.2,-2.2],[.45,3.2],[.7,2.6],[1,0]]);
  ph=kf(t,[[0,44.4],[.2,43.2],[.45,43.6],[1,44.4]]);
  lean=kf(t,[[0,.08],[.2,.0],[.45,.21],[.7,.18],[1,.13]]);
  tilt=kf(t,[[0,0],[.2,.05],[.45,-.03],[1,0]]);
  front=[[0,[18,3]],[.2,[10,-2]],[.45,[32,-2]],[.7,[30,0]],[1,_guardF]];
  back=[[0,_guardB],[.2,[18,2]],[.45,[21,8]],[.7,[18,8]],[1,_guardB]];
  const sh=shoulderOf(px,ph,lean);
  return {x:px,h:ph,lean,tilt,fF:[13.5,0],fB:[-14.6,0],handF:vadd(sh,kf(t,front)),handB:vadd({x:sh.x-1.3,y:sh.y},kf(t,back)),
    armF:-1,armB:-1,info:{mode:'magic', noor:false, t}};
}

function hurtPose(o){
  const k=clamp((o.hit||0)/13,0,1);
  const stun=(o.hit||0)>16;
  const x=-.5-5.2*k+(stun?Math.sin(T*1.7)*1.1:0);
  const h=44.4-2.2*k;
  const lean=.13-.44*k;
  const tilt=-.2*k-(stun?.06*Math.sin(T*.9):0);
  const sh=shoulderOf(x,h,lean), shB={x:sh.x-1.3,y:sh.y};
  const handF=[sh.x+20.6+5*k, sh.y-1.3-5.5*k*(1-.3*k)];
  const handB=[shB.x+10.8+7*k, shB.y+3.6-3.5*k];
  return {x,h,lean,tilt,fF:[11.8+2.5*k,0],fB:[-12.2-2*k,-3.2*k],handF,handB,armF:-1,armB:-1,info:{mode:'hurt'}};
}

function deadPose(o){
  const d=clamp((o.dead||0)/16,0,1), e=smooth01(d);
  const x=-2*e, h=44.4-4.5*e, lean=.13-.42*e, tilt=-.12*e;
  const sh=shoulderOf(x,h,lean), shB={x:sh.x-1.3,y:sh.y};
  return {x,h,lean,tilt,fF:[11.8+9*e,0],fB:[-12.2-3*e,-1.5*e],
    handF:[sh.x+lerp(20.6,22,e), sh.y+lerp(-1.3,14,e)],
    handB:[shB.x+lerp(10.8,-4,e), shB.y+lerp(3.6,13,e)],
    armF:-1,armB:-1,info:{mode:'dead'}};
}

function rollPose(o){
  const sh=shoulderOf(8,30,.62);
  return {x:8,h:30,lean:.62,tilt:.5,fF:[22,-16],fB:[15,-12],
    handF:[sh.x-5,sh.y+32], handB:[sh.x-9,sh.y+31],armF:-1,armB:-1,info:{mode:'roll'}};
}

function attackPose(o){
  const t=clamp(1-(o.at||0)/(o.ad||1),0,1), k=o.ak;
  if(k==='p'||k==='f'){
    if(o.wn) return slashPose(o,t,k==='f');
    return k==='f'?flyPunchPose(o,t):punchPose(o,t);
  }
  if(k==='k') return kickPose(o,t);
  if(k==='a') return airKickPose(o,t);
  if(k==='s') return slidePose(o,t);
  if(k==='r') return rangedPose(o,t);
  if(k==='m') return magicPose(o,t);
  return idlePose(o);
}

function selectPose(o){
  if(o.dead) return deadPose(o);
  if(o.dg>0) return rollPose(o);
  if(o.hit>0) return hurtPose(o);
  if(o.at>0&&o.ak) return attackPose(o);
  if((o.y||0)>.5||Math.abs(o.vy||0)>.5) return airPose(o);
  if(o.bk) return blockPose(o);
  if(o.dn) return crouchPose(o);
  const sp=Math.abs(speedOf(o));
  if(sp>.42) return runWalkPose(o, sp>2.15);
  return idlePose(o);
}

/* ---------- resolve raw pose into joints ---------- */
function resolvePose(p){
  const hip={x:p.x,y:-p.h};
  const sh=shoulderOf(p.x,p.h,p.lean);
  const shF={x:sh.x+1.3,y:sh.y}, shB={x:sh.x-1.3,y:sh.y};
  const legF=ik2(hip,p.fF,THIGH,SHIN,1);
  const legB=ik2(hip,p.fB,THIGH,SHIN,1);
  const armF=ik2(shF,p.handF,UPPER,FORE,p.armF??-1);
  const armB=ik2(shB,p.handB,UPPER,FORE,p.armB??-1);
  const headAng=p.lean*.35+(p.tilt||0);
  const head={x:sh.x+Math.sin(headAng)*NECK, y:sh.y-Math.cos(headAng)*NECK};
  return {pose:p,info:p.info||{},hip,sh,shF,shB,legF,legB,armF,armB,head,headAng};
}
function getRig(o,poseOverride){return resolvePose(poseOverride||selectPose(o));}

/* ---------- rendering helpers ---------- */
const DARK='#050609';
function poly(pts){
  cx.beginPath(); cx.moveTo(pts[0].x,pts[0].y);
  for(let i=1;i<pts.length;i++) cx.lineTo(pts[i].x,pts[i].y);
}
function strokeW(pts,w,rim,extra){
  cx.lineCap=cx.lineJoin='round';
  cx.strokeStyle=rim; cx.lineWidth=w+(extra==null?3.7:extra); poly(pts); cx.stroke();
  cx.strokeStyle=DARK; cx.lineWidth=w; poly(pts); cx.stroke();
}
function jointDot(p,r,rim,outline){
  cx.fillStyle=rim; cx.beginPath(); cx.arc(p.x,p.y,r+(outline==null?2:outline),0,TAU); cx.fill();
  cx.fillStyle=DARK; cx.beginPath(); cx.arc(p.x,p.y,r,0,TAU); cx.fill();
}
function ribbon(anchor, len, drop, col, phase, back, ctrl){
  const t=T*.115+(ctrl||0);
  const p0={x:anchor.x,y:anchor.y};
  const p1={x:anchor.x-len*.34, y:anchor.y+len*(drop*.38-.36*back)+Math.sin(t+phase)*2.2};
  const p2={x:anchor.x-len*.72, y:anchor.y+len*(drop*.82-.66*back)+Math.sin(t+1.15+phase)*4.2};
  const p3={x:anchor.x-len*(.93+.1*back), y:anchor.y+len*(drop-.94*back)+Math.sin(t+2.0+phase)*6.0};
  const seg=7, pts=[];
  for(let i=0;i<=seg;i++){
    const u=i/seg, v=1-u;
    pts.push({
      x:v*v*v*p0.x+3*v*v*u*p1.x+3*v*u*u*p2.x+u*u*u*p3.x,
      y:v*v*v*p0.y+3*v*v*u*p1.y+3*v*u*u*p2.y+u*u*u*p3.y
    });
  }
  cx.lineCap='round'; cx.lineJoin='round';
  for(let pass=0;pass<2;pass++){
    for(let i=0;i<seg;i++){
      const u=(i+.5)/seg;
      const w=(7.6-4.4*u)*(pass?1:.72);
      cx.strokeStyle=pass?col:'rgba(4,6,9,.72)';
      cx.lineWidth=pass?w:w+2.4;
      cx.beginPath(); cx.moveTo(pts[i].x,pts[i].y); cx.lineTo(pts[i+1].x,pts[i+1].y); cx.stroke();
    }
  }
  /* tiny highlight along the top edge */
  cx.strokeStyle='rgba(255,255,255,.26)'; cx.lineWidth=1.2;
  cx.beginPath(); cx.moveTo(pts[1].x,pts[1].y-1.6);
  for(let i=2;i<seg;i++) cx.lineTo(pts[i].x,pts[i].y-1.6); cx.stroke();
}
function drawCape(o,r,back){
  const L=o.lk; if(!L||!L.cp) return;
  const sh=r.sh, hip=r.hip;
  const sw=Math.sin(T*.125+(o.x||0)*.01)*3.6, sw2=Math.sin(T*.085+1.1)*3.0;
  const cp=L.cp;
  cx.save();
  cx.fillStyle=cp;
  cx.beginPath();
  cx.moveTo(sh.x-1,sh.y-2);
  cx.quadraticCurveTo(sh.x-27-8*back, sh.y+24+sw, hip.x-34-11*back, hip.y+8+sw2);
  cx.quadraticCurveTo(hip.x-20, hip.y+13+sw*.5, hip.x-6, hip.y-11);
  cx.closePath(); cx.fill();
  cx.strokeStyle='rgba(0,0,0,.5)'; cx.lineWidth=1.6; cx.stroke();
  /* folded inner panel */
  cx.strokeStyle='rgba(255,255,255,.16)'; cx.lineWidth=1.2;
  cx.beginPath(); cx.moveTo(sh.x-5,sh.y+3);
  cx.quadraticCurveTo(sh.x-22-6*back, sh.y+20+sw*.7, hip.x-22-8*back, hip.y+5+sw2*.7); cx.stroke();
  cx.restore();
}
function drawScarf(o,r,back){
  if(!o.scarf) return;
  const col=C((o.lk&&o.lk.c)||'#f42a41');
  const a1={x:r.sh.x-1.5,y:r.sh.y+2};
  ribbon(a1, 30, .48, col, 0, back, (o.x||0)*.001);
  ribbon(a1, 24, .62, col, 1.15, back, (o.x||0)*.001);
  /* knot */
  cx.fillStyle='rgba(4,6,9,.75)'; cx.beginPath(); cx.arc(a1.x,a1.y,5.8,0,TAU); cx.fill();
  cx.fillStyle=col; cx.beginPath(); cx.arc(a1.x,a1.y,4.1,0,TAU); cx.fill();
}
function drawHeadgear(o,r){
  const L=o.lk; if(!L||!L.h) return;
  const c=L.c;
  cx.save();
  cx.translate(r.head.x,r.head.y);
  cx.rotate(r.headAng*.55);
  cx.fillStyle=c; cx.strokeStyle=c; cx.lineWidth=3; cx.lineJoin='round';
  if(L.h==1) cx.fillRect(-9,-12,18,6);
  else if(L.h==2){cx.beginPath(); cx.ellipse(0,-8,11,7,0,0,TAU); cx.fill()}
  else if(L.h==3){cx.beginPath(); cx.moveTo(-6,-8); cx.lineTo(-11,-20); cx.moveTo(6,-8); cx.lineTo(11,-20); cx.stroke()}
  else if(L.h==4){cx.beginPath(); cx.moveTo(-7,-8); cx.lineTo(-3,-20); cx.lineTo(0,-9); cx.lineTo(4,-21); cx.lineTo(7,-8); cx.fill()}
  else if(L.h==5){for(let j=-1;j<2;j++) cx.fillRect(j*7-2,-17,4,9); cx.fillRect(-10,-10,20,3)}
  else if(L.h>5) hg(L.h,0,0,L.c,1);
  cx.restore();
}
function drawEye(o,r){
  const h=r.head, ha=r.headAng;
  const fx=Math.cos(ha), fy=Math.sin(ha), ux=Math.sin(ha), uy=-Math.cos(ha);
  const ex=h.x+fx*3.7+ux*.7, ey=h.y+fy*3.7+uy*.7;
  const col=o.eye||'#ffc080';
  cx.save(); cx.lineCap='round';
  if(o.dead){
    cx.strokeStyle=col; cx.lineWidth=2;
    cx.beginPath(); cx.moveTo(ex-3.3,ey-3.3); cx.lineTo(ex+3.3,ey+3.3);
    cx.moveTo(ex+3.3,ey-3.3); cx.lineTo(ex-3.3,ey+3.3); cx.stroke();
  }else{
    const blink=((T+Math.abs(Math.round(o.x||0)))%196)<5;
    if(blink){
      cx.strokeStyle=col; cx.lineWidth=1.7;
      cx.beginPath(); cx.moveTo(ex-3.2,ey+.2); cx.lineTo(ex+3.2,ey+.2); cx.stroke();
    }else{
      cx.fillStyle=col; cx.globalAlpha=.3; cx.beginPath(); cx.arc(ex,ey,5.0,0,TAU); cx.fill();
      cx.globalAlpha=1; cx.beginPath(); cx.arc(ex,ey,2.45,0,TAU); cx.fill();
      cx.fillStyle='#fff'; cx.beginPath(); cx.arc(ex-.75,ey-.8,.78,0,TAU); cx.fill();
    }
    if(o.hit>0){
      cx.strokeStyle='rgba(255,255,255,.8)'; cx.lineWidth=1.4;
      cx.beginPath(); cx.moveTo(ex-4.2,ey-3.0); cx.lineTo(ex+4.0,ey+3.0); cx.stroke();
    }
  }
  cx.restore();
}

function drawHeroRig(o,r,scale){
  const L=o.lk||{};
  const p=r.pose;
  const rim=(o.hit>0&&T%4<2)?'#fff':(o.rg&&T%20<10)?'#ff1744':o.col;
  const back=clamp(Math.abs(speedOf(o))/3.6,0,1);

  /* back layers: cape and scarf tails */
  drawCape(o,r,back);
  drawScarf(o,r,back);

  /* back arm + back leg */
  strokeW([r.shB,r.armB.joint,r.armB.end],5.8,rim);
  jointDot(r.armB.end,3.25,rim,2.0);
  strokeW([r.hip,r.legB.joint,r.legB.end],6.3,rim);

  /* torso and neck */
  strokeW([r.hip,r.sh],8.4,rim,3.8);
  const neckBase={x:r.sh.x+Math.sin(r.headAng)*4.2,y:r.sh.y-Math.cos(r.headAng)*4.2};
  strokeW([r.sh,neckBase],4.9,rim,3.5);

  /* costume sash (same visual cue as the original look layer) */
  if(L.c){
    cx.save(); cx.globalAlpha=.42; cx.strokeStyle=L.c; cx.lineCap='round'; cx.lineWidth=5.4;
    cx.beginPath();
    cx.moveTo(lerp(r.hip.x,r.sh.x,.04), lerp(r.hip.y,r.sh.y,.04)+1);
    cx.lineTo(lerp(r.hip.x,r.sh.x,.82), lerp(r.hip.y,r.sh.y,.82));
    cx.stroke(); cx.restore();
  }

  /* front leg */
  strokeW([r.hip,r.legF.joint,r.legF.end],6.3,rim);

  /* head: hollow rounded ring with a crisp rim and a living eye */
  cx.lineCap='round';
  cx.beginPath(); cx.arc(r.head.x,r.head.y,HEAD_R,0,TAU);
  cx.strokeStyle=rim; cx.lineWidth=9.0; cx.stroke();
  cx.strokeStyle=DARK; cx.lineWidth=5.0; cx.stroke();
  drawEye(o,r);
  drawHeadgear(o,r);

  /* front arm (drawn after the head so a guard hand can sit in front of the chin) */
  strokeW([r.shF,r.armF.joint,r.armF.end],5.8,rim);
  jointDot(r.armF.end,3.25,rim,2.0);

  /* weapon / ranged item / magic orb at the front hand */
  const k=o.ak, at=o.at||0, ad=o.ad||1, q=at>0?Math.sin(PI*(1-at/ad)):0;
  if(o.wn&&k!=='r'&&k!=='m'){
    const a=r.armF.end, b=r.armF.joint;
    const oldLook=wlook;
    wlook=o===P&&S.wl?S.wl:0;
    cx.save();
    cx.translate(a.x,a.y);
    cx.rotate(Math.atan2(a.y-b.y,a.x-b.x));
    try{ drawW(o.wn,o.wc,o.wt); }finally{ cx.restore(); wlook=oldLook; }
  }
  if(k==='r'&&at>0){
    const h=r.armF.end;
    cx.save(); cx.translate(h.x,h.y); cx.scale(.9,.9);
    drawP(rshape(o), o===P?best('r')[5]:o.col, 0, 0);
    cx.restore();
  }
  if(k==='m'&&at>0&&q>.25){
    const h=r.armF.end, noor=ad>=24;
    cx.save(); cx.translate(h.x+6,h.y); cx.scale(noor?.74:.6,noor?.74:.6);
    drawP(mshape(o), o===P?best('m')[5]:o.col, 0, 1);
    cx.restore();
  }

  /* block shimmer arc (the FX layer adds the full shield flare on top) */
  if(o.bk){
    cx.save();
    cx.strokeStyle='rgba(120,200,255,.55)'; cx.lineWidth=3.6; cx.lineCap='round';
    cx.beginPath(); cx.arc(r.sh.x+14,r.sh.y+8,39,-1.05,1.05); cx.stroke();
    cx.strokeStyle='rgba(255,255,255,.25)'; cx.lineWidth=1.2;
    cx.beginPath(); cx.arc(r.sh.x+14,r.sh.y+8,44,-.85,.85); cx.stroke();
    cx.restore();
  }

  /* slash / kick arcs are provided by combat-fx.js through the global swipe hook */
  if(typeof swipe==='function') swipe(o,r.sh,q);

  /* gold charge wisps while a finisher is in motion (also extended by FX) */
  if(o.fin&&at>0){
    cx.save(); cx.strokeStyle='rgba(255,209,102,.5)'; cx.lineCap='round';
    for(let n=0;n<5;n++){
      const yy=-((T*4+n*21)%104), xx=Math.sin(n*4.3+T*.13)*22;
      if(yy<-100) continue;
      cx.globalAlpha=.25+.3*(1+yy/104);
      cx.lineWidth=1.6; cx.beginPath(); cx.moveTo(xx,yy); cx.lineTo(xx+Math.sin(n)*2,yy-11); cx.stroke();
    }
    cx.restore();
  }
}

/* Apply the exact character-space transform used for the hero. Shared with ghost draws. */
function applyBodyTransform(o){
  const s=SZ(o);
  cx.translate(o.x,GY-o.y);
  cx.scale(o.f*s*((o.lk&&o.lk.nw)||1),s);
  if(o.hit>0&&!o.dead) cx.translate(Math.sin(T*2.9)*.9*Math.min(1,o.hit/13),0);
  if(o.dg>0&&!o.dead){
    const dir=((o.vx||0)*(o.f||1)<0)?-1:1;
    const prog=clamp(1-(o.dg||0)/14,0,1);
    cx.translate(0,-6);
    cx.translate(18,-44); cx.rotate(dir*prog*TAU); cx.translate(-18,44);
  }else if(o.dead){
    cx.rotate(-Math.min(o.dead,16)/16*1.5);
  }
  return s;
}

function drawHero(o){
  const s=SZ(o), rig=getRig(o);
  shadow(o,s);
  cx.save();
  applyBodyTransform(o);
  drawHeroRig(o,rig,s);
  cx.restore();
}

/* translucent motion silhouette used by combat-fx.js for afterimages */
function drawGhost(o,opt){
  opt=opt||{};
  const alpha=opt.alpha==null?.35:opt.alpha;
  if(alpha<=.01) return;
  const rig=getRig(o), col=opt.color==null?o.col:opt.color;
  cx.save();
  applyBodyTransform(o);
  cx.globalAlpha=alpha;
  cx.globalCompositeOperation='lighter';
  cx.lineCap=cx.lineJoin='round';
  cx.strokeStyle=col;
  const limbs=[[rig.shB,rig.armB.joint,rig.armB.end],[rig.hip,rig.legB.joint,rig.legB.end],
    [rig.hip,rig.sh],[rig.hip,rig.legF.joint,rig.legF.end],[rig.shF,rig.armF.joint,rig.armF.end]];
  for(const pts of limbs){
    cx.lineWidth=pts.length===2?9:7.2; cx.beginPath(); cx.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length;i++) cx.lineTo(pts[i].x,pts[i].y);
    cx.stroke();
  }
  cx.lineWidth=6.4; cx.beginPath(); cx.arc(rig.head.x,rig.head.y,HEAD_R,0,TAU); cx.stroke();
  cx.globalAlpha=alpha*.55; cx.strokeStyle='#ffffff';
  for(const pts of limbs){
    cx.lineWidth=pts.length===2?2.6:2.1; cx.beginPath(); cx.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length;i++) cx.lineTo(pts[i].x,pts[i].y);
    cx.stroke();
  }
  cx.restore();
}

/* ---------- install override ---------- */
const prevDf=dF;
dF=function(o){
  if(o!==P||!S) return prevDf(o);
  drawHero(o);
};

/* small read-only API for the FX layer / tests */
window.DesiAnim={
  getPose:selectPose,
  getRig,
  resolvePose,
  drawGhost,
  drawHero,
  speedOf,
  isHero:o=>o===P,
  applyBodyTransform
};
})();
