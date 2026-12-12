"use strict";
// 21 × 13 cells, match state, then packed projectile positions and velocities.
// Each action occupies the low three bits: 0..3 drive, 4..7 turn and fire.
const plannerCode=`
@group(0) @binding(0) var<storage, read> scene: array<f32>;
@group(0) @binding(1) var<storage, read_write> cost: array<u32>;
@group(0) @binding(2) var<storage, read_write> best: atomic<u32>;
const dirs = array<vec2i,4>(vec2i(0,-1),vec2i(1,0),vec2i(0,1),vec2i(-1,0));
fn index(p:vec2i)->u32 {return u32(p.x+p.y*21);}
fn cell(p:vec2i)->u32 {
  if(any(p<vec2i(0))||p.x>=21||p.y>=13){return 3u;}
  return u32(scene[index(p)]);
}
var<workgroup> paths:array<u32,546>;
fn distanceTo(p:vec2i,bank:u32)->u32{
  if(cell(p)>1u){return 255u;}
  return paths[bank+index(p)];
}
// Relax a weighted distance field. Breaking a brick costs extra time.
@compute @workgroup_size(128)
fn distances(@builtin(local_invocation_index) thread:u32){
  let goal=index(vec2i(i32(scene[273]),i32(scene[274])));
  for(var i=thread;i<273u;i+=128u){paths[i]=select(255u,0u,i==goal);}
  workgroupBarrier();
  var bank=0u;
  for(var iteration=0u;iteration<40u;iteration++){
    for(var i=thread;i<273u;i+=128u){
      let p=vec2i(i32(i%21u),i32(i/21u));
      var lowest=255u;
      for(var d=0u;d<4u;d++){lowest=min(lowest,distanceTo(p+dirs[d],bank));}
      paths[273u-bank+i]=min(paths[bank+i],lowest+1u+u32(scene[i])*2u);
    }
    workgroupBarrier();
    bank=273u-bank;
  }
  for(var i=thread;i<273u;i+=128u){cost[i]=paths[i+bank];}
}
fn aim(p:vec2i,q:vec2f)->i32{
  let diff=q-(vec2f(p)+.5);
  if(min(abs(diff.x),abs(diff.y))>.39){return -1;}
  let d=select(select(0,2,diff.y>0),select(3,1,diff.x>0),abs(diff.x)>abs(diff.y));
  let n=dot(vec2i(q)-p,dirs[d]);
  if(n==0){return -1;}
  for(var i=1;i<n;i++){
    let t=cell(p+dirs[d]*i);
    if(t==3u||t==1u){return -1;}
  }
  return d;
}
// Project the player's shots onto the planned segment, including crossing shots.
fn danger(pos:vec2f,delta:vec2f,time:f32,period:f32)->f32{
  var penalty=0.;
  for(var i=0u;i<u32(scene[278]);i++){
    let j=284u+i*4u;
    let velocity=vec2f(scene[j+2],scene[j+3]);
    let rel=vec2f(scene[j],scene[j+1])+time*velocity-pos;
    let rate=velocity*period-delta;
    let at=clamp(-dot(rate,rel)/dot(rate,rate),0.,1.);
    if(all(abs(rel+rate*at)<vec2f(.45))){penalty+=scene[282];}
  }
  return penalty;
}
var<workgroup> winners:array<u32,128>;
@compute @workgroup_size(128)
fn decide(@builtin(global_invocation_id) gid:vec3u,@builtin(local_invocation_index) lane:u32){
  let me=vec2i(i32(scene[275]),i32(scene[276]));
  let enemy=vec2f(scene[273],scene[274]);
  let period=scene[277];
  var action=gid.x&3u;
  var p=me;
  let shot=aim(me,enemy);
  var value=0.;
  var weight=1.;
  var elapsed=0.;
  var bonus=false;
  for(var step=0u;step<u32(scene[283]);step++){
    let d=(gid.x>>(2u*step))&3u;
    let next=p+dirs[d];
    let terrain=cell(next);
    if(terrain>1u||all(next==vec2i(enemy))){
      value-=select(2.,500.,step==0u)*weight;
      break;
    }
    let brick=terrain==1u;
    if(step==0u&&brick){action+=4u;}
    let duration=period*select(1.,3.,brick);
    let risk=danger(vec2f(p)+.5,vec2f(dirs[d]),elapsed,duration);
    let gain=f32(cost[index(p)])-f32(cost[index(next)]);
    value+=weight*(gain-2.*f32(brick)-risk);
    if(!bonus&&all(next==vec2i(i32(scene[279]),i32(scene[280])))){
      bonus=true;value+=weight*2.4;
    }
    if(aim(next,enemy)>=0){value+=weight*3.;break;}
    weight*=.72;
    elapsed+=duration;
    p=next;
  }
  if(action==u32(scene[281])){value+=.2;}
  if(shot>=0){
    let hold=12.-danger(vec2f(me)+.5,vec2f(0.),0.,period);
    if(hold>=value){action=4u+u32(shot);value=hold;}
  }
  // Reduce in shared memory, then select a single action across all groups.
  winners[lane]=(u32(max(0.,value+600.)*4096.)<<3u)|action;
  workgroupBarrier();
  for(var stride=64u;stride>0u;stride>>=1u){
    if(lane<stride){winners[lane]=max(winners[lane],winners[lane+stride]);}
    workgroupBarrier();
  }
  if(lane==0u){atomicMax(&best,winners[0]);}
}`;

let engine;
async function createPlanner(){
  const adapter=await navigator.gpu?.requestAdapter({powerPreference:"high-performance"});
  const info=adapter?.info;
  if(!adapter||adapter.isFallbackAdapter||info?.isFallbackAdapter||
    /swiftshader|llvmpipe|software|warp/i.test([info?.architecture,info?.description,info?.vendor].join(" "))){
    throw Error("未找到可用的 WebGPU 硬件适配器");
  }
  const device=await adapter.requestDevice();
  const label=info?.description||[info?.vendor?.toUpperCase(),info?.architecture].filter(Boolean).join(" ");
  const module=device.createShaderModule({code:plannerCode});
  const layout=device.createBindGroupLayout({entries:[0,1,2].map(binding=>({
    binding,visibility:GPUShaderStage.COMPUTE,buffer:{type:binding?"storage":"read-only-storage"}
  }))});
  const pipelineLayout=device.createPipelineLayout({bindGroupLayouts:[layout]});
  const [distances,decide]=await Promise.all(["distances","decide"].map(entryPoint=>
    device.createComputePipelineAsync({layout:pipelineLayout,compute:{module,entryPoint}})));
  const U=GPUBufferUsage,buffer=(size,usage)=>device.createBuffer({size,usage});
  const data=new Float32Array(412);
  const scene=buffer(data.byteLength,U.STORAGE|U.COPY_DST),cost=buffer(273*4,U.STORAGE);
  const result=buffer(4,U.STORAGE|U.COPY_SRC|U.COPY_DST),read=buffer(4,U.COPY_DST|U.MAP_READ);
  const group=device.createBindGroup({layout,entries:[scene,cost,result].map((buffer,binding)=>({binding,resource:{buffer}}))});
  device.lost.then(()=>{if(engine?.device===device)gpuFailure()});
  const depth=info?.vendor==="nvidia"||info?.vendor==="amd"?8:7;
  const count=4**depth;
  async function plan(){
    const [human,bot]=tanks;
    let n=0;
    for(const row of grid)for(const tile of row)data[n++]=".b~#".indexOf(tile);
    const incoming=shots.filter(s=>!s.id).slice(0,32);
    data.set([human.x,human.y,bot.x,bot.y,1/botSpeed[level],incoming.length,
      buff.wait<=0?buff.x:-1,buff.y,bot.dir,bot.inv||bot.shield?0:[4,12,22][level],depth],273);
    incoming.forEach((s,i)=>data.set([s.x,s.y,s.dx*10.5,s.dy*10.5],284+i*4));
    device.queue.writeBuffer(scene,0,data);
    const encoder=device.createCommandEncoder();
    encoder.clearBuffer(result);
    const pass=encoder.beginComputePass();pass.setBindGroup(0,group);
    pass.setPipeline(distances);pass.dispatchWorkgroups(1);
    pass.setPipeline(decide);pass.dispatchWorkgroups(count/128);
    pass.end();encoder.copyBufferToBuffer(result,0,read,0,4);
    device.queue.submit([encoder.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    const reply=new Uint32Array(read.getMappedRange())[0];
    read.unmap();
    if(!reply)throw Error("GPU 计算未返回有效动作");
    return reply&7;
  }
  return {device,label,count,plan};
}
