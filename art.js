"use strict";
const $ = id => document.getElementById(id);
const ctx = id => $(id).getContext("2d");
function titleArt(){
  const c=ctx("logo");
  const mask=document.createElement("canvas");
  mask.width=260; mask.height=106;
  const m=mask.getContext("2d");
  const glyphs=[
    [[4,1,4,16],[1,6,10,4],[1,16,5,4],[5,15,4,4],[9,14,2,4],[12,1,13,17],[10,19,17,4]],
    [[11,0,5,6],[1,2,25,4],[3,7,21,9],[7,15,4,4],[6,18,4,2],[4,19,5,2],[1,20,6,3],[15,15,5,8],[19,19,7,4],[22,17,4,2]],
    [[1,2,12,4],[9,5,4,5],[8,10,4,3],[7,13,4,3],[5,16,4,3],[3,18,5,3],[1,20,5,3],[1,7,3,3],[3,9,3,3],[5,11,3,3],[8,14,4,3],[10,17,4,4],[14,5,13,4],[20,0,5,23],[16,20,5,3],[14,11,3,3],[15,14,4,3]],
    [[1,1,4,3],[3,3,4,4],[4,11,3,5],[3,14,3,5],[1,17,4,5],[9,3,15,4],[13,0,5,14],[20,6,4,6],[7,10,20,4],[12,14,5,3],[11,17,4,2],[9,19,5,2],[7,21,5,2],[17,14,4,3],[19,17,4,2],[20,19,5,2],[22,21,5,2]]
  ];
  glyphs.forEach((parts,i)=>{
    m.save();m.setTransform(2,0,-.22,2,17+i*59,7);
    for(const r of parts)m.fillRect(...r);
    if(i===0){m.clearRect(16,5,5,3);m.clearRect(16,11,5,3)}
    if(i===1)m.clearRect(7,10,13,3);
    m.restore();
  });
  const data=m.getImageData(0,0,260,65).data;
  function layer(rad,dy,color){
    c.fillStyle=color;
    for(let y=0;y<65;y++)for(let x=0;x<260;x++){
      if(data[(y*260+x)*4+3]>128)c.fillRect(x-rad,y+dy-rad,rad*2+1,rad*2+1);
    }
  }
  layer(4,9,"#160e2e");layer(4,0,"#160e2e");layer(1,8,"#84344a");layer(1,5,"#d84b21");layer(1,2,"#fe8317");
  layer(0,0,"#fff7b1");
  for(let y=0;y<64;y++)for(let x=0;x<260;x++){
    const i=(y*260+x)*4+3;
    if(data[i]>128&&data[i-2080]>128){
      c.fillStyle=y<15?"#ffed7b":y<28?"#ffda48":y<40?"#ffb421":"#ff9d19";
      c.fillRect(x,y,1,1);
    }
  }
  const font={T:[31,31,4,4,4,4,4],A:[14,27,27,31,27,27,27],N:[17,25,29,31,23,19,17],K:[25,27,30,28,30,27,25],
    D:[30,27,27,27,27,27,30],U:[27,27,27,27,27,27,14],E:[31,24,24,30,24,24,31],L:[24,24,24,24,24,24,31]};
  const draw=(y,col)=>{
    c.fillStyle=col;
    [..."TANK DUEL"].forEach((ch,i)=>font[ch]?.forEach((bits,j)=>{
      for(let k=0;k<5;k++)if(bits&(16>>k))c.fillRect(61+i*16+k*2,y+j*2,2,2);
    }));
    for(const side of [-1,1]){
      const x=130+side*84;
      [4,14,31,14,10].forEach((bits,j)=>{for(let k=0;k<5;k++)if(bits&(16>>k))c.fillRect(x-5+k*2,y+2+j*2,2,2)});
      for(let i=0;i<3;i++)c.fillRect(side===1?225:13+i*4,y+3+3*i,22-i*4,2);
    }
  };
  for(let x=-1;x<=1;x++)for(let y=74;y<=78;y++){
    c.save();c.translate(x,0);draw(y,"#201437");c.restore();
  }
  draw(75,"#fff4be");
}
titleArt();

let skyWidth,skyHeight,stars=[];
function landscape(){
  const w=skyWidth=Math.round(312*innerWidth/Math.min(innerHeight,innerWidth*1.55));
  const h=skyHeight=Math.round(312*innerHeight/Math.min(innerHeight,innerWidth*1.55));
  for(const name of ["landscape","sparkles"]){$(name).width=w;$(name).height=h}
  const c=ctx("landscape");
  const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))};
  let seed=247;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  const mid=Math.round(w/2),portrait=w<=h, horizon=Math.round(h*(portrait?.685:.64));
  const grad=c.createLinearGradient(0,0,0,horizon);
  ["#100f30","#212052","#493182","#a94c9a","#f97980","#ffbd70"].forEach((col,i)=>grad.addColorStop(i/5,col));
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  stars=[];
  for(let i=0;i<w*h/630;i++){
    const x=Math.floor(rnd()*w),y=Math.floor(rnd()*h*.49);
    const color=["#8772be","#fbd6ce","#bb9ddd","#f9afbf"][i%4];
    rect(x,y,1,1,color);
    if(i%10===0)stars.push({x,y,t:rnd()*6});
  }
  const radius=Math.round(Math.min(w*.32,h*(portrait?.20:.183)));
  const sun=horizon-10;
  for(let i=-radius;i<=radius;i++){
    const d=Math.round(Math.sqrt(radius*radius-i*i));
    if(i> -24 && i%9===0 || i> -5 && i%9===1)continue;
    rect(mid-d,sun+i,d*2,1,i< -42?"#fff7ad":i< -28?"#ffe88b":i< -13?"#ffcf66":"#ffad59");
  }
  for(let n=0;n<36;n++){
    const y=h*(.22+rnd()*.4),x=rnd()*w;
    if(Math.abs(x-mid)<radius*.83)continue;
    const len=15+rnd()*68;
    const col=y<h*.37?"#694192":y<h*.46?"#d15d9f":"#ff9786";
    for(let j=0;j<6;j++)rect(x+len*(rnd()-.65),y+Math.floor(rnd()*5)*2,len*rnd(),2,col);
  }
  function pine(x,y,s,col){
    rect(x-s*.03,y-s*.6,s*.06+1,s*.6,col);
    for(let j=0;j<4;j++){
      const size=s*(.25+j*.055);
      for(let i=0;i<size;i+=2){
        const d=Math.floor((i*.48+1)*(rnd()*.4+.8));
        rect(x-d,y-s+s*.18*j+i,d*2+1,2,col);
      }
    }
  }
  function ridge(offset,amp,span,col,lit,trees){
    let prev=0,next=rnd(),noise=0;
    for(let x=0;x<w;x++){
      if(x%span===0){prev=next;next=rnd()}
      const v=prev+(next-prev)*(x%span/span);
      noise=noise*.85+rnd()*2-1;
      const y=Math.round(horizon+offset+noise-amp*(v*.68+Math.abs(x-mid)/mid*.8));
      rect(x,y,1,h-y,col);
      if((next>prev)===(x>mid))rect(x,y,1,rnd()*3+1,lit);
      if(trees&&rnd()<.38)pine(x,y+2,trees*(.35+rnd()*.65),col);
    }
  }
  ridge(7,38,36,"#9a4786","#cd5a8c",0);
  ridge(18,32,21,"#63367b","#7d4088",0);
  ridge(33,30,38,"#412865","#522e71",13);
  ridge(51,31,26,"#261c4b","#30214e",18);
  ridge(83,44,28,"#161337","#211740",23);
  const floor=Math.round(h*(portrait?.84:.81));
  const edge=Math.round(Math.min(w*.412,mid-(portrait?10:56)));
  for(let side=0;side<2;side++){
    c.save();if(side){c.translate(w,0);c.scale(-1,1)}
    for(let i=0;i<10;i++)pine(rnd()*edge*.44,floor+4,32+rnd()*h*.285,"#1c1641");
    pine(0,floor+6,h*.42,"#100f31");
    pine(edge*.14,floor+2,h*.245,"#111034");
    const lines=[0,3,7,11,17,25,33,45,60,76,100,140];
    for(let i=0;i<lines.length;i++){
      const end=edge-Math.floor(i*.9)*4+(i%3)*3;
      const y=floor+lines[i],height=lines[i+1]-lines[i]||50;
      rect(0,y,end,height,"#0c0c24");
      for(let x=-4;x<end;){
        const len=Math.min(end-x,Math.floor(6+rnd()*21));
        const palette=i<1?["#ffa06a","#f57960","#ffbe6c"]:i===1?["#a14259","#6b3056","#d64c4a"]:i<4?["#482049","#59264c","#25173c"]:["#161331","#100e27","#23163c"];
        rect(x,y,len-1,height-1,palette[Math.floor(rnd()*3)]);
        x+=len;
      }
      rect(end-3,y,3,height,i<4?"#ff8657":i<7?"#9c3a55":"#54224b");
    }
    for(let j=0;j<edge*.55;j++){
      const x=rnd()*edge,y=floor+Math.floor(rnd()*7)-3;
      rect(x,y,1+rnd()*2,1+rnd()*4,j%3?"#fc8c59":"#7e3351");
    }
    const scale=Math.min(edge/115,h/221);
    const sprite=document.createElement("canvas");
    sprite.width=112;sprite.height=74;
    const pen=sprite.getContext("2d");
    pen.translate(0,74);
    heroTank(pen,side);
    c.imageSmoothingEnabled=false;
    c.drawImage(sprite,Math.round(edge-114*scale),floor-Math.round(74*scale),Math.round(112*scale),Math.round(74*scale));
    c.restore();
  }
}
function heroTank(c,red){
  const colors=red?["#591d45","#992441","#e4373c","#ff6143","#ffaa67","#ffe4a1"]:
    ["#192559","#114d95","#087ed1","#19bcff","#5eeaff","#ceffff"];
  const [shadow,deep,base,bright,light,white]=colors;
  const ink="#0d0d25",steel="#494565",iron="#292643",silver="#817392";
  function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  // Rows describe the silhouette from the top down.
  function rows(y,arr){for(const [x,w,h,col] of arr){r(x,y,w,h,col);y+=h}}
  r(25,-70,2,37,ink);r(26,-69,1,33,silver);r(24,-71,4,3,ink);r(25,-71,2,2,light);
  for(let i=0;i<22;i++){
    const dy=Math.round(Math.sin(i*.29)*1.6);
    r(3+i,-65+dy,1,12,ink);r(3+i,-64+dy,1,10,i<9?base:bright);
    r(3+i,-64+dy,1,2,light);
  }
  rows(-22,[[8,74,15,ink],[11,68,3,ink],[15,60,3,ink],[18,54,2,ink]]);
  for(let i=0;i<12;i++)r(18+i*5,-4,3,3,iron);
  for(let i=0;i<5;i++){
    const x=13+i*13;
    rows(-19,[[x+2,8,2,silver],[x,12,10,steel],[x+2,8,2,iron]]);
    r(x+2,-17,8,8,ink);r(x+4,-15,4,4,shadow);r(x+4,-15,4,1,light);
  }
  rows(-35,[[17,54,3,ink],[13,62,3,ink],[9,70,4,ink],[5,79,8,ink]]);
  rows(-32,[[18,52,2,light],[15,57,3,bright],[12,64,3,base],[8,73,4,deep]]);
  r(10,-24,68,2,light);r(8,-22,73,2,shadow);
  r(17,-30,16,5,deep);
  for(let i=0;i<4;i++)r(19+i*3,-30,1,4,ink);
  for(let i=0;i<4;i++){r(35+i*9,-29,8,5,deep);r(35+i*9,-29,8,2,bright)}
  r(72,-26,7,4,ink);r(74,-26,5,3,"#ffed94");
  // Turret, hatch and trim
  r(31,-56,22,8,ink);r(34,-54,17,4,deep);r(34,-54,17,1,white);
  rows(-51,[[27,32,3,ink],[24,38,3,ink],[21,44,13,ink],[25,36,3,ink]]);
  rows(-48,[[28,29,2,white],[25,35,3,light],[24,38,5,bright],[24,38,3,base],[27,32,3,deep]]);
  r(24,-42,6,6,deep);r(26,-43,4,4,base);r(31,-46,4,10,base);
  r(29,-35,26,1,shadow);r(54,-43,6,9,deep);r(55,-46,4,3,white);
  r(40,-44,3,9,white);r(37,-41,9,3,white);
  c.save();c.translate(58,-41);c.rotate(-.14);
  r(0,-6,47,12,ink);r(0,-4,46,8,steel);r(0,-4,46,2,"#cfbada");r(0,2,46,2,iron);
  r(0,-8,12,16,ink);r(2,-6,8,12,base);r(2,-6,8,3,light);r(2,3,8,3,deep);
  r(36,-8,15,16,ink);r(38,-6,10,12,deep);r(38,-6,10,3,light);r(38,-3,10,5,base);
  r(48,-5,2,10,steel);r(38,-6,2,11,bright);
  c.restore();
}
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
function glints(now){
  const c=ctx("sparkles");
  c.clearRect(0,0,skyWidth,skyHeight);
  if(!$("home").hidden){
    for(const {x,y,t} of stars){
      c.globalAlpha=.45+.45*Math.cos(now*.002+t);
      c.fillStyle="#ffefcc";c.fillRect(x-2,y,5,1);c.fillRect(x,y-2,1,5);
    }
    for(let i=0;i<35;i++){
      const x=(i*79+Math.sin(now*.001+i)*4)%skyWidth;
      const y=skyHeight*(.96-((now*.00012+i*.379)%1)*.4);
      c.globalAlpha=.55+.4*Math.sin(i+now*.003);
      c.fillStyle="#ffb257";c.fillRect(Math.floor(x),Math.floor(y),1+i%2,1+i%2);
    }
  }
  if(!still)requestAnimationFrame(glints);
}
landscape();glints(0);
addEventListener("resize",landscape);
