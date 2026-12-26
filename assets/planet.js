const byId=id=>document.getElementById(id);
const picks=[...document.querySelectorAll('.publication-card__layout')].filter(el=>/Self-Evolving Multi|^EmoDistill|^GFC|^ViSA-R2/.test(el.querySelector('strong').textContent));
picks.sort((a,b)=>Number(b.textContent.includes("ICLR 2027"))-Number(a.textContent.includes("ICLR 2027")));
let paper=0;
function selectPaper(step){
  paper=(paper+step+picks.length)%picks.length;
  byId('feature').replaceChildren(picks[paper].cloneNode(true));
}
byId('prev').onclick=()=>selectPaper(-1);
byId('next').onclick=()=>selectPaper(1);
selectPaper(0);
let night=false, updateLighting=()=>{};
byId('theme').onclick=()=>{
  night=!night;
  document.documentElement.classList.toggle('dark',night);
  byId('theme').textContent=night?'☼':'☾';
  byId('theme').setAttribute('aria-label',night?'Switch to day mode':'Switch to night mode');
  updateLighting();
};
function buildWorld(T){
 const canvas=byId('globe'), box=byId('scene'), tags=[...box.querySelectorAll('a')];
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 const scene=new T.Scene(), cam=new T.OrthographicCamera(-4,4,4,-4,.1,50);
 cam.position.set(0,3.7,10);cam.lookAt(0,.38,0);
 const world=new T.Group();scene.add(world);
 const hemi=new T.HemisphereLight(0xfffaff,0xabcaee,1.95);
 const sun=new T.DirectionalLight(0xffebc7,2.25);sun.position.set(-5,8,4);
 scene.add(hemi,sun);
 const PI=Math.PI,R=2.17, cream=0xffdfa7, stone=0xfff3d3, slate=0x28485d,red=0xe46c44, wood=0x864d36;
 const glass=new T.MeshBasicMaterial({color:slate}), cloudMat=new T.MeshLambertMaterial({color:0xffffff,flatShading:true});
 const materials=new Map();
 function mesh(p,g,c,x,y,z){
   if(!materials.has(c)) materials.set(c,c.isMaterial?c:new T.MeshLambertMaterial({color:c,flatShading:true}));
   const m=new T.Mesh(g,materials.get(c));m.position.set(x,y,z);p.add(m);return m;
 }
 const cube=new T.BoxGeometry(), ball=new T.DodecahedronGeometry(1,0);
 function block(p,c,x,y,z,w,h,d){const m=mesh(p,cube,c,x,y,z);m.scale.set(w,h,d);return m}
 function orb(p,c,x,y,z,w,h=w,d=w){const m=mesh(p,ball,c,x,y,z);m.scale.set(w,h,d);return m}
 function cyl(p,c,x,y,z,a,b,h,n=10){return mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z)}
 function ground(lon,lat,h=0){
   const a=new T.Group(),v=new T.Vector3(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat));
   a.position.copy(v).multiplyScalar(R+h);a.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v);world.add(a);return a
 }
 let seed=929;
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 // Triangular terrain with a winding river and a narrow sandy shore.
 const terrain=new T.IcosahedronGeometry(R,23),pos=terrain.attributes.position,colors=[];
 function river(x,y,z){return x+.24*Math.sin(4*y+z*2)-.14}
 for(let i=0;i<pos.count;i+=3){
   const v=new T.Vector3();
   for(let j=i;j<i+3;j++)v.add(new T.Vector3().fromBufferAttribute(pos,j));
   v.normalize();const d=Math.abs(river(v.x,v.y,v.z));
   const water=d<.145||v.y<-.24+.13*Math.sin(v.x*7+v.z);
   const c=new T.Color(water?0x33b6cf:d<.19?0xf8d992:0x80bf63);
   c.offsetHSL(random()*.032,0,random()*.09-.045);
   for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b);
 }
 terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 mesh(world,terrain,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),0,0,0);
 function tree(p,s){
   block(p,wood,0,.13*s,0,.055*s,.33*s,.055*s);
   const col=[0x176c58,0x36894d,0x64a64d,0xf4ad3b,0x257967][Math.floor(random()*5)];
   if(random()<.5){cyl(p,col,0,.27*s,0,0,.16*s,.37*s,7);cyl(p,col,0,.41*s,0,0,.13*s,.32*s,7)}
   else orb(p,col,0,.32*s,0,.16*s,.23*s,.16*s);
 }
 for(let i=0;i<340;i++){
   const lon=random()*6.28,lat=random()*1.38-.1;
   const p=ground(lon,lat),v=p.position.clone().normalize();
   if(Math.abs(river(v.x,v.y,v.z))<.2||v.z>0&&lat>.34&&lon<1.34||v.z>0&&lat>.34&&lon>4.85)continue;
   tree(p,.38+random()*.76);
 }
 function house(p,w,h,roof){
   block(p,cream,0,h/2,0,w,h,.44);
   block(p,stone,0,h,0,w+.04,.05,.49);
   cyl(p,roof,0,h+.115,0,.08,.39,.23,4).rotateY(PI/4).scale.x=w/.49;
   for(let i=-1;i<=1;i++) for(let j=.18;j<h-.04;j+=.21)block(p,glass,i*w*.3,j,.225,.075,.13,.024);
 }
 const college=ground(-.72,1.04,-.055);college.rotation.y+=.12;
 house(college,.58,1.03,slate);
 for(let k of [-1,1]){
   const wing=new T.Group();college.add(wing);wing.position.set(k*.53,-.07,0);house(wing,.48,.5,red);
   for(let j of [-1,1]){
     block(college,stone,k*.27,.57,j*.21,.075,1.2,.075);
     cyl(college,slate,k*.27,1.28,j*.21,0,.072,.27,5);
   }
 }
 cyl(college,slate,0,.82,.249,.16,.16,.03,24).rotation.x=PI/2;
 cyl(college,0xfff4d1,0,.82,.27,.13,.13,.02,24).rotation.x=PI/2;
 block(college,slate,0,.86,.29,.018,.09,.012);
 block(college,slate,.032,.81,.29,.08,.018,.012).rotation.z=-.4;
 const dome=ground(.88,.92,-.06);
 cyl(dome,cream,0,.25,0,.39,.4,.55,16);
 for(let j=0;j<12;j++){
   const t=j*PI/6;block(dome,glass,.395*Math.sin(t),.26,.395*Math.cos(t),.09,.24,.02).rotation.y=t;
 }
 cyl(dome,stone,0,.53,0,.45,.45,.07,20);
 mesh(dome,new T.SphereGeometry(.41,16,8,0,2*PI,0,PI/2),0x248880,0,.56,0);
 const scope=new T.Group();dome.add(scope);scope.position.y=.77;scope.rotation.z=-.99;
 cyl(scope,slate,0,.29,0,.108,.09,.56);cyl(scope,0xffb849,0,.56,0,.135,.135,.1);
 for(let [x,y] of [[-1.26,.58],[-.8,.58],[1.24,.52],[1.63,.99],[-1.87,.8],[2.6,.72],[3.6,.6],[3,.94]])house(ground(x,y,-.04),.42,.36,red);
 for(let x of [-1.6,-1.35,-.61,-.4,.49,.78,1.48,1.8,2.45,-2.15])tree(ground(x,.47),.95);
 const bridge=ground(.116,.38,.03);
 for(let i=-7;i<=7;i++){
   const y=.135-.0028*i*i;
   block(bridge,wood,i*.083,y,0,.081,.046,.36);
   for(let k of [-1,1]){
     if(i%2)block(bridge,wood,i*.083,y+.08,k*.16,.03,.19,.03);
     block(bridge,cream,i*.083,y+.17,k*.16,.09,.027,.03);
   }
 }
 for(let j=0;j<2;j++){
   for(let i=0;i<10;i++){
     const path=ground((j?.41:-.18)+(j?.025:-.03)*i,.38+.041*i);
     orb(path,0xf9d18c,0,0,0,.103,.013,.081);
     if(i===2||i===7){
       block(path,slate,.12,.088,0,.018,.176,.018);
       orb(path,glass,.12,.19,0,.043,.056,.043);
     }
   }
 }
 const boat=ground(.26,.056,.035);block(boat,red,0,0,0,.33,.07,.14);
 block(boat,wood,0,.14,0,.016,.33,.016);cyl(boat,stone,.044,.17,0,0,.105,.23,3);
 const balloon=new T.Group();world.add(balloon);balloon.position.set(.21,2.55,-.42);
 for(let i=0;i<12;i++){
   const g=new T.SphereGeometry(.335,3,12,i*PI/6,PI/6);
   mesh(balloon,g,i%2?0xfff3d3:0xfb6541,0,0,0).scale.y=1.22;
 }
 for(let k of [-1,1])block(balloon,wood,.075*k,-.43,0,.012,.23,.012);
 block(balloon,0xbd7535,0,-.56,0,.16,.12,.16);
 const clouds=[];
 for(let [x,y,z,s] of [[-2.52,1.76,-.8,.72],[2.68,-.1,1,.85],[-2.12,-1.1,1.8,.94],[2.12,2.05,-1.4,.48],[1.33,-1.98,.7,.55]]){
   const p=new T.Group();scene.add(p);p.position.set(x,y,z);clouds.push([p,x]);
   for(let j=-2;j<=2;j++) orb(p,cloudMat,j*.24*s,0,0,.33*s,(.31-.072*Math.abs(j))*s,.25*s);
 }
 const moon=mesh(scene,new T.SphereGeometry(.33,32,20),new T.MeshBasicMaterial({color:0xffe5a2}),-2.17,2.55,-1);
 updateLighting=()=>{
   sun.intensity=night?1.05:2.25;sun.color.set(night?0x9eb6ff:0xffebc7);
   hemi.intensity=night?.83:1.95;hemi.color.set(night?0x8296ee:0xfffaff);
   glass.color.set(night?0xffcd61:slate);moon.material.color.set(night?0xfff5cc:0xffcf56);
   cloudMat.color.set(night?0x909bd1:0xffffff);draw();
 };
 const pins=[[college,1.63],[dome,1.55],[balloon,.62]];
 function draw(){
   renderer.render(scene,cam);
   const used=[];
   pins.forEach(([obj,h],i)=>{
     const v=obj.localToWorld(new T.Vector3(0,h,0));
     const hide=v.z< -1.65;
     v.project(cam);const tag=tags[i];tag.hidden=hide;
     const x=Math.max(14,Math.min(86,(1+v.x)*50))*box.clientWidth/100;
     let y=Math.max(.11,(1-v.y)/2)*box.clientHeight;
     if(!hide){
       for(let step=0;step<3&&used.some(([a,b])=>Math.abs(a-x)<104&&Math.abs(b-y)<38);step++)y+=40;
       used.push([x,y]);
     }
     tag.style.left=x+'px';tag.style.top=y+'px';
   });
 }
 new ResizeObserver(()=>{
   const w=box.clientWidth,h=box.clientHeight;
   const r=3.58*Math.max(1,w/h);cam.left=-r;cam.right=r;cam.top=r*h/w;cam.bottom=-cam.top;
   cam.updateProjectionMatrix();renderer.setSize(w,h,false);draw();
 }).observe(box);
 let start=null;
 canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(start!==null){world.rotation.y+=(e.clientX-start)*5/box.clientWidth;start=e.clientX;draw()}};
 canvas.onlostpointercapture=()=>{start=null};
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){e.preventDefault();world.rotation.y=e.key==='Home'?0:world.rotation.y+(e.key==='ArrowLeft'?-.2:.2);draw()}};
 updateLighting();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   let last=0;
   function frame(t){
     if(t-last>42&&box.getBoundingClientRect().bottom>0){
       last=t;balloon.position.y=2.55+.055*Math.sin(t/1100);
       clouds.forEach(([p,x],i)=>p.position.x=x+.11*Math.sin(i+t/2350));draw();
     }
     requestAnimationFrame(frame);
   }
   requestAnimationFrame(frame);
 }
}
try{buildWorld(window.THREE)}catch(err){
 console.warn(err);byId('scene').hidden=true;document.querySelector('.hint').hidden=true;
 document.querySelector('.intro').style.width='100%';
}
