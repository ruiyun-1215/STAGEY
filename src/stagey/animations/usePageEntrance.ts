import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
gsap.registerPlugin(useGSAP);

export function usePageEntrance(pathname: string) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (!ref.current || ref.current.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(ref.current, { opacity: 0.65, y: 6 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power1.out' });
  }, { scope: ref, dependencies: [pathname], revertOnUpdate: true });
  return ref;
}
