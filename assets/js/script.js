const $ = selector => document.querySelector(selector);
const menu = $('#menu'), links = $('#links');
function toggleMenu(open) {
  links.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
  menu.textContent = open ? 'Close' : 'Menu';
}
menu.onclick = () => toggleMenu(!links.classList.contains('open'));
links.onclick = () => toggleMenu(false);
document.addEventListener('keydown', e => {
  if(e.key==='Escape' && links.classList.contains('open')){
    toggleMenu(false);
    menu.focus();
  }
});

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const [prev,pause,next] = document.querySelectorAll('.controls button');
const filmButton = $('.films button'), films = document.querySelectorAll('video');
let playing = !reduced.matches, filmPlay = playing, scene = 0;
let width,height,size,cx,cy,phase=0,px=0,py=0;
function resize(){
  width=canvas.clientWidth;
  height=canvas.clientHeight;
  const ratio=Math.min(devicePixelRatio,2);
  canvas.width=width*ratio;
  canvas.height=height*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const mobile=width<=700;
  size=mobile?width*.72:Math.min(width*.39,height*.64);
  cx=mobile?width/2:width*.755;
  cy=mobile?height-72-width*.37:height*.49;
  draw();
}
const blocks=[];
for(let x=-2;x<=2;x++) for(let y=-2;y<=2;y++) for(let z=-2;z<=2;z++)
  blocks.push([x,y,z]);
function draw(){
  ctx.clearRect(0,0,width,height);
  ctx.save();
  ctx.translate(cx,cy);
  ctx.scale(size,size);
  ctx.lineWidth=.85/size;
  for(let i=-21;i<=21;i++) for(let j=-13;j<=13;j++){
    const alpha=.42-Math.hypot(i,j)*.022;
    if(alpha<=0)continue;
    ctx.fillStyle='rgba(200,255,190,'+alpha+')';
    ctx.fillRect(i*.056,j*.056,1.3/size,1.3/size);
  }
  const a=.72+phase*.14+px, tilt=.46+py+.06*Math.sin(phase*.6);
  const c=Math.cos(a),s=Math.sin(a),t=Math.sin(tilt),u=Math.cos(tilt);
  function project(x,y,z){
    const d=x*s+z*c;
    return [x*c-z*s,y*u+d*t,d*u-y*t];
  }
  const gap=.118+.004*Math.sin(phase*1.6);
  const items=blocks.map(([x,y,z])=>{
    const layer=scene===1?y*.153:y*gap;
    const wave=scene===2?.095*Math.sin(x+z+phase*2):0;
    return {p:project(x*gap,layer+wave,z*gap),hot:scene===0?
      Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<2:scene===1?y===0:
      (x+z+y+6)%4===0};
  }).sort((a,b)=>a.p[2]-b.p[2]);
  const r=scene===2?.039:.052;
  const faces=[];
  for(const [axis,sign] of [[0,Math.sign(s)],[1,-1],[2,Math.sign(c)]]){
    faces.push([[1,1],[1,-1],[-1,-1],[-1,1]].map(([v,w])=>{
      const point=[v*r,w*r];point.splice(axis,0,sign*r);
      return project(...point);
    }));
  }
  for(const {p,hot} of items){
    faces.forEach((face,i)=>{
      ctx.beginPath();
      for(const [x,y] of face)ctx.lineTo(x+p[0],y+p[1]);
      ctx.closePath();
      ctx.fillStyle=hot?['#73cc2b','#c4ff7b','#94f238'][i]:
        ['rgba(19,38,33,.36)','rgba(75,105,86,.31)','rgba(9,24,20,.36)'][i];
      ctx.strokeStyle=hot?'#deffad':'rgba(194,242,201,'+(.48+p[2]*.8)+')';
      ctx.fill();ctx.stroke();
    });
  }
  ctx.restore();
}
function switchScene(step){
  scene=(scene+step+3)%3;
  $('.controls small').textContent='0'+(scene+1)+' / 03';
  draw();
  if(!reduced.matches)canvas.animate([{opacity:.3},{opacity:1}],400);
}
prev.onclick=()=>switchScene(-1);
next.onclick=()=>switchScene(1);
$('#home').onpointermove=e=>{
  if(!playing||e.pointerType!=='mouse')return;
  px=(e.clientX/width-.5)*.45;
  py=(e.clientY/height-.5)*.28;
};
function label(button,on,name){
  button.textContent=on?'Ⅱ':'▶';
  button.setAttribute('aria-label',(on?'Pause ':'Play ')+name);
}
function update(){
  document.body.classList.toggle('paused',!playing);
  label(pause,playing,'animations');
  label(filmButton,filmPlay,'footage');
  for(const film of films){
    if(filmPlay && filmsVisible)film.play().catch(()=>{});
    else film.pause();
  }
}
let filmsVisible=false, visible=true;
pause.onclick=()=>{playing=!playing;filmPlay=playing;update()};
filmButton.onclick=()=>{filmPlay=!filmPlay;update()};
reduced.onchange=()=>{playing=filmPlay=!reduced.matches;update()};
new IntersectionObserver(([entry])=>{
  filmsVisible=entry.isIntersecting;update();
}).observe($('.films'));
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting}).observe(canvas);
const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
    entry.target.classList.add('reveal');reveal.unobserve(entry.target);
  }
});
document.querySelectorAll('article,h2,.grid>div').forEach(el=>reveal.observe(el));
new ResizeObserver(resize).observe(canvas);
update();
let last=0;
function frame(now){
  if(now-last>=32){
    if(playing && visible){phase+=Math.min(now-last,60)/1000;draw()}
    last=now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
