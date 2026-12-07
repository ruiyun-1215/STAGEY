import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
gsap.registerPlugin(useGSAP);

export function usePoolTransition(home:boolean) {
  const ref=useRef<HTMLDivElement>(null);
  const previous=useRef(home);
  useGSAP(()=>{
    const root=ref.current;
    if(!root)return;
    const changed=previous.current!==home;
    previous.current=home;
    const target=root.querySelector<HTMLElement>(home?'.pool-scene':'.mini-water');
    if(!target)return;
    if(changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      gsap.fromTo(target,{opacity:0.72},{opacity:1,duration:0.24,ease:'power1.out',clearProps:'opacity'});
    }
  },{scope:ref,dependencies:[home],revertOnUpdate:true});
  return ref;
}
