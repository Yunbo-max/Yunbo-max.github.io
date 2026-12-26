const byId=id=>document.getElementById(id);
const clockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
function stamp(){byId('clock').textContent='Cambridge · '+clockFormat.format(new Date())}
stamp();setInterval(stamp,15000);
function buildWorld(T){
 const canvas=byId('globe'), box=byId('scene'), tags=[...box.querySelectorAll(':scope > a')];
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 const scene=new T.Scene(), overview=new T.OrthographicCamera(-4,4,4,-4,.1,50);
 const chase=new T.PerspectiveCamera(42,1,.045,60);
 let cam=overview,approach=0,pullback=0,turn=0;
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
 const woods=[];function tree(p,s){p.userData.tree=true;woods.push(p);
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
 const sails=[];
 function landmark(hut,i){
   if(i===1||i===5){
     // Tapered mill with a rotating four-sail hub.
     cyl(hut,stone,0,.27,0,.14,.226,.55,12);
     cyl(hut,red,0,.64,0,0,.21,.22,12);
     block(hut,wood,0,.135,.2,.1,.21,.025);
     const rotor=new T.Group();hut.add(rotor);rotor.position.set(0,.475,.214);sails.push(rotor);
     for(let n=0;n<4;n++){
       const blade=new T.Group();rotor.add(blade);blade.rotation.z=n*PI/2;
       block(blade,wood,0,.19,0,.017,.39,.018);
       block(blade,0xffebb3,.045,.246,0,.075,.256,.015);
     }
     orb(rotor,red,0,0,.025,.05);
   }else if(i===2||i===7){
     for(let j=0;j<4;j++)cyl(hut,j%2?stone:0xc3432f,0,.08+.143*j,0,.181-.017*j,.198-.017*j,.144,14);
     cyl(hut,slate,0,.61,0,.2,.2,.04,14);
     cyl(hut,glass,0,.708,0,.114,.114,.16,10);
     cyl(hut,red,0,.86,0,0,.18,.15,12);
     for(let k=0;k<6;k++)block(hut,slate,.114*Math.cos(k*PI/3),.712,.114*Math.sin(k*PI/3),.015,.17,.015);
   }else if(i===0||i===6){
     block(hut,0xb26044,0,.222,0,.47,.45,.365);
     block(hut,stone,0,.443,0,.525,.053,.44);
     for(let k=-2;k<=2;k++){
       block(hut,cream,k*.1,.242,.21,.034,.38,.045);
       if(k<2)block(hut,glass,k*.1+.05,.237,.187,.062,.26,.01);
     }
     cyl(hut,slate,0,.53,0,.16,.35,.14,4).rotation.y=PI/4;
     block(hut,stone,.151,.596,-.08,.065,.19,.084);
   }else{
     house(hut,.39,.39,i===3?0x37776d:slate);
     block(hut,red,-.126,.55,-.067,.069,.25,.072);
     for(let sign of [-1,1])block(hut,wood,.166*sign,.184,.229,.018,.372,.021);
   }
 }
 const houses=[];
 for(const [x,y] of [[-1.26,.58],[-.8,.58],[1.24,.52],[1.63,.99],[-1.87,.8],[2.6,.72],[3.6,.6],[3,.94]]){
   const hut=ground(x,y,-.04);landmark(hut,houses.length);houses.push(hut);
 }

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
 // Greenwich is the clock tower meridian. UTC sets the physical hour angle.
 // Daylight saving affects only the civil clock, never the position of the Sun.
 const london=clockFormat;
 const solar={value:new T.Vector3()},greenwich=-.72;
 let lastTime=-1,subsolar=0,declination=0,offset=0,spin=0;
 function ephemeris(now){
   if(Math.floor(now/1000)===lastTime)return;
   lastTime=Math.floor(now/1000);
   const date=new Date(now),year=date.getUTCFullYear(),hour=(now%86400000)/3600000;
   const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
   const g=2*PI*((now-Date.UTC(year,0,1))/86400000-.5)/days;
   const correction=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
   declination=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
   subsolar=greenwich+PI*(12-hour-correction/60)/12;
   const label='Cambridge · '+london.format(date);
   if(byId('clock').textContent!==label)byId('clock').textContent=label;
 }
 // Walking uses exactly the surface normal that drives the terrain shader.
 // The distant view uses the hemisphere facing the camera instead.
 const facing=new T.Vector3(0,0,1).applyQuaternion(cam.quaternion);
 const localNormal=new T.Vector3(),tint=new T.Color(),ivory=new T.Color(0xfffaf4),blue=new T.Color(0x7b8db8);
 const blend=(a,b,k)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')+')';
 function atmosphere(){
   const dot=solar.value.dot(active?localNormal.copy(posNow).applyQuaternion(world.quaternion):facing);
   const day=T.MathUtils.smoothstep(dot,-.17,.22);
   const dusk=1-T.MathUtils.smoothstep(Math.abs(dot),.01,.37);
   const tone=(a,b,c)=>blend(a.map((v,i)=>v+(b[i]-v)*day),c,dusk);
   const sky=planet.style;
   sky.setProperty('--zenith',tone([12,20,49],[113,190,230],[111,86,119]));
   sky.setProperty('--horizon',tone([41,58,105],[255,247,218],[255,173,113]));
   sky.setProperty('--stars',String(1-day));
   sky.setProperty('--glow',(50+solar.value.x*41)+'%');
   cloudMat.color.copy(tint.copy(blue).lerp(ivory,day));
 }
 function lightWorld(){
   ephemeris(Date.now());
   if(!active)world.rotation.set(0,offset-PI/2-subsolar,0);
   solar.value.copy(point(subsolar,declination)).applyQuaternion(world.quaternion);
   sun.position.copy(solar.value).multiplyScalar(8);atmosphere();
 }
 // Shade the hemisphere per fragment, including opposite windows on one building.
 function installTerminator(){
   hemi.intensity=1.85;sun.intensity=1.7;
   const done=new Set();
   world.traverse(obj=>{
     const mat=obj.material;
     if(!mat||done.has(mat)||obj===gem||mat.transparent)return;
     done.add(mat);
     const windowPane=mat===glass;
     mat.customProgramCacheKey=()=>windowPane?'pane':'earth';
     mat.onBeforeCompile=shader=>{
       shader.uniforms.sunward=solar;
       shader.vertexShader='varying vec3 planetPosition;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nplanetPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
       shader.fragmentShader='varying vec3 planetPosition; uniform vec3 sunward;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
         float cosine=dot(normalize(planetPosition),sunward);
         float day=smoothstep(-.12,.12,cosine);
         ${windowPane?'outgoingLight=mix(vec3(1.,.52,.12),outgoingLight,day);':
         'outgoingLight*=mix(vec3(.094,.14,.32),vec3(1.04,.98,.91),day);outgoingLight+=vec3(.087,.018,.006)*(1.-smoothstep(0.,.14,abs(cosine)));'}
         #include <opaque_fragment>`);
     };
   });
   walker.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.onBeforeCompile=()=>{};o.material.customProgramCacheKey=()=>'walker'}});
 }
 // Use unit vectors for routes, so crossing the map seam or poles is continuous.
 const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),right=new V(1,0,0);
 function point(lon,lat){return new V(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat))}
 const walker=new T.Group(),body=new T.Group(),figure=new T.Group();
 walker.scale.setScalar(1.18);world.add(walker);walker.add(figure);figure.add(body);
 const legs=[],arms=[];
 const coat=0xff5323,boot=0x1b2946,skin=0xffbc83;
 function joint(x,y){const o=new T.Group();body.add(o);o.position.set(x,y,0);return o}
 for(const side of [-1,1]){
   const leg=joint(.048*side,.162);legs.push(leg);
   block(leg,slate,0,-.07,0,.069,.133,.074);
   block(leg,boot,0,-.138,.014,.079,.05,.115);
   const arm=joint(.108*side,.275);arms.push(arm);
   cyl(arm,coat,0,-.055,0,.042,.037,.12);
   orb(arm,skin,0,-.126,0,.04);
   orb(body,boot,side*.049,.417,.114,.013,.021,.011);
 }
 cyl(body,coat,0,.22,0,.092,.108,.157);
 block(body,0x194d62,0,.23,-.102,.15,.17,.077);
 block(body,0x63d2bb,0,.255,-.145,.13,.04,.015);
 cyl(body,0xffcc45,0,.313,0,.112,.116,.053);
 orb(body,skin,0,.424,0,.137,.142,.128);
 orb(body,0x322534,0,.46,-.035,.15,.14,.121);
 cyl(body,coat,0,.524,0,.111,.154,.085);
 cyl(body,0xf14325,0,.49,.04,.155,.155,.024);
 orb(body,0xffcf54,0,.59,0,.048);
 const shadow=orb(walker,new T.MeshBasicMaterial({color:0x10243c,transparent:true,opacity:.24}),0,.004,0,.156,.009,.115);
 const raft=new T.Group();walker.add(raft);
 block(raft,wood,0,0,0,.31,.054,.51);
 const oars=[];
 for(const side of [-1,1]){
   block(raft,cream,.15*side,.035,0,.026,.056,.52);
   const oar=new T.Group();raft.add(oar);oars.push(oar);
   block(oar,wood,.245*side,0,0,.36,.019,.019);
   block(oar,cream,.405*side,0,0,.12,.024,.062);
 }
 const obstacles=[college,dome,...houses].map((obj,i)=>({v:obj.position.clone().normalize(),r:i===0?.315:i===1?.222:.152}));
 const free=v=>obstacles.every(o=>v.distanceToSquared(o.v)>o.r*o.r);
 // A small geodesic navigation graph keeps automatic journeys clear of buildings.
 const graph=[];
 for(let i=0;i<1150;i++){
   const v=point(i*2.39996323,Math.asin((i+.5)/575-1));
   if(free(v))graph.push({v,edges:[]});
 }
 for(let i=0;i<graph.length;i++){
   const a=graph[i];
   for(let j=0;j<i;j++){
     const b=graph[j];if(a.v.distanceToSquared(b.v)<.034&&free(a.v.clone().add(b.v).normalize())){a.edges.push(b);b.edges.push(a)}
   }
 }
 const trail=Array.from({length:32},()=>orb(world,new T.MeshBasicMaterial({color:0xffeb93}),0,0,0,.032));
 const posNow=point(-.285,.735);
 function nearest(v){return graph.reduce((a,b)=>a.v.distanceToSquared(v)<b.v.distanceToSquared(v)?a:b)}
 function route(dest){
   const origin=nearest(posNow),finish=nearest(dest);
   const prev=new Map([[origin,null]]),queue=[origin];
   for(const a of queue){
     if(a===finish)break;
     for(const b of a.edges)if(!prev.has(b)){prev.set(b,a);queue.push(b)}
   }
   const list=[];
   for(let n=finish;n&&n!==origin;n=prev.get(n))list.unshift(n.v);
   if(free(dest))list.push(dest);
   return list.length?list:[finish.v];
 }
 const planet=byId('planet'),reader=byId('reader'),menu=byId('destinations'),openButton=byId('enterPlace');
 const places=[
   [college,1.63,'About','#about',-.72,.655],
   [dome,1.55,'Publications','#publications',.88,.61],
   [balloon,.62,'News','#news',.08,1.27],
   [houses[0],.78,'Contact','#about',-1.26,.35],
   [houses[2],.78,'CV','/files/Yunbo_Long_CV27.pdf',1.24,.35],
   [houses[3],.84,'Blog','/blog/',1.63,.76],
   [houses[4],.78,'Experience','#experience',-1.87,.55],
   [houses[5],.78,'Awards','#awards',2.6,.48],
   [houses[6],.78,'Service','#service',3.6,.36],

 ].map(([obj,height,name,url,x,y],i)=>{
   const tag=tags[i]||document.createElement('a');
   tag.textContent=name;tag.href=url;box.append(tag);
   const item={obj,height,name,url,tag,stop:point(x,y)};
   obj.userData.place=item;
   const button=document.createElement('button');button.textContent=name;button.onclick=()=>go(item);menu.append(button);
   tag.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();go(item)}};
   return item;
 });
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const keys=new Set(),anchor=up;
 let cameraSpeed=0;
 let dirty=true,active=false,ride=false,trainAngle=0,journey=[],goal=null,near=null,drag=null,pace=0;
 const train=new T.Group();world.add(train);
 const track=mesh(world,new T.TorusGeometry(R*Math.cos(.43),.019,6,112),slate,0,-R*Math.sin(.43),0);track.rotation.x=PI/2;
 const cars=[];
 for(let i=0;i<4;i++){
   const car=new T.Group();train.add(car);cars.push(car);
   block(car,i?0x008f87:red,0,.105,0,.314,.153,.158);
   block(car,cream,0,.195,0,.33,.041,.17);
   for(const x of [-.095,0,.095])for(const z of [-.081,.081])block(car,glass,x,.132,z,.061,.068,.01);
   if(!i)cyl(car,slate,.1,.26,0,.044,.03,.12);
 }
 function rail(){
   cars.forEach((car,i)=>{
     const a=trainAngle-i*.182;
     car.position.copy(point(a,-.43)).multiplyScalar(R+.025);
     car.rotation.set(.43,a,0,'YXZ');
   });
 }
 const gem=ground(-2.55,.23);mesh(gem,new T.OctahedronGeometry(.125),new T.MeshBasicMaterial({color:0xffc14e}),0,.13,0);
 const bottle=ground(-.87,-.24,.055),fox=ground(1.82,.37,.02);
 bottle.rotation.z+=.48;
 cyl(bottle,0x26d5b7,0,.075,0,.061,.061,.17);cyl(bottle,cream,0,.18,0,.027,.029,.062);block(bottle,stone,0,.08,.059,.068,.08,.01);
 orb(fox,red,0,.095,0,.095,.107,.15);orb(fox,red,0,.19,.096,.123,.10,.105);
 for(const i of [-1,1]){cyl(fox,red,i*.068,.273,.08,0,.05,.124,4);orb(fox,slate,i*.05,.21,.184,.015)}
 orb(fox,cream,0,.168,.175,.073,.05,.062);orb(fox,slate,0,.18,.237,.017);
 const tail=orb(fox,red,.08,.11,-.123,.07,.15,.07);tail.rotation.z=-.48;
 // One flock glides above the colleges, another follows the lake's shoreline.
 const wildlife=[];
 for(let i=0;i<10;i++){
   const flying=i<5;
   const root=new T.Group(),bird=new T.Group();root.add(bird);world.add(root);
   const wings=[],phase=Math.random()*2*PI;
   const white=0xfff8eb;
   orb(bird,white,0,0,0,.067,.064,.126);
   orb(bird,!flying&&i%2?0x18634f:white,0,flying?.024:.082,.09,.057);
   block(bird,0xff9a28,0,flying?.012:.074,.153,.054,.025,.074);
   for(const side of [-1,1]){
     orb(bird,slate,side*.045,flying?.038:.098,.114,.012);
     const wing=new T.Group();bird.add(wing);wings.push(wing);
     if(flying){
       orb(wing,white,side*.116,0,-.018,.145,.027,.066);
       orb(wing,slate,side*.252,0,-.061,.079,.016,.04);
     }else orb(wing,0xbc926c,side*.055,0,-.025,.026,.043,.083);
   }
   const bearing=i*2*PI/5+(Math.random()-.5)*.33;
   const speed=flying?.125+Math.random()*.035:.048+Math.random()*.026;
   wildlife.push(t=>{
     const lon=bearing+t*speed+.052*Math.sin(.9*t+phase);
     const lat=flying?.55+.19*Math.sin(.41*t+phase):-.727+.052*Math.sin(.7*t+phase);
     root.position.copy(point(lon,lat)).multiplyScalar(flying?3.14+.12*Math.sin(t+phase):R+.037+.009*Math.sin(3*t+phase));
     root.rotation.set(-lat,lon,0,'YXZ');
     bird.rotation.y=PI/2-.28*Math.cos(.7*t+phase);
     bird.rotation.x=.06*Math.sin(3*t+phase);
     if(flying)wings.forEach((w,k)=>w.rotation.z=(k?1:-1)*(.18+.56*Math.sin(6*t+phase)*(.62+.38*Math.cos(t+phase))));
   });
 }
 function animateVillage(t){
   wildlife.forEach(update=>update(t));
   sails.forEach((m,i)=>m.rotation.z=t*(.45+i*.12)+.2);
   tail.rotation.z=-.48+.24*Math.sin(t*3.2);
 }
 animateVillage(0);
 let rideArc=0,velocityX=0,velocityY=0,footOrigin=null,farSide=false,circuit=false,oracleIndex=0;
 const discovery=byId('discovery');
 function discover(msg,again=false){
   discovery.hidden=false;byId('message').innerHTML=msg;byId('again').hidden=!again;
 }
 function oracle(){
   const thoughts=['What would your agent forget if you cleared its memory?','If you gave the model one more reasoning step, what would change?','Can two agents agree and still both be wrong?','Which part of the result survives a change of seed?'];
   discover(thoughts[oracleIndex++%thoughts.length],true);
 }
 byId('dismiss').onclick=()=>{discovery.hidden=true;canvas.focus()};
 byId('again').onclick=oracle;
 function findSecret(obj){
   const secret=obj===gem?oracle:obj===fox?()=>discover('You found the Cambridge fox. It knows the shortest route through the colleges.'):()=>discover('A message from the Cam. <a href="mailto:yl892@cam.ac.uk">Write back to Yunbo ↗</a>');
   go({name:obj===gem?'the amber stone':obj===fox?'the fox':'the drifting bottle',stop:obj.position.clone().normalize(),secret});
 }
 function homeView(){
   showMenu(false);
   const toward=anchor;turn=0;figure.rotation.y=PI;
   world.quaternion.setFromUnitVectors(posNow,toward);
   dirty=true;canvas.focus({preventScroll:true});
 }
 byId('resetView').onclick=homeView;
 function status(s){if(byId('progress').textContent!==s)byId('progress').textContent=s}
 function showMenu(on){menu.hidden=!on;byId('places').setAttribute('aria-expanded',String(on))}
 function start(){
   if(active)return;
   // Spawn on the visible face if the home path has rotated behind the globe.
   if(posNow.clone().applyQuaternion(world.quaternion).z<.24){
     posNow.copy(nearest(point(0,.6).applyQuaternion(world.quaternion.clone().invert())).v);
   }
   approach=reduced?1:0;pullback=cameraSpeed=turn=0;
   figure.rotation.y=PI;
   dirty=true;active=true;planet.classList.add('walking');document.body.style.overflow='hidden';
   byId('walkbar').hidden=byId('walkfoot').hidden=false;
   spin=0;footOrigin=posNow.clone();farSide=false;canvas.focus({preventScroll:true});resize();
 }
 function stopRide(){dirty=true;ride=false;byId('ride').textContent='Ride train'}
 function cancel(){discovery.hidden=true;velocityX=velocityY=0;dirty=true;dx=dy=0;journey=[];goal=null;stopRide();showMenu(false);status('')}
 function leave(){
   if(reader.open)closePage();
   cancel();keys.clear();active=false;dirty=true;drag=null;
   byId('walkbar').hidden=byId('walkfoot').hidden=true;
   planet.classList.remove('walking');document.body.style.overflow='';
   offset=spin=0;world.quaternion.identity();posNow.copy(point(-.285,.735));figure.rotation.y=0;approach=turn=0;step(0);
   resize();window.scrollTo({top:0,behavior:'instant'});
 }
 function go(item){
   start();cancel();keys.clear();canvas.focus({preventScroll:true});
   goal=item;journey=route(item.stop);status('Walking to '+item.name+'…');openButton.hidden=true;
 }
 byId('explore').onclick=e=>{e.preventDefault();start()};
 byId('leave').onclick=leave;
 byId('places').onclick=()=>showMenu(menu.hidden);
 byId('ride').onclick=()=>{
   if(ride){stopRide();status('');return}
   cancel();keys.clear();rideArc=0;ride=true;trainAngle=Math.atan2(posNow.x,posNow.z);
   byId('ride').textContent='Hop off';status('Cambridge orbital railway');canvas.focus();
 };
 // Move the real section into the reader and restore it on close. Filters keep their state.
 let slot=null;
 const sky=byId('sky');
 function constellation(){
   const papers=[...document.querySelectorAll('#publications .publication-card')];
   const coords=papers.map((p,i)=>[20+i*560/Math.max(1,papers.length-1),70+Math.sin(i*4.4)*40]);
   sky.innerHTML='<svg viewBox="0 0 600 140" aria-label="Publication constellation"><polyline fill="none" stroke="#78afc6" points="'+coords.join(' ')+'"/>'+coords.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="6" tabindex="0" role="button"/>').join('')+'</svg><button></button>';
   const stars=[...sky.querySelectorAll('circle')],label=sky.querySelector('button');
   function highlight(i){
     stars.forEach((star,j)=>star.classList.toggle('hot',i===j));
     label.textContent=papers[i].querySelector('strong').textContent+' ↓';
     label.onclick=()=>{showPublications('all');papers[i].scrollIntoView({block:'center'})};
   }
   stars.forEach((star,i)=>{
     star.setAttribute('aria-label',papers[i].querySelector('strong').textContent);
     star.onfocus=star.onmouseenter=papers[i].onmouseenter=()=>highlight(i);
     star.onclick=()=>{highlight(i);label.click()};
     star.onkeydown=e=>{if(e.key==='Enter')star.onclick()};
   });highlight(0);
 }
 function read(place){
   if(!place)return;discovery.hidden=true;
   if(!place.url.startsWith('#')){location.assign(place.url);return}
   keys.clear();showMenu(false);
   const section=document.querySelector(place.url);slot=document.createComment('section');section.before(slot);
   byId('article').append(section);sky.hidden=place.url!=='#publications';if(!sky.hidden)constellation();
   byId('fullPage').href=place.url;reader.showModal();reader.scrollTop=0;
   if(place.name==='Contact')section.querySelector('.links a').focus();
 }
 function closePage(){
   if(!slot)return;
   slot.replaceWith(byId('article').firstElementChild);slot=null;reader.close();canvas.focus({preventScroll:true});
 }
 byId('closeReader').onclick=closePage;byId('fullPage').onclick=leave;
 reader.oncancel=e=>{e.preventDefault();closePage()};
 reader.onclick=e=>{if(e.target===reader){const r=reader.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePage()}};
 openButton.onclick=()=>read(near);
 const ray=new T.Raycaster(),sphere=new T.Sphere(new V(),R);
 function pick(e){
   if(ride){stopRide();status('');return}
   const r=canvas.getBoundingClientRect();
   ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-2*(e.clientY-r.top)/r.height),cam);
   const hit=ray.intersectObject(world,true).find(({object})=>{
     for(let o=object;o;o=o.parent)if(!o.visible||o===walker)return false;
     return true;
   });
   for(let obj=hit?.object;obj;obj=obj.parent){
     if(obj.userData.place)return go(obj.userData.place);
     if(obj===train)return byId('ride').click();
     if(obj===gem||obj===bottle||obj===fox)return findSecret(obj)
   }
   const dest=ray.ray.intersectSphere(sphere,new V());
   if(!dest)return;
   start();cancel();journey=route(dest.normalize().applyQuaternion(world.quaternion.clone().invert()));
 }
 const directions={w:[0,1],a:[-1,0],s:[0,-1],d:[1,0],arrowup:[0,1],arrowdown:[0,-1],arrowleft:[-1,0],arrowright:[1,0]};
 window.addEventListener('keydown',e=>{
   if(reader.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select,[contenteditable]'))return;
   const k=e.key.toLowerCase();
   if(!active&&(planet.getBoundingClientRect().bottom<innerHeight*.5||e.target.closest('main')))return;
   if(k==='escape'&&active){if(!discovery.hidden)discovery.hidden=true;else if(!menu.hidden)showMenu(false);else if(ride||journey.length)cancel();else leave();return}
   if(Object.hasOwn(directions,k)){
     e.preventDefault();start();cancel();
     if(!keys.has(k)){const [a,b]=directions[k];dx+=a*6;dy+=b*6}
     keys.add(k);canvas.focus({preventScroll:true});
   }else if((k==='enter'||k==='e')&&!e.repeat&&(e.target===canvas||e.target===document.body)){
     e.preventDefault();if(!active)start();else if(!openButton.hidden)read(near);
   }else if(k==='home'&&e.target===canvas)leave();
 });
 window.addEventListener('keyup',e=>{dirty=true;keys.delete(e.key.toLowerCase())});
 window.addEventListener('blur',()=>{keys.clear();drag=null});
 let dx=0,dy=0,resumeAt=0;
 canvas.onpointerdown=e=>{
   if(e.button!==0)return;resumeAt=performance.now()+6000;spin=0;velocityX=velocityY=0;canvas.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,moved:false,orbit:active&&(e.shiftKey||e.button===2)};
 };
 canvas.onpointermove=e=>{
   if(!drag)return;
   const x=e.clientX-drag.x,y=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(x,y)<5)return;
   drag.x=e.clientX;drag.y=e.clientY;drag.moved=true;
   if(drag.orbit){turn+=x*5/box.clientWidth;dirty=true;return}
   dirty=true;
   if(active){
     if(journey.length||ride||!menu.hidden)cancel();
     dx-=x;dy+=y;velocityX=-x;velocityY=y;
   }else{offset+=x*5/box.clientWidth;spin=reduced?0:T.MathUtils.clamp(x*55/box.clientWidth,-2.3,2.3)}
 };
 canvas.onpointerup=e=>{if(drag&&!drag.moved&&!drag.orbit)pick(e);drag=null};
 canvas.oncontextmenu=e=>{if(active)e.preventDefault()};
 canvas.onlostpointercapture=()=>{drag=null};
 function move(x,y){
   const n=posNow.clone().applyQuaternion(world.quaternion);
   const east=right.clone().addScaledVector(n,-n.x).normalize(),north=n.clone().cross(east);
   for(const [a,b] of [[x,y],[x,0],[0,y]]){
     if(!a&&!b)continue;
     const v=n.clone().addScaledVector(east,a).addScaledVector(north,b).normalize().applyQuaternion(world.quaternion.clone().invert());
     if(free(v)){posNow.copy(v);return}
   }
 }
 function step(dt){
   if(active&&turn){
     world.quaternion.premultiply(new Q().setFromAxisAngle(up,turn));
     figure.rotation.y+=turn;turn=0;
   }
   const was=posNow.clone();
   if(!active&&!drag){
     // Idle orbit is camera motion. Earth's solar position still follows UTC.
     if(!reduced&&performance.now()>resumeAt&&!box.matches(':hover,:focus-within'))offset+=.036*dt;
     offset+=spin*dt;spin*=Math.exp(-5*dt)}
   if(active&&!drag&&!reduced&&!keys.size&&!journey.length&&!ride){
     dx+=velocityX*dt*22;dy+=velocityY*dt*22;
     velocityX*=Math.exp(-10*dt);velocityY*=Math.exp(-10*dt);
   }
   let x=0,y=0;
   for(const key of keys){x+=directions[key][0];y+=directions[key][1]}
   const scale=dt*.83/Math.max(1,Math.hypot(x,y));
   if(ride){
     posNow.copy(point(trainAngle,-.43));rideArc+=dt*.58;
     if(rideArc>=2*PI){stopRide();go(places.find(p=>p.name==='Experience'))}
   }
   else if(x||y||dx||dy){
     const pixels=Math.min(box.clientWidth,box.clientHeight);
     move(x*scale+T.MathUtils.clamp(dx*2/pixels,-.09,.09),y*scale+T.MathUtils.clamp(dy*2/pixels,-.09,.09));
   }else if(journey.length){
     const target=journey[0],dist=posNow.angleTo(target);
     if(dist<=dt*1.03){posNow.copy(journey.shift());if(!journey.length){near=goal;goal=null;status('');if(near?.secret)near.secret()}}
     else posNow.lerp(target,dt*1.03/dist).normalize();
   }
   dx=dy=0;
   const delta=posNow.clone().sub(was).applyQuaternion(world.quaternion),distance=delta.length();
   if(active){
     const current=posNow.clone().applyQuaternion(world.quaternion);
     const q=new Q().setFromUnitVectors(current,anchor).multiply(world.quaternion);
     cameraSpeed+=(Math.min(distance/Math.max(dt,.001),1)-cameraSpeed)*(1-Math.exp(-dt*6));
     world.quaternion.slerp(q,reduced?1:1-Math.exp(-dt*(9+cameraSpeed*5)));
     approach=Math.min(1,approach+dt/1.05);
     const target=ride?1.32:(reduced?0:.24*cameraSpeed);
     pullback+=(target-pullback)*(reduced?1:1-Math.exp(-dt*5));
   }
   if(distance>1e-6){
     const yaw=Math.atan2(delta.x,delta.z);
     figure.rotation.y+=Math.atan2(Math.sin(yaw-figure.rotation.y),Math.cos(yaw-figure.rotation.y))*Math.min(1,dt*18);
   }
   const walk=distance>1e-6&&!ride&&!raft.visible;
   if(active&&!ride&&distance>1e-6&&!circuit&&footOrigin){
     const arc=posNow.angleTo(footOrigin);
     if(arc>2.7)farSide=true;
     if(farSide&&arc<.23){circuit=true;discover('Around the world on foot. You made it back to your starting point!')}
   }
   if(distance>1e-6){pace+=distance*15;dirty=true;}
   const stride=walk?Math.sin(pace):0;
   legs.forEach((leg,i)=>{leg.rotation.x=(i?1:-1)*stride*.7;arms[i].rotation.x=-leg.rotation.x*.85});
   body.position.y=.024*Math.abs(stride);
   body.rotation.x=walk?.09:0;
   body.rotation.z=.028*stride;
   const n=posNow.clone().applyQuaternion(world.quaternion);
   const axis=right.clone().addScaledVector(n,-n.x).normalize();
   walker.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,n,axis.clone().cross(n))).premultiply(world.quaternion.clone().invert());
   const b=posNow.clone().multiplyScalar(R).sub(bridge.position).applyQuaternion(bridge.quaternion.clone().invert());
   const onBridge=Math.abs(b.x)<.63&&Math.abs(b.z)<.205;
   raft.visible=!ride&&!onBridge&&(Math.abs(river(posNow.x,posNow.y,posNow.z))<.145||posNow.y<-.24+.13*Math.sin(posNow.x*7+posNow.z));
   if(raft.visible){
     oars.forEach((o,i)=>{o.rotation.y=(i?1:-1)*Math.sin(pace*.4)*.55;o.rotation.z=(i?1:-1)*(.12*Math.cos(pace*.4)-.09)});
     raft.rotation.y=figure.rotation.y;raft.position.y=-.013+.008*Math.sin(pace)}
   const lift=ride?.26:onBridge?Math.max(.04,.19-.28*b.x*b.x):raft.visible?.044:.012;
   walker.position.copy(posNow).multiplyScalar(R+lift);
   shadow.visible=!ride;
   for(const tree of woods)tree.visible=tree.position.distanceToSquared(walker.position)>.085;
   if(active){
     near=ride||journey.length?null:places.filter(p=>p.stop.distanceTo(posNow)<.176).sort((a,b)=>a.stop.distanceTo(posNow)-b.stop.distanceTo(posNow))[0];
     openButton.hidden=!near;
     if(near&&openButton.dataset.place!==near.name){openButton.dataset.place=near.name;openButton.textContent='Open '+near.name+'  ↗  ·  Enter'}
   }
 }
 // Follow the local tangent plane while the world rolls underneath the walker.
 const sight=new T.Line3(),eye=new V(),sample=new V(),closest=new V();
 const scenery=[college,dome,...houses,balloon,...woods];
 function frameCamera(){
   cam=active?chase:overview;
   if(active){
     const u=approach*approach*(3-2*approach);
     const portrait=Math.max(0,1-chase.aspect);
     const dist=2.65+pullback+.86*portrait;
     const far=3.58*Math.max(1,1/chase.aspect)/Math.tan(PI*42/360);
     const pitch=.32+.09*u;
     const radius=far*(1-u)+dist*u;
     const focus=.38+(R+.51-.38)*u;
     chase.position.set(0,focus+radius*Math.sin(pitch),radius*Math.cos(pitch));
     chase.lookAt(0,focus,0);
   }
   cam.updateProjectionMatrix();cam.updateMatrixWorld();
   eye.copy(walker.position).applyQuaternion(world.quaternion);
   eye.y+=.32;
   sight.set(cam.position,eye);
   // Keep roofs and nearby foliage out of the sightline, including on a train.
   for(const obj of scenery){
     const tree=obj.userData.tree;
     obj.visible=!tree||obj.position.distanceToSquared(walker.position)>.085;
     if(!active||!obj.visible)continue;
     sample.copy(obj.position).applyQuaternion(world.quaternion);
     if(sample.z<=eye.z+.05)continue;
     const high=obj===college?1.51:tree?.58:obj===balloon?.1:.98;
     const width=obj===college?.88:tree?.29:obj===balloon?.55:.55;
     const base=sample.length();
     for(let h=0;h<=high;h+=.22){
       sample.setLength(base+h);
       if(sight.closestPointToPoint(sample,true,closest).distanceToSquared(sample)<width*width){
         obj.visible=false;break;
       }
     }
   }
   for(const [cloud] of clouds)cloud.visible=!active||cloud.position.z<0;
 }
 function draw(){
   lightWorld();
   trail.forEach((dot,i)=>{
     dot.visible=active&&i<journey.length;
     if(dot.visible)dot.position.copy(journey[i]).multiplyScalar(R+.04);
   });
   frameCamera();renderer.render(scene,cam);
   const w=box.clientWidth,h=box.clientHeight,used=[];
   for(const [i,p] of places.entries()){
     const v=p.obj.localToWorld(new V(0,active?p.height*.78:p.height,0));
     const front=v.clone().dot(cam.position.clone().normalize());
     const occluded=active&&sight.set(cam.position,v).closestPointToPoint(new V(),true,closest).length()<R-.025;
     v.project(cam);
     let x=(v.x+1)*w/2,y=(1-v.y)*h/2;
     if(!active&&i===2&&w<530)y=.087*h;
     const tag=p.tag;
     tag.hidden=active?(!p.obj.visible||v.z>1||v.z< -1||occluded||x<0||x>w||y< -h*.15||y>h-100):(front<.36||used.length>=3);
     if(tag.hidden)continue;
     x=T.MathUtils.clamp(x,55,w-55);y=Math.max(active?125:.087*h,y);
     for(let k=0;k<4&&used.some(([a,b])=>Math.abs(a-x)<(w<530?91:108)&&Math.abs(b-y)<42);k++)y+=42;
     if(active&&((Math.abs(x-w/2)<Math.max(70,h*.1)&&y>h*.32&&y<h*.76)||y>h-105)){tag.hidden=true;continue}
     used.push([x,y]);tag.style.left=x+'px';tag.style.top=y+'px';
   }
 }
 function resize(){
   const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;
   byId('walkfoot').querySelector('small').textContent=matchMedia('(pointer:coarse)').matches||w<650
     ?'Drag to walk · Tap a place to visit'
     :'WASD or drag to walk · Right-drag to look around · Esc to exit';
   const r=3.58*Math.max(1,w/h);overview.left=-r;overview.right=r;overview.top=r*h/w;overview.bottom=-overview.top;chase.aspect=w/h;
   renderer.setSize(w,h,false);draw();
 }
 new ResizeObserver(resize).observe(box);
 installTerminator();rail();step(0);resize();
 // One brief arrival per session. Movement or scrolling immediately takes priority.
 try{
   if(!reduced&&!location.hash&&!sessionStorage.getItem('cam-arrived')){
     sessionStorage.setItem('cam-arrived','1');
     const arrival=box.animate([{transform:'translateY(22px) scale(.78)',opacity:.25},{transform:'none',opacity:1}],{duration:950,easing:'cubic-bezier(.2,.8,.2,1)'});
     for(const type of ['pointerdown','keydown','wheel','scroll'])window.addEventListener(type,()=>arrival.finish(),{once:true,passive:true});
   }
 }catch{}

 let last=0;
 function frame(t){
   requestAnimationFrame(frame);
   if(t-last<(active?15:42))return;
   const dt=Math.min(.08,(t-last)/1000);last=t;
   if(reader.open||box.getBoundingClientRect().bottom<0)return;
   if(reduced&&!ride&&!drag&&!journey.length&&!keys.size&&!dx&&!dy&&!dirty&&Math.floor(Date.now()/1000)===lastTime)return;
   dirty=false;
   if(!reduced)animateVillage(t/1000);
   if(!reduced||ride){
     trainAngle+=dt*(ride?.58:.095);rail();
     balloon.position.y=2.55+.055*Math.sin(t/1100);
     clouds.forEach(([p,x],i)=>p.position.x=x+.11*Math.sin(i+t/2350));
   }
   step(dt);draw();
 }
 requestAnimationFrame(frame);
}
try{buildWorld(window.THREE)}catch(err){
 console.warn(err);byId('scene').hidden=true;document.querySelector('.hint').hidden=true;
 document.querySelector('.intro').style.width='100%';byId('explore').textContent='About me ↓';document.querySelector('.secondary').hidden=true;
}
