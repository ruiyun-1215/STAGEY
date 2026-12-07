import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

interface PendingTransition {
  destinationPath: string;
  proxy: HTMLElement;
  sourceRect: DOMRect;
}

interface ActiveTransition {
  proxy: HTMLElement | null;
  destination: HTMLElement;
  timeline: gsap.core.Timeline;
}

function routePath(anchor: HTMLAnchorElement) {
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin || !url.hash.startsWith('#/')) return null;
  return url.hash.slice(1).split('?')[0];
}

export function usePoolTransition(pathname: string) {
  const ref = useRef<HTMLDivElement>(null);
  const currentPath = useRef(pathname);
  const previousPath = useRef(pathname);
  const pending = useRef<PendingTransition | null>(null);
  const active = useRef<ActiveTransition | null>(null);
  const selectionTimers = useRef(new Set<number>());

  useLayoutEffect(() => {
    currentPath.current = pathname;

    const clearActive = () => {
      const transition = active.current;
      if (!transition) return;
      transition.timeline.kill();
      gsap.set(transition.destination, { clearProps: 'opacity' });
      transition.proxy?.remove();
      active.current = null;
    };

    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor) return;
      if (
        event.button !== 0
        || event.metaKey
        || event.ctrlKey
        || event.shiftKey
        || event.altKey
        || (anchor.target && anchor.target !== '_self')
        || anchor.hasAttribute('download')
      ) return;

      clearActive();
      pending.current?.proxy.remove();
      pending.current = null;

      const destinationPath = routePath(anchor);
      if (!destinationPath || destinationPath === currentPath.current) return;
      if (anchor.classList.contains('toy-link')) {
        anchor.classList.add('toy-transition-selected');
        const timer = window.setTimeout(() => {
          anchor.classList.remove('toy-transition-selected');
          selectionTimers.current.delete(timer);
        }, 120);
        selectionTimers.current.add(timer);
      }
      if (
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
        || window.matchMedia('(max-width: 720px)').matches
      ) return;

      const source = currentPath.current === '/'
        ? destinationPath !== '/'
          ? ref.current?.querySelector<HTMLElement>('.pool-scene')
          : null
        : destinationPath === '/'
          ? ref.current?.querySelector<HTMLElement>('.mini-water')
          : null;
      if (!source || window.scrollY > 0) return;

      const sourceRect = source.getBoundingClientRect();
      if (sourceRect.width <= 0 || sourceRect.height <= 0) return;
      const proxy = source.cloneNode(true) as HTMLElement;
      if (source.matches('.pool-scene')) {
        if (!source.querySelector('canvas')) return;
        proxy.querySelector('.pool-host canvas')?.remove();
        proxy.querySelector('.pool-status')?.remove();
        proxy.classList.add('shared-pool-proxy');
      }

      proxy.classList.add('shared-transition-overlay');
      proxy.setAttribute('aria-hidden', 'true');
      proxy.inert = true;
      Object.assign(proxy.style, {
        left: `${sourceRect.left}px`,
        top: `${sourceRect.top}px`,
        width: `${sourceRect.width}px`,
        height: `${sourceRect.height}px`,
      });
      const appRoot = ref.current?.closest<HTMLElement>('.stagey-app');
      if (!appRoot) return;
      appRoot.appendChild(proxy);
      pending.current = { destinationPath, proxy, sourceRect };
    };

    const cancelForEnvironmentChange = () => {
      pending.current?.proxy.remove();
      pending.current = null;
      clearActive();
    };
    const onVisibilityChange = () => {
      if (document.hidden) cancelForEnvironmentChange();
    };

    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', cancelForEnvironmentChange);
    return () => {
      document.removeEventListener('click', onDocumentClick, true);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', cancelForEnvironmentChange);
      cancelForEnvironmentChange();
      selectionTimers.current.forEach(timer => window.clearTimeout(timer));
      selectionTimers.current.clear();
    };
  }, []);

  useLayoutEffect(() => {
    const changed = previousPath.current !== pathname;
    previousPath.current = pathname;
    currentPath.current = pathname;
    const running = active.current;
    if (running) {
      running.timeline.kill();
      gsap.set(running.destination, { clearProps: 'opacity' });
      running.proxy?.remove();
      active.current = null;
    }

    const playFallback = () => {
      if (!changed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const destination = ref.current?.querySelector<HTMLElement>(
        pathname === '/' ? '.pool-scene' : '.mini-water',
      );
      if (!destination) return;
      const timeline = gsap.timeline({
        onComplete: () => {
          gsap.set(destination, { clearProps: 'opacity' });
          if (active.current?.timeline === timeline) active.current = null;
        },
      });
      active.current = { proxy: null, destination, timeline };
      timeline.fromTo(
        destination,
        { opacity: 0.72 },
        { opacity: 1, duration: 0.18, ease: 'power1.out', clearProps: 'opacity' },
      );
    };

    const transition = pending.current;
    if (!transition) {
      playFallback();
      return;
    }
    pending.current = null;
    if (transition.destinationPath !== pathname) {
      transition.proxy.remove();
      playFallback();
      return;
    }

    const destination = ref.current?.querySelector<HTMLElement>(
      pathname === '/' ? '.pool-scene' : '.mini-water',
    );
    if (!destination) {
      transition.proxy.remove();
      playFallback();
      return;
    }

    const destinationRect = destination.getBoundingClientRect();
    if (destinationRect.width <= 0 || destinationRect.height <= 0) {
      transition.proxy.remove();
      playFallback();
      return;
    }

    const { sourceRect, proxy } = transition;
    const timeline = gsap.timeline({
      onComplete: () => {
        gsap.set(destination, { clearProps: 'opacity' });
        proxy.remove();
        if (active.current?.timeline === timeline) active.current = null;
      },
    });
    active.current = { proxy, destination, timeline };
    gsap.set(destination, { opacity: 0 });
    timeline.to(proxy, {
      x: destinationRect.left - sourceRect.left,
      y: destinationRect.top - sourceRect.top,
      scaleX: destinationRect.width / sourceRect.width,
      scaleY: destinationRect.height / sourceRect.height,
      duration: 0.52,
      ease: 'power2.inOut',
    }, 0);
    timeline.to(proxy, { opacity: 0, duration: 0.1, ease: 'power1.out' }, 0.42);
    timeline.to(destination, { opacity: 1, duration: 0.12, ease: 'power1.out' }, 0.4);
  }, [pathname]);

  return ref;
}
