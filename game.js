"use strict";
const field=ctx("field");
const W=21,H=13,T=32;
const vector=[[0,-1],[1,0],[0,1],[-1,0]];
const bind=[["KeyW","KeyD","KeyS","KeyA","KeyJ"],["ArrowUp","ArrowRight","ArrowDown","ArrowLeft","Enter"]];
const keys=new Set();
const arenas=[
  [".....##....",
   ".#..b....b.",
   ".b..b.~~.b.",
   "....b....#.",
   "..##..bb...",
   ".....#...bb",
   "....bb....."],
  ["..b...b....",
   "..b.#...##.",
   "....#.b....",
   ".~~...b.bb.",
   "....#...#..",
   "..b.#.~...b",
   "....b.~...."],
  ["....b...#..",
   ".bb...#...b",
   "....~.#.b..",
   ".#..~...b.#",
   "...bb.#....",
   ".....b..#b.",
   ".b.#......."]
];
const names=["落日峡谷","双子湖","暮色要塞"];
let state="home",solo=true,level=0,grid,tanks,shots,particles,buff,clock,finish,shake,brain;
let audio,sound=true;
function enableAudio(){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==="suspended")audio.resume();
}
function tone(start,end,length=.1,wave="square",delay=0){
  if(!audio||!sound)return;
  const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
  o.type=wave;o.frequency.setValueAtTime(start,t);
  o.frequency.exponentialRampToValueAtTime(end,t+length);
  g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.0001,t+length);
  o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+length);
}
function ping(){enableAudio();tone(440,760,.12)}
function start(single,index=0){
  solo=single;level=index;
  $("panel").close();$("home").hidden=true;$("game").hidden=false;$("pause").hidden=false;
  document.body.className="playing"+(solo?"":" duo");
  $("foe").textContent=solo?"GPU":"P2";
  $("round").textContent=(solo?"第 "+(level+1)+" 关 · ":"")+names[level];
  $("hint").textContent=solo?"WASD 移动   J / 空格 开火   Esc 暂停       WebGPU · "+engine.label+" · "+engine.count.toLocaleString()+" 条路线":"P1   W A S D  移动   J  开火      |      P2   方向键  移动   回车  开火";
  keys.clear();state="play";clock=shake=0;finish=null;brain={wait:0,dir:-1};
  const rows=arenas[level];
  grid=Array.from({length:H},(_,y)=>{
    const line=rows[Math.min(y,H-1-y)];
    return Array.from({length:W},(_,x)=>line[Math.min(x,W-1-x)]);
  });
  tanks=[0,1].map(id=>({x:id?18.5:2.5,y:6.5,dir:id?3:1,id,hp:3,cool:0,inv:0,shield:0,rapid:0,tracks:0,kick:0}));
  shots=[];particles=[];buff={x:10.5,y:6.5,kind:0,wait:0};
  if(solid(buff.x,buff.y))buff.y=4.5;
  makePads();updateScore();ping();tone(660,880,.16,"square",.12);
  render();
}
function updateScore(){
  tanks.forEach((p,i)=>$("life"+(i+1)).textContent="♥".repeat(p.hp)+"♡".repeat(3-p.hp));
}
function home(){
  state="home";keys.clear();$("panel").close();$("home").hidden=false;$("game").hidden=true;
  $("pause").hidden=true;document.body.className="";
}
function dialog(title,copy,actions){
  keys.clear();$("heading").textContent=title;$("details").innerHTML=copy;
  $("actions").replaceChildren();
  actions.forEach(([label,fn],i)=>{
    const button=document.createElement("button");
    button.className="block "+(i?"purple":"gold");
    button.textContent=label;button.onclick=()=>{ping();fn()};
    $("actions").append(button);
  });
  $("panel").showModal();
}
function help(){
  ping();state="help";
  dialog("操作说明",`
    <div class="blue">P1　W A S D 移动　J 或空格开火</div>
    <div class="red">P2　方向键移动　回车开火</div>
    <p>沿移动方向射击，长按可连续开火。<br>触屏可用方向键和开火键，双人共用屏幕。<br>按 Esc 暂停，按 F 切换全屏。</p>
    <p>每方有 3 颗心，先击败对手就赢。<br>单人共 3 关，每关开始时回满生命。<br>单人对手由本机显卡通过 WebGPU 操控。</p>
    <p>砖墙能打碎，钢墙能挡住炮弹，水面可射穿。<br>拾取蓝色护盾抵挡一次命中，<br>黄色闪电可加快射速 6 秒。</p>`,[["返回",home]]);
}
function resume(){$("panel").close();state="play";keys.clear();makePads()}
function pause(){
  if(state==="paused")return resume();
  if(state!=="play"||finish)return;
  state="paused";dialog("已暂停",names[level],[["继续游戏",resume],["重新开始",()=>start(solo,level)],["返回主菜单",home]]);
}
function results(){
  state="end";
  const won=tanks[1].hp===0,more=solo&&won&&level<2;
  const title=solo?(won?(more?"闯关成功":"全关通关！"):"挑战失败"):(won?"蓝方获胜！":"红方获胜！");
  const next=more?level+1:solo?(won?0:level):(level+1)%arenas.length;
  dialog(title,"蓝方 "+tanks[0].hp+"　∶　"+tanks[1].hp+" 红方",[[more?"进入下一关":solo&&!won?"重试本关":"再来一局",()=>start(solo,next)],["返回主菜单",home]]);
}
$("solo").onclick=single;
$("versus").onclick=()=>start(false,Math.floor(Math.random()*3));
$("help").onclick=help;$("pause").onclick=pause;
$("panel").oncancel=e=>{e.preventDefault();if(state==="paused")resume();else home()};
$("sound").onclick=()=>{
  sound=!sound;$("sound").classList.toggle("toggle",!sound);
  $("sound").ariaLabel=$("sound").title=sound?"关闭音效":"开启音效";
  if(sound)ping();
};
$("full").hidden=!document.fullscreenEnabled;
$("full").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.onfullscreenchange=()=>{
  $("full").classList.toggle("toggle",!!document.fullscreenElement);
  $("full").ariaLabel=$("full").title=document.fullscreenElement?"退出全屏 (F)":"全屏 (F)";
};
document.addEventListener("keydown",e=>{
  const k=e.code;
  if(e.repeat)return;
  if(k==="KeyF"&&!e.ctrlKey&&!e.metaKey&&!$("full").hidden){$("full").click();return}
  if(state==="play"){
    if(k==="Escape"||k==="KeyP"){e.preventDefault();pause();return}
    if([...bind.flat(),"Space","NumpadEnter"].includes(k)){
      e.preventDefault();keys.add(k);
    }
  }else if(state==="paused"&&k==="KeyP")resume();
  else if(state==="home"&&k==="Enter"&&document.activeElement===document.body)single();
});
document.addEventListener("keyup",e=>keys.delete(e.code));
window.addEventListener("blur",()=>{keys.clear();if(state==="play")pause()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="play")pause()});
function makePads(){
  $("touch").replaceChildren();
  for(const controls of bind.slice(0,solo?1:2)){
    const pad=document.createElement("div");
    pad.className="pad";pad.innerHTML='<div class="directions"></div>';
    const buttons=[];
    for(let i=0;i<5;i++){
      const btn=document.createElement("button");
      btn.textContent=["▲","▶","▼","◀","开火"][i];
      if(i===4)btn.className="fire";
      (i===4?pad:pad.firstChild).append(btn);buttons.push(btn);
    }
    for(const target of [pad.firstChild,buttons[4]]){
      let held=null;
      function change(index){
        if(held===index)return;
        if(held!==null){keys.delete(controls[held]);buttons[held].classList.remove("down")}
        held=index;
        if(index!==null){keys.add(controls[index]);buttons[index].classList.add("down")}
      }
      function move(e){
        if(!target.hasPointerCapture(e.pointerId))return;
        if(target===buttons[4])return change(4);
        const b=target.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
        change(Math.abs(x)+Math.abs(y)<6?null:Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0);
      }
      target.onpointerdown=e=>{e.preventDefault();target.setPointerCapture(e.pointerId);move(e)};
      target.onpointermove=move;target.onlostpointercapture=()=>change(null);
    }
    $("touch").append(pad);
  }
}
const tile=(x,y)=>grid[Math.floor(y)]?.[Math.floor(x)]??"#";
const solid=(x,y)=>tile(x,y)!==".";
const near=(a,b,r)=>Math.abs(a.x-b.x)<r&&Math.abs(a.y-b.y)<r;
const center=n=>Math.floor(n)+.5;
function free(x,y,p){
  const r=.385;
  return !solid(x-r,y-r)&&!solid(x+r,y-r)&&!solid(x-r,y+r)&&!solid(x+r,y+r)&&!near({x,y},tanks[1-p.id],.82);
}
function moveTank(p,dir,dt){
  if(dir<0)return;
  p.dir=dir;
  const [dx,dy]=vector[dir],speed=dt*(solo&&p.id?botSpeed[level]:3.85);
  let x=p.x+dx*speed,y=p.y+dy*speed;
  // Ease into a narrow lane when the player turns near its center.
  const axis=dx?p.y:p.x,off=center(axis)-axis;
  if(Math.abs(off)<.385){
    const adjust=Math.sign(off)*Math.min(speed,Math.abs(off));
    if(dx)y+=adjust;else x+=adjust;
  }
  if(!free(x,y,p)){
    if(free(p.x+dx*speed,p.y+dy*speed,p)){x=p.x+dx*speed;y=p.y+dy*speed}
    else if(Math.abs(off)<.385&&free(dx?p.x:x,dx?y:p.y,p)){if(dx)x=p.x;else y=p.y}
    else return;
  }
  p.x=x;p.y=y;p.tracks+=speed;
}
function burst(x,y,col,n,force=2){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,v=Math.random()*force;
    particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:.15+Math.random()*.31,col});
  }
}
function fire(p){
  if(p.cool>0)return;
  const [dx,dy]=vector[p.dir];
  p.cool=p.rapid>0?.175:solo&&p.id?[.87,.65,.48][level]:.425;p.kick=.1;
  shots.push({x:p.x+dx*.33,y:p.y+dy*.33,dx,dy,id:p.id});
  burst(p.x+dx*.59,p.y+dy*.59,"#ffd664",4,1.5);
  tone(p.id?210:285,44,.14,"sawtooth");
}
function impact(p){
  if(p.inv>0)return;
  if(p.shield){p.shield=0;p.inv=.38;burst(p.x,p.y,"#84faff",22,4);tone(820,200,.22);return}
  p.hp--;p.inv=1.15;updateScore();shake=.16;
  burst(p.x,p.y,"#ff753e",23,4);burst(p.x,p.y,"#ffe88a",12,4);
  tone(150,18,.34,"sawtooth");
  if(!p.hp){
    finish=.9;shake=.32;burst(p.x,p.y,"#fff7cb",30,5);
    [330,415,494,660].forEach((n,i)=>tone(solo&&!p.id?330-i*65:n,180+n/3,.24,"triangle",i*.12));
  }
}
const botSpeed=[2.35,3.05,3.65];
async function single(){
  if(state!=="home")return;
  state="loading";ping();
  $("solo").disabled=$("versus").disabled=$("help").disabled=true;
  $("solo").lastChild.textContent="连接显卡";
  try{
    engine??=await createPlanner();
    start(true);
  }catch(e){gpuFailure(e)}
  finally{
    $("solo").lastChild.textContent="单人挑战";
    $("solo").disabled=$("versus").disabled=$("help").disabled=false;
  }
}
function gpuFailure(error){
  if(error)console.error(error);
  engine=null;
  if(state!=="loading"&&(!solo||state==="home"||state==="help"))return;
  state="error";
  $("panel").close();
  dialog("显卡连接失败","单人挑战需要硬件 WebGPU。请在 Chrome 或 Edge 中开启图形加速并重新打开游戏。",[["返回主菜单",home]]);
}
function bot(dt){
  if(clock<.65||brain.busy)return;
  const p=tanks[1];
  if(brain.dir<0){
    brain.wait-=dt;
    if(brain.wait>0)return;
    const turn=brain;
    turn.busy=true;
    engine.plan().then(action=>{
      turn.busy=false;
      if(turn!==brain||state!=="play"||finish)return;
      const dir=action%4;
      p.dir=dir;
      if(action>=4){
        if(turn.aim===dir)fire(p);
        turn.aim=dir;
        turn.wait=[.24,.16,.1][level];
      }else{
        turn.aim=-1;
        turn.dir=dir;
        turn.goal=center(dir%2?p.x:p.y)+vector[dir][dir%2?0:1];
      }
    }).catch(gpuFailure);
    return;
  }
  const x=p.x,y=p.y;
  moveTank(p,brain.dir,dt);
  const axis=brain.dir%2?"x":"y";
  if(Math.abs(p[axis]-brain.goal)<.017){
    p[axis]=brain.goal;brain.dir=-1;
  }else if(x===p.x&&y===p.y)brain.dir=-1;
}
function step(dt){
  clock+=dt;shake=Math.max(0,shake-dt);
  particles=particles.filter(f=>{f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=dt*3;return f.t>0});
  if(finish!==null){finish-=dt;if(finish<=0)results();return}
  buff.wait-=dt;
  for(const p of tanks){
    for(const k of ["cool","inv","rapid","kick"])p[k]=Math.max(0,p[k]-dt);
    if(p.id&&solo)bot(dt);
    else{
      const buttons=bind[p.id];
      let dir=-1;
      for(const k of keys){const d=buttons.indexOf(k);if(d>=0&&d<4)dir=d}
      moveTank(p,dir,dt);
      if(keys.has(buttons[4])||keys.has(p.id?"NumpadEnter":"Space"))fire(p);
    }
    if(buff.wait<=0&&near(p,buff,.64)){
      if(buff.kind)p.rapid=6;else p.shield=1;
      burst(p.x,p.y,"#86ffea",14);tone(480,1060,.22);
      buff.kind=1-buff.kind;buff.wait=8;
    }
  }
  for(const s of shots){
    if(s.dead)continue;
    const travel=dt*(solo&&s.id?7.6+level:10.5);
    s.x+=s.dx*travel;s.y+=s.dy*travel;
    const t=tile(s.x,s.y);
    if(t==="b"||t==="#"){
      if(t==="b"){
        grid[Math.floor(s.y)][Math.floor(s.x)]=".";
        burst(s.x,s.y,"#e67c55",12,3);tone(120,38,.14);
      }else burst(s.x,s.y,"#ffd8a2",5);
      s.dead=true;continue;
    }
    const other=shots.find(b=>!b.dead&&b.id!==s.id&&near(s,b,.21));
    if(other){s.dead=other.dead=true;burst(s.x,s.y,"#fff8c4",9);continue}
    const enemy=tanks[1-s.id];
    if(near(s,enemy,.43)){impact(enemy);s.dead=true;if(finish)break}
  }
  shots=shots.filter(s=>!s.dead);
}
