import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
gsap.registerPlugin(useGSAP);

export function usePoolTransition(home:boolean) {
  const ref=useRef<HTMLDivElement>(null);
  const previous=useRef(home);
  const lastRect=useRef<DOMRect|null>(null);
  useGSAP(()=>{
    const root=ref.current;
    if(!root)return;
    const changed=previous.current!==home;
    previous.current=home;
    const target=root.querySelector<HTMLElement>(home?'.pool-scene':'.mini-water');
    if(!target)return;
    const next=target.getBoundingClientRect();
    const before=lastRect.current;
    lastRect.current=next;
    const measure=()=>{lastRect.current=target.getBoundingClientRect();};
    const observer=new ResizeObserver(()=>{if(!gsap.isTweening(target))measure();});
    observer.observe(target);
    window.addEventListener('resize',measure);
    if(changed && before && next.width && next.height && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      // Shared-element approximation: transform only the destination, never resize WebGL every frame.
      gsap.fromTo(target,{x:before.left-next.left,y:before.top-next.top,scaleX:before.width/next.width,scaleY:before.height/next.height,opacity:0.72,transformOrigin:'top left'},{x:0,y:0,scaleX:1,scaleY:1,opacity:1,duration:0.48,ease:'power2.inOut',clearProps:'transform,opacity,transformOrigin',onComplete:measure});
    }
    return ()=>{observer.disconnect();window.removeEventListener('resize',measure);};
  },{scope:ref,dependencies:[home],revertOnUpdate:true});
  return ref;
}
