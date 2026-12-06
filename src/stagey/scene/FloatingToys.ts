import * as THREE from 'three';
export const toyEntries = [
  { label: '歐美演唱會', path: '/concerts?region=western', color: 0xf2a8be },
  { label: '日韓演唱會', path: '/concerts?region=asian', color: 0xb6a1e5 },
  { label: '座位視角', path: '/seat-view', color: 0xa1dbca },
  { label: '官方讓票', path: '/exchange', color: 0xffc2a2 },
  { label: '失物招領', path: '/lost-found', color: 0xf39b65 },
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
  private readonly headband = new THREE.TorusGeometry(0.115,0.025,12,36,Math.PI);
  private readonly heart = (() => {
    const h=new THREE.Shape(); h.moveTo(0,-0.095);
    h.bezierCurveTo(-0.04,-0.065,-0.115,-0.015,-0.115,0.045);
    h.bezierCurveTo(-0.115,0.115,-0.035,0.125,0,0.065);
    h.bezierCurveTo(0.035,0.125,0.115,0.115,0.115,0.045);
    h.bezierCurveTo(0.115,-0.015,0.04,-0.065,0,-0.095);
    return new THREE.ExtrudeGeometry(h,{depth:0.045,bevelEnabled:true,bevelSize:0.012,bevelThickness:0.012,bevelSegments:3,curveSegments:16});
  })();
  private readonly ringStripe = new THREE.TorusGeometry(0.135,0.033,12,10,Math.PI/5);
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
        // Over-ear headphones: open U-shaped band and two distinct cushions.
        const band=shape(this.headband,c,0,0.065,0.025,1.04,1.16,1);band.rotation.x=-Math.PI/2;
        for(const x of [-0.12,0.12]){
          block(c,x,0.065,0.025,0.055,0.08,0.10);
          ball(c,x,0.065,0.075,0.068,0.083,0.093);
          ball(0x765267,x*0.84,0.105,0.075,0.043,0.049,0.075);
          ball(cream,x*1.12,0.12,0.075,0.023,0.012,0.045);
        }
      }else if(i===1){
        block(c,0,0.035,0.084,0.072,0.105,0.22);
        block(cream,0,0.09,0.085,0.028,0.012,0.038);
        const shell=shape(this.heart,cream,0,0.052,-0.078,1,1,1);shell.rotation.x=-Math.PI/2;
        const inset=shape(this.heart,c,0,0.107,-0.078,0.83,0.83,0.42);inset.rotation.x=-Math.PI/2;
        ball(0xfff2ff,-0.045,0.147,-0.132,0.021,0.006,0.013);
      }else if(i===2){
        block(c,0,0.055,0,0.31,0.13,0.23);
        block(cream,0,0.12,-0.07,0.30,0.035,0.065);
        block(c,-0.075,0.06,-0.13,0.09,0.10,0.06);
        disc(dark,0.018,0.139,0.022,0.091,0.058);
        disc(cream,0.018,0.173,0.022,0.072,0.016);
        disc(0x548ca6,0.018,0.187,0.022,0.055,0.016);
        ball(0xc7efff,-0.002,0.199,0.002,0.019,0.006,0.015);
        block(dark,-0.10,0.147,-0.074,0.048,0.02,0.028);
        block(cream,0.105,0.13,-0.125,0.052,0.035,0.034);
      }else if(i===3){
        // Two offset tickets, with visible perforation and embossed marks.
        const back=block(cream,-0.035,0.025,-0.035,0.30,0.095,0.16);back.rotation.y=-0.22;
        const front=block(c,0.025,0.09,0.035,0.30,0.09,0.16);front.rotation.y=0.08;
        for(let k=0;k<4;k++)ball(0xa66553,0.105,0.14,0.035+(k-1.5)*0.028,0.006,0.005,0.006);
        for(let k=0;k<3;k++)block(cream,-0.035,0.14,0.005+k*0.026,0.095-k*0.018,0.01,0.012);
      }else if(i===4){
        const ring=shape(this.ring,c,0,0.025,0,1.04,1.04,1.2);ring.rotation.x=-Math.PI/2;
        for(let k=0;k<4;k++){
          const stripe=shape(this.ringStripe,cream,0,0.025,0,1.04,1.04,1.2);
          stripe.rotation.set(-Math.PI/2,0,k*Math.PI/2-Math.PI/10);
        }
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
  dispose(){this.root.removeFromParent();this.sphere.dispose();this.ring.dispose();this.headband.dispose();this.heart.dispose();this.ringStripe.dispose();this.box.dispose();this.cylinder.dispose();this.shadowPlane.dispose();this.shadowTexture.dispose();this.shadows.forEach(s=>s.material.dispose());this.materials.forEach(m=>m.dispose());}
}
