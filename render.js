"use strict";
const f=field;
function box(x,y,w,h,color){
  f.fillStyle=color;f.fillRect(Math.round(x),Math.round(y),w,h);
}
function drawCell(x,y,type){
  const seed=(x*43+y*91+x*y*13)%53;
  f.save();f.translate(x*T,y*T);
  const palette=[["#332c4a","#37304e","#433956"],["#233850","#263b54","#304963"],["#392841","#3c2c46","#503657"]][level];
  box(0,0,32,32,palette[seed%2]);
  box(0,31,32,1,"#130e251b");box(31,0,1,32,"#130e251b");
  if(seed%3===1){
    box(seed%22+2,6,4,2,palette[2]);box(seed%22+6,11,2,2,palette[2]);box(22,23,5,2,palette[2]);
  }
  if(type==="~"){
    box(0,0,32,32,"#183775");box(0,2,32,28,"#21529a");
    for(let i=0;i<3;i++){
      const k=9+Math.round(Math.sin(clock*2+i+seed)*6);
      box(k,i*9+5,9,2,"#308fdb");box(k+8,i*9+3,6,2,"#55bee3");
    }
  }else if(type==="#"){
    box(0,0,32,32,"#15172d");box(1,0,30,29,"#575675");
    box(2,1,28,25,"#aca7c7");box(3,3,26,22,"#737895");
    box(5,5,22,17,"#888ba7");box(7,7,18,13,"#7f809e");
    for(let i of [5,24])for(let j of [5,20]){box(i,j,3,4,"#414159");box(i,j,3,2,"#ded7dc")}
  }else if(type==="b"){
    box(0,0,32,32,"#41203a");
    for(let j=0;j<3;j++)for(let i=0;i<(j===1?3:2);i++){
      const a=j===1?[0,8,24][i]:16*i,b=j===1&&i!==1?7:15;
      box(a,j*10,b,9,"#a84545");box(a,j*10,b,7,"#cd634e");box(a,j*10,b,2,"#fa9469");
      box(a,j*10+2,2,5,"#ed7858");
    }
  }
  f.restore();
}
function drawBuff(){
  const x=buff.x*T,y=buff.y*T+Math.round(Math.sin(clock*3)*2);
  const color=buff.kind?"#ffcc44":"#73edff";
  f.save();f.translate(x,y);
  box(-11,-11,22,22,"#191532");box(-9,-9,18,18,color);box(-7,-7,14,14,"#20244b");
  if(buff.kind){
    box(-2,-6,5,4,color);box(-4,-2,9,3,color);box(0,1,3,3,color);box(-2,4,3,2,color);
  }else{
    box(-5,-5,10,7,color);box(-3,2,6,2,color);box(-1,4,2,1,color);box(0,-3,3,5,"#298dda");
  }
  f.restore();
}
function drawTank(p){
  if(!p.hp)return;
  const [lit,color,dark,shade]=p.id?["#ffd18e","#ff5946","#c92742","#771e40"]:["#c2ffff","#32cfff","#0c77df","#14469a"];
  f.save();f.translate(Math.round(p.x*T),Math.round(p.y*T));
  if(p.inv>0&&Math.floor(p.inv*10)%2)f.globalAlpha=.45;
  if(p.shield){
    f.strokeStyle="#6cfbff";f.lineWidth=2;
    f.beginPath();f.arc(0,0,17+Math.sin(clock*5),0,Math.PI*2);f.stroke();
  }
  if(p.rapid>0)box(-12,17,Math.ceil(p.rapid*4),2,"#ffe782");
  if(clock<2.2){
    f.fillStyle=lit;f.font="bold 13px monospace";f.textAlign="center";f.fillText(p.id?solo?"GPU":"P2":"P1",0,-24);
    box(-4,-22,8,2,color);box(-2,-20,4,2,color);
  }
  f.rotate(Math.PI/2*p.dir);
  box(-14,-14,28,29,"#101024");box(-9,-12,18,25,dark);box(-8,-12,16,21,color);
  for(let a of [-13,8]){
    box(a,-13,5,26,shade);
    for(let i=0;i<6;i++)box(a,-13+Math.floor(p.tracks*18)%4+i*4,5,2,i%2?color:dark);
    box(a,-13,5,3,lit);box(a,10,5,2,color);
  }
  box(-5,-4,10,16,shade);box(-7,-8,14,16,shade);
  box(-6,-8,12,13,lit);box(-5,-6,10,10,color);
  const pos=-18+Math.round(30*p.kick);
  box(-4,pos,8,16,"#140f29");box(-2,pos,4,15,lit);box(0,pos,2,15,dark);
  box(-3,pos,6,4,color);box(-3,pos,6,1,lit);
  box(-4,-4,8,8,dark);box(-3,-4,6,6,lit);box(-2,-3,4,4,color);
  f.restore();
}
function render(){
  f.save();
  box(0,0,W*T,H*T,"#15152c");
  if(shake>0&&!still)f.translate(Math.round((Math.random()-.5)*shake*20),Math.round((Math.random()-.5)*shake*20));
  grid.forEach((row,y)=>row.forEach((v,x)=>drawCell(x,y,v)));
  if(buff.wait<=0)drawBuff();
  tanks.forEach(drawTank);
  shots.forEach(s=>{
    const x=s.x*T,y=s.y*T;
    for(let i=3;i>0;i--)box(x-2-i*s.dx*3,y-2-i*s.dy*3,4,4,s.id?"#ff644a":"#41cfff");
    box(x-3,y-3,6,6,"#fff9c1");
  });
  for(const a of particles){
    const d=Math.ceil(a.t*10);
    box(a.x*T-d/2,a.y*T-d/2,d,d,a.col);
  }
  f.restore();
}
let last=0;
function loop(now){
  let dt=Math.min(.075,(now-last)/1000);
  last=now;
  if(state==="play"){
    while(dt>0&&state==="play"){
      const tick=Math.min(dt,1/120);
      step(tick);dt-=tick;
    }
    render();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
