import * as THREE from 'three';
export const toyEntries = [
  { label: '歐美演唱會', path: '/concerts?region=western', color: 0xf2a8be },
  { label: '日韓演唱會', path: '/concerts?region=asian', color: 0xb6a1e5 },
  { label: '座位視角', path: '/seat-view', color: 0xa1dbca },
  { label: '官方讓票', path: '/exchange', color: 0xffc2a2 },
  { label: '失物招領', path: '/lost-found', color: 0xf4d587 },
  { label: '會員中心', path: '/account', color: 0xf5dc85 },
] as const;
export class FloatingToys {
  readonly root = new THREE.Group();
  private readonly toys: THREE.Group[] = [];
  private readonly sphere = new THREE.SphereGeometry(1, 24, 16);
  private readonly ring = new THREE.TorusGeometry(0.14, 0.045, 10, 32);
  private readonly box = new THREE.BoxGeometry(1,1,1);
  private readonly materials = new Map<number, THREE.MeshStandardMaterial>();
  private readonly light = new THREE.DirectionalLight(0xfff4dc, 2.2);
  private readonly ambient = new THREE.HemisphereLight(0xe6f7ff, 0x527493, 1.8);
  constructor() {
    this.light.position.set(-2,5,3);
    this.root.add(this.light, this.ambient);
    toyEntries.forEach((entry,i)=>{
      const g = new THREE.Group();
      const shape = (geo: THREE.BufferGeometry, color: number, x:number,y:number,z:number,sx:number,sy:number,sz:number) => {
        let mat=this.materials.get(color);
        if(!mat){mat=new THREE.MeshStandardMaterial({color,roughness:0.72});this.materials.set(color,mat);}
        const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;
      };
      const ball=(c:number,x:number,y:number,z:number,a:number,b:number,d:number)=>shape(this.sphere,c,x,y,z,a,b,d);
      const block=(c:number,x:number,y:number,z:number,a:number,b:number,d:number)=>shape(this.box,c,x,y,z,a,b,d);
      const c=entry.color, dark=0x34465b, cream=0xfff3df;
      // Common rounded float base, intersecting the nominal water plane.
      ball(c,0,0,0,0.19,0.075,0.14);
      if(i===0){ball(c,0,0.10,-0.055,0.075,0.06,0.11);ball(dark,0,0.15,-0.075,0.065,0.038,0.075);ball(cream,0,0.07,0.085,0.038,0.04,0.12);}
      if(i===1){ball(cream,0,0.07,0.06,0.04,0.035,0.13);ball(c,0,0.12,-0.09,0.11,0.09,0.11);ball(cream,0,0.19,-0.09,0.045,0.025,0.045);}
      if(i===2){for(const x of [-0.075,0.075]){ball(c,x,0.095,0,0.073,0.065,0.14);ball(dark,x,0.14,-0.065,0.055,0.025,0.057);}block(cream,0,0.09,0,0.12,0.045,0.06);}
      if(i===3){for(const x of [-0.04,0.04]){const m=block(x<0?cream:c,x,0.10,x,0.21,0.045,0.12);m.rotation.y=x*5;}block(dark,0,0.13,0,0.08,0.008,0.013);}
      if(i===4){ball(c,0,0.085,0,0.15,0.09,0.11);block(0xc38b50,0,0.12,0,0.22,0.025,0.025);block(cream,0,0.14,0.04,0.04,0.025,0.04);}
      if(i===5){ball(c,0,0.09,0.03,0.13,0.10,0.12);ball(c,0,0.17,-0.07,0.087,0.09,0.087);ball(0xf39a49,0,0.16,-0.15,0.055,0.032,0.045);for(const x of [-0.045,0.045])ball(dark,x,0.22,-0.09,0.014,0.014,0.014);}
      this.toys.push(g);this.root.add(g);
    });
    this.update(0,0);
  }
  update(t:number,night:number){
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.light.intensity=2.2-night*1.35;this.ambient.intensity=1.8-night*0.65;
    this.toys.forEach((g,i)=>{
      const a=reduced?0:t*1.5+i*1.7;
      g.position.set((i%3-1)*1.16+Math.sin(a)*0.023,0.008+Math.sin(a)*0.012,i<3?-0.62:0.62);
      g.rotation.set(Math.sin(a)*0.045,Math.sin(a*0.7)*0.08,Math.cos(a)*0.035);
    });
  }
  project(camera:THREE.Camera, callback:(i:number,x:number,y:number)=>void){
    this.toys.forEach((g,i)=>{const v=g.position.clone().add(new THREE.Vector3(0,0.12,0)).project(camera);callback(i,(v.x+1)*50,(1-v.y)*50);});
  }
  dispose(){this.root.removeFromParent();this.sphere.dispose();this.ring.dispose();this.box.dispose();this.materials.forEach(m=>m.dispose());}
}
