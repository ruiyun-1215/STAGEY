import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
gsap.registerPlugin(useGSAP);
export function usePoolTransition(home:boolean) {
  const ref=useRef<HTMLDivElement>(null);
  const previous=useRef(home);
  useGSAP(()=>{
    const changed=previous.current!==home;
    previous.current=home;
    if(!changed || !ref.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const target=ref.current.querySelector<HTMLElement>(home?'.persistent-pool':'.mini-pool');
    if(!target)return;
    gsap.fromTo(target,home?{opacity:0.6,scale:0.96}:{opacity:0,scale:0.88,x:20},{opacity:1,scale:1,x:0,duration:0.48,ease:'power2.out',clearProps:'transform,opacity'});
  },{scope:ref,dependencies:[home],revertOnUpdate:true});
  return ref;
}
