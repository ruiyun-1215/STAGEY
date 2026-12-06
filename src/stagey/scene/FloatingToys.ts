import * as THREE from 'three';
export const toyEntries = [
  { label: '歐美演唱會', path: '/concerts?region=western', color: 0xf2a8be },
  { label: '日韓演唱會', path: '/concerts?region=asian', color: 0xb6a1e5 },
  { label: '座位視角', path: '/seat-view', color: 0xa1dbca },
  { label: '官方讓票', path: '/exchange', color: 0xffc2a2 },
  { label: '失物招領', path: '/lost-found', color: 0xf4d587 },
  { label: '會員中心', path: '/account', color: 0xf5dc85 },
] as const;
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Sculpted in the XZ plane: the actual overhead camera sees the intended face.
export class FloatingToys {
  readonly root = new THREE.Group();
  private readonly toys: THREE.Group[] = [];
  private readonly shadows: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly sphere = new THREE.SphereGeometry(1, 28, 18);
  private readonly box = new RoundedBoxGeometry(1,1,1,3,0.14);
  private readonly cylinder = new THREE.CylinderGeometry(1,1,1,28);
  private readonly ring = new THREE.TorusGeometry(0.135,0.032,12,40);
  private readonly shadowPlane = new THREE.PlaneGeometry(0.53,0.47);
  private readonly shadowTexture: THREE.CanvasTexture;
  private readonly materials = new Map<number, THREE.MeshStandardMaterial>();
  private readonly light = new THREE.DirectionalLight(0xfff4dc,2.2);
  private readonly ambient = new THREE.HemisphereLight(0xe6f7ff,0x527493,1.8);
  private readonly projected = new THREE.Vector3();
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private hovered = -1;
  constructor() {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d')!;
    const gradient=ctx.createRadialGradient(32,32,5,32,32,32);
    gradient.addColorStop(0,'rgba(5,31,53,0.75)');gradient.addColorStop(0.55,'rgba(5,31,53,0.35)');gradient.addColorStop(1,'rgba(5,31,53,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
    this.shadowTexture=new THREE.CanvasTexture(canvas);
    this.light.position.set(-2,5,3);this.root.add(this.light,this.ambient);
    toyEntries.forEach((entry,i)=>{
      const g=new THREE.Group();
      const shape=(geo:THREE.BufferGeometry,c:number,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
        let mat=this.materials.get(c);if(!mat){mat=new THREE.MeshStandardMaterial({color:c,roughness:0.8,metalness:0});this.materials.set(c,mat);}
        const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;
      };
      const ball=(c:number,x:number,y:number,z:number,a:number,b:number,d:number)=>shape(this.sphere,c,x,y,z,a,b,d);
      const block=(c:number,x:number,y:number,z:number,a:number,b:number,d:number)=>shape(this.box,c,x,y,z,a,b,d);
      const disc=(c:number,x:number,y:number,z:number,r:number,h:number)=>shape(this.cylinder,c,x,y,z,r,h,r);
      const c=entry.color,dark=0x34465b,cream=0xfff3df;
      if(i===0){
        // Handheld microphone, lying horizontally, with visible grille.
        block(c,0,0.036,0.062,0.105,0.13,0.24);
        ball(c,0,0.05,-0.105,0.119,0.108,0.105);
        ball(0x576174,0,0.105,-0.12,0.097,0.064,0.08);
        for(let row=0;row<3;row++)for(let col=0;col<5;col++)ball(0xb4b8c3,(col-2)*0.029,0.163-Math.abs(col-2)*0.005,-0.16+row*0.039,0.009,0.005,0.009);
        block(cream,0,0.104,0.075,0.044,0.012,0.058);
      }else if(i===1){
        block(c,0,0.03,0.065,0.086,0.12,0.25);
        disc(cream,0,0.055,-0.095,0.112,0.15);
        ball(c,0,0.133,-0.095,0.101,0.047,0.101);
        for(let k=0;k<5;k++){const a=k*Math.PI*2/5;ball(cream,Math.sin(a)*0.049,0.178,-0.095+Math.cos(a)*0.049,0.029,0.012,0.029);}
        ball(0xffd78a,0,0.19,-0.095,0.028,0.012,0.028);
      }else if(i===2){
        block(c,0,0.04,0.018,0.26,0.12,0.10);
        for(const x of [-0.083,0.083]){
          block(c,x,0.045,0,0.143,0.16,0.25);
          disc(dark,x,0.132,-0.068,0.066,0.038);
          disc(0x75bdd0,x,0.154,-0.068,0.047,0.012);
          ball(cream,x-0.015,0.162,-0.085,0.014,0.004,0.014);
          block(0x78b4a5,x,0.13,0.098,0.12,0.024,0.05);
        }
      }else if(i===3){
        // Two offset tickets, with visible perforation and embossed marks.
        const back=block(cream,-0.035,0.025,-0.035,0.30,0.095,0.16);back.rotation.y=-0.22;
        const front=block(c,0.025,0.09,0.035,0.30,0.09,0.16);front.rotation.y=0.08;
        for(let k=0;k<4;k++)ball(0xa66553,0.105,0.14,0.035+(k-1.5)*0.028,0.006,0.005,0.006);
        for(let k=0;k<3;k++)block(cream,-0.035,0.14,0.005+k*0.026,0.095-k*0.018,0.01,0.012);
      }else if(i===4){
        block(0xc18b53,0,0.035,0,0.29,0.14,0.23);
        block(c,0,0.12,-0.018,0.30,0.11,0.205);
        for(const x of [-0.092,0.092])block(0x9b693d,x,0.18,-0.018,0.035,0.017,0.20);
        block(0xffe8ad,0,0.17,0.09,0.069,0.05,0.056);
        ball(dark,0,0.199,0.09,0.014,0.006,0.014);
      }else{
        // Face angled toward overhead camera, not away from it.
        const ring=shape(this.ring,0xfff1c7,0,0.005,0,1,1,1);ring.rotation.x=-Math.PI/2;
        ball(c,0,0.045,0.045,0.13,0.096,0.12);
        ball(c,0,0.11,-0.067,0.095,0.085,0.086);
        ball(0xf39742,0,0.145,-0.145,0.066,0.032,0.046);
        for(const x of [-0.043,0.043]){
          ball(dark,x,0.176,-0.095,0.018,0.011,0.019);
          ball(cream,x-0.005,0.186,-0.102,0.006,0.003,0.006);
          ball(c,x*2.1,0.09,0.055,0.048,0.036,0.073);
        }
      }
      const shadow=new THREE.Mesh(this.shadowPlane,new THREE.MeshBasicMaterial({map:this.shadowTexture,transparent:true,depthWrite:false,opacity:0.50,polygonOffset:true,polygonOffsetFactor:-1}));
      shadow.rotation.x=-Math.PI/2;shadow.position.y=0.003;shadow.renderOrder=8;
      this.shadows.push(shadow);this.root.add(shadow,g);this.toys.push(g);
    });
    this.update(0,0);
  }
  setHover(i:number){this.hovered=i;}
  update(t:number,night:number){
    this.light.intensity=2.2-night*1.35;this.ambient.intensity=1.8-night*0.65;
    this.toys.forEach((g,i)=>{
      const a=this.reduced.matches?0:t*1.5+i*1.7;
      g.position.set((i%3-1)*1.16+Math.sin(a)*0.023,0.008+Math.sin(a)*0.012,i<3?-0.57:0.55);
      g.rotation.set(Math.sin(a)*0.045,[-0.32,0.22,-0.12,0.12,-0.13,0.15][i]+Math.sin(a*0.7)*0.08,Math.cos(a)*0.035);
      g.scale.setScalar(this.hovered===i?1.07:1);
      const shadow=this.shadows[i];shadow.position.x=g.position.x+0.035;shadow.position.z=g.position.z+0.045;shadow.material.opacity=0.52-night*0.14;
    });
  }
  project(camera:THREE.Camera,callback:(i:number,x:number,y:number)=>void){
    this.toys.forEach((g,i)=>{this.projected.copy(g.position);this.projected.y+=0.09;this.projected.project(camera);callback(i,(this.projected.x+1)*50,(1-this.projected.y)*50);});
  }
  dispose(){this.root.removeFromParent();this.sphere.dispose();this.ring.dispose();this.box.dispose();this.cylinder.dispose();this.shadowPlane.dispose();this.shadowTexture.dispose();this.shadows.forEach(s=>s.material.dispose());this.materials.forEach(m=>m.dispose());}
}
