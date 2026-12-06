import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ZoneCode } from './seatData';

type Mode = 'overview' | 'seat';
type Side = 'left' | 'center' | 'right';
type View = {zone:ZoneCode;mode:Mode;side:Side};
const colors=[0xe6a3ad,0xb4a6df,0x91cdbd];
const positions:Record<ZoneCode,{z:number;y:number}>={A:{z:-7,y:1.65},B:{z:6,y:3.05},C:{z:19,y:5.25}};

function buildArena(scene:THREE.Scene){
 const box=new THREE.BoxGeometry(1,1,1);
 const materials=new Map<number,THREE.MeshStandardMaterial>();
 function material(color:number){let m=materials.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:.85});materials.set(color,m);}return m;}
 function block(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  const mesh=new THREE.Mesh(box,material(c));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh);return mesh;
 }
 block(0,-.5,0,48,1,60,0x293b50);
 block(0,.65,-22,19,1.3,9,0x435572);
 block(0,5,-26,17,7,.4,0x5377a0);
 block(0,9,-23,20,.4,.5,0x95bad5);
 for(const x of [-11,11]){block(x,4,-24,1.2,8,1.2,0x263548);block(x,5,-23,1.8,3,.8,0x121e30);}
 // Abstract performer markers establish a visual scale, not real artists.
 for(const x of [-4,0,4]){block(x,2.1,-20,.45,1.6,.45,0xf8d7ab);}
 const dummy=new THREE.Object3D();
 const seatGeo=new THREE.BoxGeometry(.68,.6,.65);
 for(let i=0;i<3;i++){
  const rows=6, cols=18+i*4;
  const mesh=new THREE.InstancedMesh(seatGeo,material(colors[i]),rows*cols);
  const start=-12+i*13, base=i===0?0:i===1?1.4:3.6;
  for(let row=0;row<rows;row++){
   const y=base+row*(i===0?0:.18),z=start+row*1.65;
   block(0,y-.2,z,cols*.95+.8,.4,1.6,0x40556b);
   for(let col=0;col<cols;col++){
    dummy.position.set((col-(cols-1)/2)*.95,y+.3,z);
    dummy.updateMatrix();mesh.setMatrixAt(row*cols+col,dummy.matrix);
   }
  }
  mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);
 }
 for(const side of [-1,1]){
  for(let row=0;row<5;row++){
   block(side*(17+row*.9),row*.65+.2,1,1,.55,43,0x53677c);
  }
 }
 const wallGeo=new THREE.CylinderGeometry(1,1,1,64,1,true,Math.PI/2,Math.PI);
 const wall=new THREE.Mesh(wallGeo,new THREE.MeshStandardMaterial({color:0x526477,side:THREE.DoubleSide}));wall.position.set(0,5,0);wall.scale.set(25,10,30);scene.add(wall);
 const marker=new THREE.Mesh(new THREE.SphereGeometry(.45,16,12),new THREE.MeshBasicMaterial({color:0xffdc69}));scene.add(marker);
 return marker;
}

export default function ArenaPreview({zone}:{zone:ZoneCode}){
 const host=useRef<HTMLDivElement>(null);
 const apply=useRef<((v:View)=>void)|null>(null);
 const view=useRef<View>({zone,mode:'overview',side:'center'});
 const [mode,setMode]=useState<Mode>('overview');
 const [side,setSide]=useState<Side>('center');
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  const v={zone,mode,side};view.current=v;apply.current?.(v);
 },[zone,mode,side]);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{setFailed(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
  renderer.setClearColor(0x162436);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(48,1,.15,180);
  scene.add(new THREE.HemisphereLight(0xdceaff,0x344356,2));
  const sun=new THREE.DirectionalLight(0xfff3de,2.2);sun.position.set(-15,30,-10);scene.add(sun);
  const marker=buildArena(scene);
  el.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','虛擬場館 3D 示意，使用下方控制或拖曳');
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=false;controls.enablePan=false;
  let disposed=false;
  function draw(){if(!disposed)renderer.render(scene,camera);}
  controls.addEventListener('change',draw);
  function setView(v:View){
   const p=positions[v.zone],x=v.side==='left'?-5:v.side==='right'?5:0;
   marker.position.set(x,p.y-.65,p.z);
   marker.visible=v.mode==='overview';
   controls.minDistance=v.mode==='overview'?22:.5;
   controls.maxDistance=v.mode==='overview'?100:2;
   controls.minPolarAngle=.12;controls.maxPolarAngle=v.mode==='overview'?Math.PI/2.05:Math.PI-.12;
   controls.enableRotate=true;controls.enableZoom=v.mode==='overview';
   if(v.mode==='overview'){camera.fov=48;camera.position.set(36,39,48);controls.target.set(0,0,0);}
   else{camera.fov=58;camera.position.set(x,p.y,p.z);controls.target.set(x,p.y,p.z-1);}
   camera.updateProjectionMatrix();controls.update();draw();
  }
  apply.current=setView;
  function resize(){
   if(disposed || !el)return;
   const width=el.clientWidth,height=el.clientHeight;
   if(!width||!height)return;
   renderer.setSize(width,height,false);
   camera.aspect=width/height;
   camera.updateProjectionMatrix();draw();
  }
  const observer=new ResizeObserver(resize);observer.observe(el);
  const lost=(e:Event)=>{e.preventDefault();setFailed(true);};
  renderer.domElement.addEventListener('webglcontextlost',lost);
  setView(view.current);resize();
  return()=>{
   disposed=true;apply.current=null;observer.disconnect();controls.removeEventListener('change',draw);controls.dispose();
   renderer.domElement.removeEventListener('webglcontextlost',lost);
   const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
   scene.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);if(o instanceof THREE.InstancedMesh)o.dispose();}});
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  };
 },[]);
 return <div className="arena-preview">
 <div className="seat-zone-buttons" role="group" aria-label="3D 鏡頭模式">
 <button type="button" aria-pressed={mode==='overview'} onClick={()=>setMode('overview')}>場館全覽</button>
 <button type="button" aria-pressed={mode==='seat'} onClick={()=>setMode('seat')}>第一人稱座位視角</button>
 <button type="button" onClick={()=>apply.current?.(view.current)}>重設鏡頭</button>
 </div>
 <label>示意座位位置<select value={side} onChange={e=>setSide(e.target.value as Side)}><option value="left">左側</option><option value="center">中央</option><option value="right">右側</option></select></label>
 {failed&&<p role="status">3D 無法顯示。請關閉預覽並重新開啟，或繼續使用上方 2D 座位圖。</p>}
 <div className="arena-canvas" ref={host} hidden={failed}/>
 <p>目前：{zone} 區 · {side==='left'?'左側':side==='right'?'右側':'中央'} · {mode==='overview'?'全覽（拖曳旋轉、滾輪縮放）':'座位視角（拖曳環視；固定座位距離）'}</p>
 <p>黃色標記代表示意觀演位置，不代表已選取或已購買的實際座號。</p>
 </div>;
}
