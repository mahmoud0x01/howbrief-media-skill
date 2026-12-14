import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';

const params=new URLSearchParams(location.search), W=+(params.get('w')||1080), H=+(params.get('h')||1920);
document.getElementById('stage').style.transform=`scale(${W/1080},${H/1920})`;
const $=id=>document.getElementById(id), clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const mix=(a,b,u)=>a+(b-a)*u, V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const [D,BEATS]=await Promise.all(['assets/science/geometry.json','beats.json'].map(async f=>(await fetch(f)).json()));
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
renderer.setSize(W,H,false);renderer.setPixelRatio(1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.localClippingEnabled=true;
const scene=new THREE.Scene();scene.background=new THREE.Color('#101112');
scene.fog=new THREE.FogExp2('#101112',.017);
const camera=new THREE.PerspectiveCamera(34,W/H,.02,300);
const environment=await new RGBELoader().loadAsync('assets/studio/studio_small_09_1k.hdr');
environment.mapping=THREE.EquirectangularReflectionMapping;
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(environment).texture;
scene.environmentIntensity=.6;environment.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xffe9d4,0x1b252b,.65));
const key=new THREE.DirectionalLight(0xffddbc,3.5);key.position.set(-4,10,7);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.2,far:45});key.shadow.bias=-.00015;key.shadow.normalBias=.018;scene.add(key);
const rim=new THREE.DirectionalLight(0xcbd8e4,2.1);rim.position.set(6,5,-6);scene.add(rim);
const fill=new THREE.DirectionalLight(0xe8452c,.65);fill.position.set(-5,2,-3);scene.add(fill);
const receptorLight=new THREE.PointLight(0xffd8b0,110,20,2);receptorLight.position.set(25,7,6);scene.add(receptorLight);
const receptorRim=new THREE.PointLight(0xaac8df,90,18,2);receptorRim.position.set(29,3,-5);scene.add(receptorRim);
const mat=(color,roughness=.35,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const sphere=new THREE.SphereGeometry(1,24,16), cylinder=new THREE.CylinderGeometry(1,1,1,12);
function mesh(g,m,parent){const x=new THREE.Mesh(g,m);parent.add(x);return x}
function bbox(obj){return new THREE.Box3().setFromObject(obj)}
function centered(obj){obj.position.set(0,0,0);const b=bbox(obj);obj.position.sub(b.getCenter(V()));obj.position.y+=b.getSize(V()).y/2;return obj}

// Physical-scale, PBR ceramic vessel from Poly Haven; coffee is a fitted liquid surface.
const loader=new GLTFLoader();
const [tea,table]=await Promise.all([loader.loadAsync('assets/tea-set/tea_set_01_2k.gltf'),loader.loadAsync('assets/table/modern_coffee_table_01_1k.gltf')]);
const cupStage=new THREE.Group();scene.add(cupStage);
const cup=tea.scene.getObjectByName('tea_set_01_cup_small_02');
const saucer=tea.scene.getObjectByName('tea_set_01_saucer_circular_03');
centered(cup);centered(saucer);
const cupRaw=bbox(cup).getSize(V()), saucerRaw=bbox(saucer).getSize(V());
const cupScale=1.5/cupRaw.y;
cup.scale.setScalar(cupScale);saucer.scale.setScalar(cupScale);
saucer.position.multiplyScalar(cupScale);cup.position.multiplyScalar(cupScale);
cupStage.add(saucer,cup);cup.position.y+=.11;
cupStage.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material.envMapIntensity=.85}});
const cupBounds=bbox(cup),cupCenter=cupBounds.getCenter(V()),cupSize=cupBounds.getSize(V());
const liquid=new THREE.Group();cupStage.add(liquid);
// The mouth radius is measured from mesh bounds below; no generic replacement cup.
const liquidRadius=Math.min(cupSize.x,cupSize.z)*.40;
const coffeeMat=new THREE.MeshPhysicalMaterial({color:0x321507,roughness:.25,metalness:0,clearcoat:0,ior:1.33,envMapIntensity:.06});
const coffee=mesh(new THREE.CircleGeometry(liquidRadius,128),coffeeMat,liquid);
coffee.rotation.x=-Math.PI/2;coffee.position.set(cupCenter.x,cupBounds.max.y-.13,cupCenter.z);
const meniscus=mesh(new THREE.TorusGeometry(liquidRadius-.012,.017,8,128),mat(0x382012,.18),liquid);
meniscus.rotation.x=Math.PI/2;meniscus.position.copy(coffee.position).y+=.006;
const coffeeRing=mesh(new THREE.RingGeometry(liquidRadius*.79,liquidRadius*.98,128),new THREE.MeshBasicMaterial({color:0xa66c30,transparent:true,opacity:.22,side:THREE.DoubleSide}),liquid);
coffeeRing.rotation.x=-Math.PI/2;coffeeRing.position.copy(coffee.position).y+=.008;
// Small foam bubbles along the real liquid boundary, not a solid brown lid.
const bubbles=new THREE.InstancedMesh(sphere,mat(0xb88248,.4),100);liquid.add(bubbles);const dummy=new THREE.Object3D();
for(let i=0;i<100;i++){let a=i*2.399963,r=liquidRadius*(.86+.10*Math.sin(i*1.78)**2);dummy.position.set(coffee.position.x+Math.cos(a)*r,coffee.position.y+.013,coffee.position.z+Math.sin(a)*r);dummy.scale.setScalar(.008+.011*(.5+.5*Math.sin(i*8.3)));dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix)}
const tableObj=table.scene;centered(tableObj);const tb=bbox(tableObj),ts=10/tb.getSize(V()).x;tableObj.scale.setScalar(ts);tableObj.position.multiplyScalar(ts);tableObj.position.y-=bbox(tableObj).max.y;cupStage.add(tableObj);
tableObj.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=true}});
const floor=mesh(new THREE.PlaneGeometry(180,180),mat(0x111416,.75),scene);floor.rotation.x=-Math.PI/2;floor.position.y=-1.6;floor.receiveShadow=true;

// Steam uses a continuous, deterministic mesh ribbon with a soft alpha profile.
const steamCanvas=document.createElement('canvas');steamCanvas.width=64;steamCanvas.height=128;
const ctx=steamCanvas.getContext('2d'),grad=ctx.createLinearGradient(0,0,64,0);grad.addColorStop(0,'#ffffff00');grad.addColorStop(.5,'#ffffff44');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,64,128);
const steamTexture=new THREE.CanvasTexture(steamCanvas),steam=[];
for(let j=0;j<3;j++){const geo=new THREE.PlaneGeometry(.4,2.7,5,30),base=geo.attributes.position.array.slice();const m=new THREE.MeshBasicMaterial({map:steamTexture,color:0xd9cfb5,transparent:true,opacity:.19,side:THREE.DoubleSide,depthWrite:false});const o=mesh(geo,m,cupStage);o.position.set(cupCenter.x+(j-1)*.27,coffee.position.y+1.25,cupCenter.z);steam.push({o,base,j})}

// RCSB chemical component coordinates and explicit bond orders.
const elementColors={C:0x52575d,N:0x5578b8,O:0xd9513e,H:0xe8e5dc,S:0xd8b54a};
const radii={C:.28,N:.27,O:.26,H:.14,S:.31};
function molecule(data,scale=1,accent=false){
 const group=new THREE.Group(),positions=data.atoms.map(a=>V(...a.p));
 const center=positions.reduce((s,p)=>s.add(p),V()).divideScalar(positions.length);positions.forEach(p=>p.sub(center).multiplyScalar(scale));
 data.atoms.forEach((a,i)=>{const o=mesh(sphere,mat(elementColors[a.e]||0xd5d0c5,.27,.12),group);o.position.copy(positions[i]);o.scale.setScalar((radii[a.e]||.28)*scale);});
 data.bonds.forEach(([i,j,order])=>{const p=positions[i],q=positions[j],dir=q.clone().sub(p),len=dir.length();const side=dir.clone().cross(V(.3,.7,.4)).normalize().multiplyScalar(.065*scale);
  for(let n=0;n<Math.min(order,2);n++){const o=mesh(cylinder,mat(accent?0xdfac64:0xb1ada5,.34,.18),group);o.position.copy(p).add(q).multiplyScalar(.5).addScaledVector(side,order>1?(n===0?-1:1):0);o.scale.set(.055*scale,len,.055*scale);o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize())}
 });group.userData.center=center;return group;
}
const adenosine=molecule(D.adenosine,.32);adenosine.position.set(12,1.2,0);adenosine.rotation.x=Math.PI/2;scene.add(adenosine);
const caffeine=molecule(D.caffeine,.40,true);caffeine.position.set(17,1.2,.4);caffeine.rotation.x=Math.PI/2;scene.add(caffeine);

// Real receptor atom positions, rotated as one coherent structure. Atom-radius
// surface is an illustrative space-filling representation, not a measured skin.
const receptor=new THREE.Group();receptor.position.set(27,1.2,0);scene.add(receptor);
const center=V(...D.center), pScale=.105;
const protein=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),mat(0xc1a88a,.38,.13),D.protein.length);receptor.add(protein);protein.frustumCulled=false;
const pocketCenter=D.bound.atoms.reduce((s,a)=>s.add(V(...a.p)),V()).divideScalar(D.bound.atoms.length).sub(center).multiplyScalar(pScale);
const atomLocal=D.protein.map(a=>V(...a.p).sub(center).multiplyScalar(pScale));
const atomR=D.protein.map(a=>({C:1.7,N:1.55,O:1.52,S:1.8}[a.e]||1.6)*pScale*.9);
const cutPlane=new THREE.Plane(V(0,0,-1),100);
const surfaceMaterial=new THREE.MeshStandardMaterial({color:0xb6a184,roughness:.45,metalness:.07,clippingPlanes:[cutPlane],side:THREE.DoubleSide});
const molecularSurface=new MarchingCubes(112,surfaceMaterial,false,false,300000);
molecularSurface.isolation=80;
for(let i=0;i<atomLocal.length;i++){const p=atomLocal[i];molecularSurface.addBall(p.x/9+.5,p.y/9+.5,p.z/9+.5,.031,12)}
molecularSurface.update();molecularSurface.scale.setScalar(4.5);receptor.add(molecularSurface);
protein.visible=false;
const pcolor=new THREE.Color();D.protein.forEach((a,i)=>{const p=atomLocal[i],d=p.distanceTo(pocketCenter);pcolor.set(d<.8?0xb9915f:(a.e==='O'?0xba9b86:0xc4b39a));protein.setColorAt(i,pcolor)});
const backbonePoints=D.backbone.map(a=>V(...a.p).sub(center).multiplyScalar(pScale));
let segments=[],segment=[];for(let i=0;i<backbonePoints.length;i++){if(i&&backbonePoints[i].distanceTo(backbonePoints[i-1])>.6){if(segment.length>2)segments.push(segment);segment=[]}segment.push(backbonePoints[i])}if(segment.length>2)segments.push(segment);
const ribbon=new THREE.Group();receptor.add(ribbon);for(const points of segments){const curve=new THREE.CatmullRomCurve3(points);mesh(new THREE.TubeGeometry(curve,points.length*4,.058,7,false),mat(0xe3d8bd,.3,.15),ribbon)}
const bound=molecule(D.bound,pScale,true);bound.position.copy(pocketCenter);receptor.add(bound);
// Ball and stick at the measured bound pose. Direct positions preserve orientation.
bound.children.forEach(o=>{if(o.geometry===sphere)o.scale.multiplyScalar(1.7)});
const halo=mesh(new THREE.TorusGeometry(.6,.012,8,96),new THREE.MeshBasicMaterial({color:0xe8452c,transparent:true,opacity:.8}),receptor);halo.position.copy(pocketCenter);
const arrival=molecule(D.adenosine,.105);receptor.add(arrival);
let currentCut=-1;
function setProtein(cut){if(Math.abs(cut-currentCut)<.001)return;currentCut=cut;cutPlane.constant=mix(3.4,pocketCenter.z-.2,cut);ribbon.visible=false}
setProtein(0);
const sceneInventory={cup:{source:'Poly Haven tea_set_01_cup_small_02',rawMeters:cupRaw.toArray(),heightWorld:1.5,liquidRadius},receptor:{source:'PDB 3RFM',atoms:D.protein.length,boundCaffeineHeavyAtoms:D.bound.atoms.length,pocket:pocketCenter.toArray()},caffeine:{atoms:D.caffeine.atoms.length,bonds:D.caffeine.bonds.length},adenosine:{atoms:D.adenosine.atoms.length,bonds:D.adenosine.bonds.length}};

// One scene, persistent objects, camera anchors. Scale changes are illustrative.
const anchors=[
 [0,[4.8,4.7,10],[0,.9,0]],
 [6.6,[3.8,4.8,8.8],[0,1,0]],
 [9.5,[12.8,3.2,15],[12,2.0,0]],
 [16.8,[12.8,3.0,14],[12,2.0,0]],
 [20.0,[21,4.0,19],[19,2.2,0]],
 [23.8,[28,4.0,25],[27,2.8,0]],
 [27.8,[27+pocketCenter.x+.5,1.2+pocketCenter.y+1.3,pocketCenter.z+7.5],[27+pocketCenter.x,1.2+pocketCenter.y+.8,pocketCenter.z]],
 [35.7,[27+pocketCenter.x+.2,1.2+pocketCenter.y+1.2,pocketCenter.z+7.2],[27+pocketCenter.x,1.2+pocketCenter.y+.8,pocketCenter.z]],
 [41.3,[28,4.0,24],[27,2.8,0]],
 [45.0,[4.4,4.3,9.8],[0,1,0]],
 [50.0,[4,4,9.2],[0,1,0]],
];
function cameraAt(t){let i=0;while(i<anchors.length-2&&t>anchors[i+1][0])i++;const a=anchors[i],b=anchors[i+1],u=smooth(a[0],b[0],t);camera.position.fromArray(a[1]).lerp(V(...b[1]),u);const target=V(...a[2]).lerp(V(...b[2]),u);camera.lookAt(target);camera.updateMatrixWorld()}
const headings=[
 [0,6.8,'THE MORNING FIX',"YOUR COFFEE\nDIDN’T DELETE\nYOUR TIREDNESS.",'A closer look at what caffeine actually does.','CERAMIC CUP / REAL PBR MODEL',''],
 [6.8,18.5,'01 / SLEEP PRESSURE','MEET\nADENOSINE.','A chemical involved in your drive to sleep.','ADENOSINE / C₁₀H₁₃N₅O₄','RCSB chemical component ADN · magnified'],
 [18.5,24.4,'02 / THE STAND-IN','ENTER\nCAFFEINE.','Small molecule. Noticeable interruption.','CAFFEINE / C₈H₁₀N₄O₂','RCSB chemical component CFF · magnified'],
 [24.4,31.4,'03 / THE BINDING SITE','OCCUPIED.','Caffeine blocks adenosine from activating this receptor.','A₂A RECEPTOR + CAFFEINE','PDB 3RFM · pocket cutaway · illustrative motion'],
 [31.4,37.8,'04 / THE RESULT','MORE ALERT.\nSTILL NEED SLEEP.','Caffeine temporarily reduces sleepiness.','CAFFEINE / STILL BOUND','PDB 3RFM · laboratory receptor construct'],
 [37.8,43.0,'05 / AS IT WEARS OFF','THE SIGNAL\nCAN RETURN.','The need for sleep was never erased.','MOLECULAR MOTION / SCHEMATIC','Time compressed · binding and release illustrated'],
 [43.0,50.0,'HOW.BRIEF / BODY 002','SLEEP STILL\nWANTS ITS\nJOB BACK.','Follow for a closer look inside everyday things.','COFFEE & SLEEP','3D assets: Poly Haven · molecular data: RCSB PDB'],
];
let lastHeading=-1;
function uiAt(t){let i=headings.findIndex(h=>t>=h[0]&&t<h[1]);if(i<0)i=headings.length-1;const h=headings[i];if(i!==lastHeading){$('kicker').textContent=h[2];$('headline').textContent=h[3];$('detail').textContent=h[4];$('label').textContent=h[5];$('credit').textContent=h[6];lastHeading=i}
 const opacity=smooth(h[0],h[0]+.35,t);for(const id of ['kicker','headline','detail']){$(id).style.opacity=opacity;$(id).style.transform=`translateY(${(1-opacity)*18}px)`}
 const b=BEATS.beats.find(b=>t>=b.start&&t<b.end+.08);let text='';
 if(b){const words=b.text.split(' '),mid=Math.ceil(words.length/2),half=clamp((t-b.start)/(b.end-b.start));text=words.length>10?(half<.5?words.slice(0,mid).join(' '):words.slice(mid).join(' ')):b.text;}
 $('caption').textContent=text;$('progress').firstElementChild.style.transform=`scaleX(${t/50})`;
 $('logo').style.display=t>=6.15&&t<6.85?'block':'none';
}
function seek(t){t=Math.max(0,Math.min(49.999,t));
 for(const {o,base,j} of steam){const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){let y=base[i*3+1],u=(y+1.35)/2.7;pos.setXYZ(i,base[i*3]+Math.sin(u*5.5+t*.8+j)*.12*u,y,Math.sin(u*4+t*.6+j)*.15*u)}pos.needsUpdate=true;o.material.opacity=.14*(.85+.15*Math.sin(t*.8+j))}
 adenosine.rotation.y=.2+Math.sin(t*.14)*.25;adenosine.rotation.z=.12*Math.sin(t*.2);
 caffeine.rotation.y=-.3+Math.sin(t*.19)*.3;caffeine.rotation.z=.1*Math.cos(t*.23);
 // During the travel we preserve molecules and arrive at a measured separate
 // bound pose; the change of representation is explicitly labelled.
 adenosine.visible=t<20;caffeine.visible=t>=17&&t<24.7;
 const u=smooth(18.5,24,t);caffeine.position.set(mix(17,26.5,u),mix(1.2,2.4,u),mix(.4,0,u));
 const cut=smooth(24.2,27,t)*(1-smooth(38.7,41,t));setProtein(cut);
 const release=smooth(38.4,41.8,t);bound.position.copy(pocketCenter).add(V(release*2.5,release*1.2,release*2));bound.rotation.y=release*1.3;
 arrival.visible=t>=25&&t<41.5;arrival.position.copy(pocketCenter).add(V(-1.2-.3*Math.sin(t*.8),.5,1.25));arrival.rotation.set(.7,.3*t,.3);
 halo.visible=t>=24.4&&t<38.2;halo.material.opacity=.6+.2*Math.sin(t*2);halo.lookAt(camera.position);
 cameraAt(t);uiAt(t);renderer.render(scene,camera);
}
await document.fonts.ready;
window.TOTAL=BEATS.total;window.seek=seek;window.inventory=sceneInventory;window.ready=true;$('load').remove();seek(0);renderer.shadowMap.autoUpdate=false;
console.log('ASSET INVENTORY',JSON.stringify(sceneInventory));
if(params.has('play')){const audio=new Audio('mix.wav');let start=performance.now();function play(){let t=(performance.now()-start)/1000;if(t<50){seek(t);requestAnimationFrame(play)}}document.body.addEventListener('click',()=>{start=performance.now();audio.currentTime=0;audio.play();requestAnimationFrame(play)},{once:true})}
