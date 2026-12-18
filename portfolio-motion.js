(() => {
"use strict";
/* A moving family of closed curves swept around a trefoil in 3D.
   Perspective projection uses the same geometry for touch devices and desktop. */
function orbit(canvas) {
  const c=canvas.getContext("2d",{alpha:true});
  const TAU=Math.PI*2, {sin,cos,sqrt,PI}=Math;
  const n=252, S=Float32Array;
  const grid=Array.from({length:n+1},(_,i)=> {
    const t=i/n*TAU;
    const x=sin(t)+2*sin(t*2), y=cos(t)-2*cos(t*2), z=-1.05*sin(t*3);
    const dx=cos(t)+4*cos(2*t),dy=-sin(t)+4*sin(t*2),dz=-3.15*cos(t*3);
    const q=Math.hypot(dx,dy), b=Math.hypot(dx,dy,dz);
    return {t,x,y,z,nx:dy/q,ny:-dx/q,bx:dz*dx/(q*b),by:dz*dy/(q*b),bz:-q/b};
  });
  let size, lastSize, mobile, lines, samples, scatter, sparks;
  const order=Array.from({length:42},(_,i)=>i);
  const pts=grid.map(()=>new S(4));
  let seed=120,mix=0,light=false;
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  const dust=Array.from({length:300},()=>[random(),random(),random(),random()]);
  function resize(force=false){
    const w=canvas.clientWidth;
    if(!w) return;
    size=Math.min(1920,Math.round(w*Math.min(devicePixelRatio||1,w<=520?2.5:2)));
    if(size===lastSize&&!force)return;
    lastSize=size;
    canvas.width=size;canvas.height=size;
    mobile=w<500;
    lines=mobile?62:93;
    samples=Array.from({length:lines+1},(_,i)=>new S((n+1)*3));
    scatter=new S((n+1)*3);
    sparks=new S((n+1)*3);
  }
  function draw(clock,mouseX=0,mouseY=0,push=0,travel=0,mode=0) {
    resize();
    if(!size)return;
    light=!!mode;
    c.setTransform(size/900,0,0,size/900,size/2,size/2);
    c.clearRect(-451,-451,902,902);
    const time=clock;
    const ax=-.37+.20*sin(time*.27)+.48*mouseY+.45*travel;
    const ay=.10+.34*sin(time*.23+.35)+.60*mouseX+travel*.48;
    const az=-.37+.098*time+.09*mouseX+push*.34+travel*.35;
    const u=cos(ax),v=sin(ax),b=cos(ay),d=sin(ay),w=cos(az),j=sin(az);
    const X0=w*b, X1=w*d*v-j*u,X2=w*d*u+j*v;
    const Y0=j*b,Y1=j*d*v+w*u,Y2=j*d*u-w*v;
    const Z0=-d,Z1=b*v,Z2=b*u;
    const scale=99*(1+push*.045);
    const steel=light?"47,70,94":"143,187,224", white=light?"11,33,57":"227,243,255", fire=light?"214,55,17":"255,101,44";
    const glow=c.createRadialGradient(0,0,4,0,0,420);
    glow.addColorStop(0,light?"#6a94b622":"#3277bf25");glow.addColorStop(1,"#4882a000");
    c.fillStyle=glow;c.fillRect(-450,-450,900,900);
    c.lineWidth=.85;
    c.strokeStyle='rgba('+steel+',.26)';
    c.setLineDash([2,7]);c.beginPath();c.arc(0,0,372,0,TAU);c.stroke();c.setLineDash([]);
    c.save(); c.rotate(time*.018);
    c.beginPath();
    for(let i=0;i<120;i++){
      const a=i/120*TAU, r=i%10===0?395:(i%5===0?387:381);
      c.moveTo(cos(a)*375,sin(a)*375);c.lineTo(cos(a)*r,sin(a)*r);
    }
    c.stroke(); c.restore();
    for(const [x,y,z,q] of dust) {
      const px=860*x-430+15*sin(time*.14+q*7),py=y*820-410+15*cos(time*.18+q*7);
      c.fillStyle='rgba('+(q<.16?fire:white)+','+(.09+.45*q)+')';
      c.fillRect(px,py,.55+z*1.6,.55+z*1.6);
    }
    function orbitLine(angle,rx,ry,p,accent) {
      c.save();c.rotate(angle);
      c.strokeStyle='rgba('+steel+',.35)';c.lineWidth=.75;
      c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.stroke();
      c.fillStyle='rgb('+(accent?fire:white)+')';
      c.translate(rx*cos(p),ry*sin(p));c.beginPath();c.arc(0,0,accent?3.7:2.4,0,TAU);c.fill();
      if(accent){c.beginPath();c.arc(0,0,9,0,TAU);c.stroke()}
      c.restore();
    }
    orbitLine(-.63+.09*sin(time*.2)-.08*mouseX,453,200,time*.39-.27,true);
    orbitLine(.69+.08*mouseY,414,270,-time*.22+1,false);
    // Flatten and twist the cross-section, then rotate the entire surface.
    for(let i=0;i<=n;i++) {
      const {x,y,z,t,nx,ny,bx,by,bz}=grid[i], f=i*3;
      const twist=2*t+ .77*sin(3*t-.47*time)+time*.32;
      const a=cos(twist),e=sin(twist);
      const width=(.77+.22*sin(t*3+time*.64)+.09*sin(7*t+time*.4))*(1+.2*push);
      const depth=.43+.11*cos(3*t-time*.61);
      let cx=x+.13*sin(3*t+time*.61),cy=y+.14*sin(2*t-.37*time),cz=z+.22*cos(t*4+time*.4);
      const baseX=X0*cx+X1*cy+X2*cz, baseY=Y0*cx+Y1*cy+Y2*cz,baseZ=Z0*cx+Z1*cy+Z2*cz;
      pts[i][0]=baseX;pts[i][1]=baseY;pts[i][2]=baseZ;
      const qx=X0*nx+X1*ny, qy=Y0*nx+Y1*ny,qz=Z0*nx+Z1*ny;
      const rx=X0*bx+X1*by+X2*bz, ry=Y0*bx+Y1*by+Y2*bz, rz=Z0*bx+Z1*by+Z2*bz;
      const ux=(qx*a+rx*e)*width,uy=(qy*a+ry*e)*width,uz=(qz*a+rz*e)*width;
      const vx=(rx*a-qx*e)*depth,vy=(ry*a-qy*e)*depth,vz=(rz*a-qz*e)*depth;
      const angle=.07*sin(t*3+time*.7)+t*2+time*.3;
      let co=cos(angle),si=sin(angle);
      const sd=sin(TAU/lines),cd=cos(TAU/lines);
      for(let r=0;r<lines;r++){
        const s=samples[r];
        const Z=baseZ+uz*co+vz*si, k=scale*10/(10.8-Z);
        s[f]=k*(baseX+ux*co+vx*si);s[f+1]=k*(baseY+uy*co+vy*si);s[f+2]=Z;
        const t2=co*cd-si*sd;si=si*cd+co*sd;co=t2;
      }
      const theta=t*3+time*.45;
      for(let r=0;r<2;r++) {
        const s=r?scatter:sparks, uc=1.19*cos(theta+r*PI*.54), vc=1.34*sin(theta+r*PI*.54);
        const Z=baseZ+uz*uc+vz*vc,k=scale*10/(10.8-Z);
        s[f]=k*(baseX+ux*uc+vx*vc);s[f+1]=k*(baseY+uy*uc+vy*vc);s[f+2]=Z;
      }
    }
    order.sort((a,b)=>pts[a*6+3][2]-pts[b*6+3][2]);
    c.lineCap="round";
    for(const band of order){
      const offset=band*6, first=offset*3;
      const dist=pts[offset+3][2], front=Math.max(0,Math.min(1,.54+dist*.2));
      const brightness=.82+.17*cos(offset*.062-time*.5);
      const rim=light?(.28+.55*front):(.11+.80*front);
      for(let layer=0;layer<5;layer++){
        c.beginPath();
        let col=layer===1||layer===3?white:steel;
        let opacity=[.52,.68,.40,.77,.31][layer]*rim*brightness;
        const r0=Math.floor(lines*layer/5),r1=Math.floor(lines*(layer+1)/5);
        for(let r=r0;r<r1;r++){
          let s=samples[r];
          c.moveTo(s[first],s[first+1]);
          for(let f=first+3;f<=first+18;f+=3)c.lineTo(s[f],s[f+1]);
        }
        c.strokeStyle='rgba('+col+','+opacity+')';c.lineWidth=.73+front*.37;c.stroke();
      }
      const f=first;
      c.beginPath();
      c.moveTo(sparks[f],sparks[f+1]);
      for(let k=f+3;k<=f+18;k+=3)c.lineTo(sparks[k],sparks[k+1]);
      c.strokeStyle='rgba('+fire+','+(.45+front*.54)+')'; c.lineWidth=1.7+front*.8;c.stroke();
      c.strokeStyle='rgba('+fire+','+(.065+front*.09)+')';c.lineWidth=6;c.stroke();
    }
    function particle(s,index,bright,r){
      const u=(index%n+n)%n,f=3*Math.floor(u),p=u%1;
      const x=s[f]+(s[f+3]-s[f])*p,y=s[f+1]+(s[f+4]-s[f+1])*p;
      c.fillStyle='rgba('+(bright?fire:white)+','+Math.min(1,.7+s[f+2]*.105)+')';
      if(r>2.6){
        const halo=c.createRadialGradient(x,y,0,x,y,23);
        halo.addColorStop(0,'rgba('+fire+',.84)');halo.addColorStop(1,'rgba('+fire+',0)');
        c.fillStyle=halo;c.fillRect(x-23,y-23,46,46);c.fillStyle=light?'#f05518':'#fff7dd';
      }
      c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    }
    for(let i=0;i<lines;i++){
      particle(samples[i],(time*(8+i%6*1.4)+i*31.7),i%8===0,i%9===1?2.1:1.04);
      particle(scatter,-time*13+i*n/lines,false,i%4?1:1.85);
    }
    for(let i=0;i<3;i++)particle(sparks,time*18+i*n/3+33,true,i===0?4.7:3.25);
  }
  return draw;
}

/* The four diagrams are abstract illustrations, separate from the live Kalman simulation. */
function study(canvas) {
  const c=canvas.getContext("2d"), id=Number(canvas.dataset.study||5);
  const {sin,cos,PI}=Math, tau=2*PI;
  const ice='#d9f1ff', metal='#90bad9', hot='#ff723c';
  const rgb=(alpha,col="139,186,222")=>"rgba("+col+","+alpha+")";
  function path(points,color,width=1,fill=''){
    c.beginPath();
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(i)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]);
    }
    if(fill){c.fillStyle=fill;c.fill()}
    if(color){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
  }
  const line=(x,y,X,Y,col,w=1)=>path([[x,y],[X,Y]],col,w);
  const ring=(x,y,r,col,stroke=false)=>{
    c.beginPath();c.arc(x,y,r,0,tau);
    if(stroke){c.lineWidth=1;c.strokeStyle=col;c.stroke()}
    else {c.fillStyle=col;c.fill()}
  };
  function spark(x,y,r=3.5) {
    const halo=c.createRadialGradient(x,y,0,x,y,26);
    halo.addColorStop(0,"#ff6c30cc");halo.addColorStop(1,"#e9471400");
    ring(x,y,26,halo);ring(x,y,r+1.6,hot);ring(x,y,r,ice);
  }
  const focus=(x,y,w,h)=>{
    for(let i of [-1,1]) for(let j of [-1,1]){
      const a=x+i*w,b=y+j*h;
      path([[a-13*i,b],[a,b],[a,b-13*j]],ice,1.3);
    }
  };
  // Optical metrology • parallel contours and a travelling line scan.
  function vision(t){
    c.save();c.rotate(-.255);
    const top=x=>-49+8*sin(x*.023+t*.37)+2*sin(x*.087);
    const bottom=x=>54+7*sin(x*.026+t*.34)-1.4*sin(x*.1);
    const scan=127*sin(t*.71);
    for(let i=0;i<38;i++){
      const y=i/37;
      const pts=[];
      for(let x=-270;x<=270;x+=4)pts.push([x,top(x)*(1-y)+bottom(x)*y]);
      path(pts,i===0||i===37?ice:rgb(.1+.45*Math.pow(cos(y*12),6)),i===0||i===37?2:1.15);
    }
    for(let x=-242;x<250;x+=9){
      line(x,-114,x,-114+(x%45===1?10:4),rgb(.6));
      line(x,116,x,116-(x%45===1?10:4),rgb(.6));
    }
    line(-260,0,260,0,rgb(.35));
    const a=top(scan),b=bottom(scan);
    const grad=c.createLinearGradient(scan-50,0,scan+50,0);
    grad.addColorStop(0,"#ff5d1400");grad.addColorStop(.5,"#ff5d1440");grad.addColorStop(1,"#ff5d1400");
    c.fillStyle=grad;c.fillRect(scan-50,-126,100,252);
    line(scan,-128,scan,128,hot,2);
    for(const y of [a,b]){spark(scan,y);line(scan,y,scan+26,y,hot,1.5)}
    c.setLineDash([5,4]);line(scan+22,a,scan+22,b,ice);c.setLineDash([]);
    for(let f of [-1,1]){
      const y=f>0?a:b;
      path([[scan+17,y+f*10],[scan+22,y],[scan+27,y+f*10]],ice,1.7)
    }
    c.restore();focus(0,0,182,117);
  }
  // Tracking • bearing scale, noisy observations and moving estimate.
  function radar(t) {
    for(let i=1;i<=4;i++)ring(0,0,32*i,rgb(.4),true);
    for(let i=0;i<120;i++){
      const a=i/120*tau,v=cos(a),u=sin(a);
      const n=i%5?139:146;line(134*v,134*u,v*n,u*n,rgb(i%5?.4:.9),1.2);
      if(i%15===0)line(0,0,v*127,u*127,rgb(.36));
    }
    const a=t*.65-.36;
    for(let i=0;i<80;i++){
      const z=a-i*.012;
      line(0,0,128*cos(z),128*sin(z),rgb(.23*(1-i/80),"255,103,50"),1.8);
    }
    line(0,0,136*cos(a),136*sin(a),hot,1.75);
    for(let i=0;i<3;i++){
      const curve=k=>[116*cos(k*.55+2*i+1.2),90*sin(k*.76+1.1*i)];
      const points=Array.from({length:44},(_,j)=>curve(.53*t-j*.027));
      path(points,i?rgb(.54):ice,1.6);
      for(let j=0;j<42;j+=4){
        const [x,y]=points[j];ring(x+6*cos(j),y+5*sin(j),2,rgb(.7));
      }
      const [x,y]=points[0];
      if(!i){focus(x,y,17,17);spark(x,y)}
      else {ring(x,y,4,metal);ring(x,y,10,rgb(.52),true)}
    }
  }
  // Layered time series
  function waves(t){
    const sample=(x,j)=>{
      const u=x*.019+j*.11-t*.31;
      const peak=82*Math.exp(-Math.pow((x-46+48*cos(j*.22+t*.25))/39,2));
      return -50+j*6.4-peak+14*sin(u)+16*sin(u*1.72+j*.11)+3.6*sin(u*7.7+1.1*j);
    };
    for(let j=0;j<31;j++){
      const pts=[];
      for(let x=-199;x<=199;x+=2)pts.push([x+j*2-30,sample(x,j)]);
      const d=j===15;
      const gradient=c.createLinearGradient(0,-110,0,145);
      gradient.addColorStop(0,d?'#f46531':'#517593');gradient.addColorStop(.6,d?'#782e15':'#162c40');gradient.addColorStop(1,'#0a1119');
      path([...pts,[pts[pts.length-1][0],172],[pts[0][0],172]],null,0,gradient);
      path(pts,d?hot:rgb(.46+.45*Math.pow(sin(.2*j),4),"173,214,244"),d?3:1.5);
      if(d){const x=120*sin(t*.42);line(x,-145,x,sample(x,j),hot);spark(x,sample(x,j))}
    }
  }
  // Equestrian retrieval • wireframe horse and connections between nodes.
  const horse=[[-144,135],[-147,75],[-137,3],[-110,-66],[-64,-104],[-13,-119],[20,-147],[22,-112],[65,-136],[57,-91],[81,-70],[100,-28],[149,28],[145,53],[126,70],[95,65],[43,31],[15,26],[4,64],[11,103],[27,140],[-53,141],[-101,140],[-101,67],[-75,0],[-55,-57],[-7,-87],[39,-70],[65,-42],[57,-10],[24,-38],[-9,-5],[-31,48],[-35,97],[-104,-32],[-64,100],[-47,-19],[96,25],[114,47],[93,9],[-106,20],[1,-56]];
  const edges=[[0,23,1,40,2,34,3,25,4,26,5,7,9,27,26,7],[9,28,10,29,11,39,12,38,13],[14,38,15,37,39,29,37,16,29,30,27,28,29,17,30,28],[30,41,27],[26,41,25,26],[34,25,36,41,31,30],[31,17,32,18,33,19,21,33,20,19],[2,24,34,40,24,25],[22,23,35,33,32,35,21,22,35],[0,35,24,23,40],[24,32,31,36,24],[36,32],[17,18]];
  function network(t){
    c.save();c.scale(.98,.98);
    const pos=horse.map(([x,y],i)=>[x+2*sin(.48*t+.47*i),y+3*cos(.65*t+i*.4)]);
    const outline=pos.slice(0,23);
    path([...outline,outline[0]],'#aaceea',1.8,'#3156804a');
    for(let k=0;k<edges.length;k++){
      const ids=edges[k];
      path(ids.map(i=>pos[i]),rgb(.45+.28*sin(k*.92+t*.53)),1.4);
      if(k%3===0){
        const h=((t*.49+k*.37)%(ids.length-1)),u=h%1;
        const A=pos[ids[Math.floor(h)]],B=pos[ids[Math.floor(h)+1]];
        const x=A[0]*(1-u)+B[0]*u,y=A[1]*(1-u)+B[1]*u;
        ring(x,y,2.4,hot);
      }
    }
    for(let i=0;i<pos.length;i++){
      const [x,y]=pos[i];
      if(i===28||i===32||i===25)spark(x,y);
      else ring(x,y,2.5+.7*sin(i+t),i%3?ice:hot);
    }
    c.restore();
  }
  function signal(t,w,h) {
    const sy=Math.min(1,h/355),scale=w/720;
    for(let j=0;j<63;j++){
      const pts=[];
      const sweep=(j/62-.5);
      for(let i=0;i<=200;i++){
        const x=i/200,k=x*7.7-.41*t;
        const y=sy*(122*sin(k+sweep*2.7)*sin(2.92*x)+38*sin(k*2-.5+sweep*6)+sweep*104*cos(x*8+t*.41));
        pts.push([x*w,y+h/2]);
      }
      path(pts,j===26?'#ff733a':rgb(.17+.52*Math.pow(cos(j*.084),6)),j===26?1.9:.8);
      if(j===26)spark(...pts[Math.floor(200*((t*.078+.5)%1))],2.7);
    }
  }
  const paint=[null,vision,radar,waves,network][id];
  return t=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const px=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(px*w)||canvas.height!==Math.round(px*h)){
      canvas.width=Math.round(px*w);canvas.height=Math.round(px*h);
    }
    c.setTransform(px,0,0,px,0,0);c.clearRect(0,0,w,h);
    if(!paint){signal(t,w,h);return}
    const s=Math.min(w/453,h/356);
    c.setTransform(px*s,0,0,px*s,w*px/2,h*px/2);
    for(let j=-10;j<=10;j++){
      line(j*36,-250,j*36,250,rgb(.09));
      line(-360,j*36,360,j*36,rgb(.09));
    }
    c.lineJoin="round";c.lineCap="round";
    paint(t);
  };
}


const select=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
const still=select('#still'), theme=select('#theme'), hero=select('.hero'), weave=select('#weave');
const media=window.matchMedia('(prefers-reduced-motion: reduce)');
let paused=media.matches, light=false;
const progress=select('.progress');
const sections=all('.top nav a[href^="#"]').map(a=>[a,select(a.hash)]);
let travel=0, targetX=0,targetY=0,mx=0,my=0, impulse=0;
let working=false;
function scroll(){
  working=false;
  const scrollable=Math.max(1,root.scrollHeight-innerHeight);
  const fraction=Math.min(1,Math.max(0,scrollY/scrollable));
  progress.style.transform='scaleX('+fraction+')';
  let section=null;
  for(const [a,el] of sections)if(el.getBoundingClientRect().top<=innerHeight*.32||fraction>.998)section=a;
  for(const [a] of sections) {
    if(section===a) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
  travel=Math.min(1,Math.max(0,scrollY/hero.offsetHeight));
}
function queueScroll(){if(!working){working=true;requestAnimationFrame(scroll)}}
window.addEventListener("scroll",queueScroll,{passive:true});
scroll();
const art=orbit(weave);
const panels=new Map([[weave,{paint:t=>art(t,mx,my,impulse,paused?0:travel,light),visible:true}]]);
for(const el of all('[data-study], .signal'))panels.set(el,{paint:study(el),visible:false});
let animation=0, time=0, previous=0;
function render(){
  for(const item of panels.values())if(item.visible)item.paint(time);
}
function tick(now) {
  animation=0;
  if(document.hidden||paused)return;
  if(!previous||now-previous>=1000/34){
    const dt=previous?Math.min(.08,(now-previous)*.001):0;
    previous=now;
    time+=dt;
    const k=1-Math.exp(-4.3*dt);
    impulse*=Math.exp(-3.2*dt);
    mx+=(targetX-mx)*k;my+=(targetY-my)*k;
    render();
  }
  run();
}
function run(){
  if(!animation&&!paused&&!document.hidden&&[...panels.values()].some(p=>p.visible))animation=requestAnimationFrame(tick);
}
function refresh(){
  if(animation)cancelAnimationFrame(animation);
  animation=previous=0;
  scroll();render();run();
}
function move(e){
  if(paused)return;
  const r=weave.getBoundingClientRect(),drag=e.buttons||e.pointerType!=="mouse";
  const x=(e.clientX-r.left)/r.width*2-1;
  const y=(e.clientY-r.top)/r.height*2-1;
  const clamp=v=>Math.min(1,Math.max(-1,v));
  targetX=clamp(x)*(drag?1.38:.58);targetY=clamp(y)*(drag?1.33:.65);
}
hero.addEventListener('pointermove',move,{passive:true});
weave.addEventListener('pointerdown',e=>{
  if(paused)return;
  impulse=.86;move(e);
  if(e.pointerType==='mouse')weave.setPointerCapture(e.pointerId);
},{passive:true});
for(const evt of ['pointerleave','pointerup','pointercancel'])hero.addEventListener(evt,()=>{targetX=targetY=0});
function setPause(value,initial=false){
  paused=value;
  root.classList.toggle('still',paused);
  still.setAttribute('aria-pressed',String(paused));
  const it=root.lang==='it';
  still.title=paused?(it?'Avvia animazioni':'Play animations'):(it?'Pausa animazioni':'Pause animations');
  if(!initial)document.dispatchEvent(new CustomEvent("visual-pause",{detail:paused}));
  if(paused)impulse=0;
  refresh();
}
function applyTheme(){
  root.classList.toggle('bright',light);
  theme.setAttribute('aria-pressed',String(light));
  const it=root.lang==='it';
  theme.title=light?(it?'Tema scuro':'Dark theme'):(it?'Tema chiaro':'Light theme');
  select('meta[name=theme-color]').content=light?'#f4f6f6':'#090e14';
  render();
}
still.addEventListener('click',()=>setPause(!paused));
theme.addEventListener('click',()=>{light=!light;applyTheme()});
if(media.addEventListener)media.addEventListener('change',e=>setPause(e.matches));
select('.tools').hidden=false;
document.addEventListener('visibilitychange',refresh);
window.addEventListener('resize',refresh,{passive:true});
if(window.IntersectionObserver) {
  const view=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const o=panels.get(entry.target);o.visible=entry.isIntersecting;
      if(o.visible)o.paint(time);
    }
    run();
  });
  for(const el of panels.keys())view.observe(el);
  const reveal=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      if(!paused&&e.target.getBoundingClientRect().top>innerHeight*.45)e.target.classList.add('seen');
      reveal.unobserve(e.target);
    }
  },{rootMargin:'0px 0px -3% 0px'});
  for(const el of all('.work,.s-head,.more li,.rows li,.skills,#contatti .wrap,.scope'))reveal.observe(el);
}else for(const o of panels.values())o.visible=true;
setPause(paused,true);
applyTheme();
setTimeout(()=>root.classList.add('arrived'),1300);
document.addEventListener('animationend',e=>{
  if(e.target.classList.contains('seen'))e.target.classList.add('settled');
});

})();
