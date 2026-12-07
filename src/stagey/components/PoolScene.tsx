import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toyEntries } from '../scene/toyEntries';
import type { WaterApp } from '../../app/WaterApp';

export function PoolScene({ theme, active = true }: { theme: 'day' | 'night'; active?: boolean }) {
  const appRef = useRef<WaterApp | null>(null);
  const themeRef = useRef(theme);
  const activeRef = useRef(active);
  const [shouldInitialize, setShouldInitialize] = useState(active);
  useEffect(() => {
    activeRef.current = active;
    appRef.current?.setActive(active);
    if (active) setShouldInitialize(true);
  }, [active]);
  useEffect(() => { themeRef.current = theme; appRef.current?.setTheme(theme); }, [theme]);
  const host = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    if (!shouldInitialize) return;
    let cancelled = false;
    let app: WaterApp | undefined;
    setStatus('loading');
    const fail = (error: unknown) => {
      if (cancelled) return;
      console.error('STAGEY pool:', error);
      app?.dispose();
      setStatus('error');
    };
    void import('../../app/WaterApp').then(async ({ WaterApp }) => {
      if (cancelled || !host.current) return;
      app = new WaterApp(host.current, fail, (i,x,y)=>{const link=links.current[i];if(link){link.style.left=x+'%';link.style.top=y+'%';}});
      appRef.current = app;
      await app.init();
      if (!cancelled) { app.setTheme(themeRef.current); app.setActive(activeRef.current); }
      if (!cancelled) setStatus(current => current === 'error' ? current : 'ready');
    }).catch(fail);
    return () => { cancelled = true; app?.dispose(); appRef.current = null; };
  }, [attempt, shouldInitialize]);
  return <section aria-label="泳池場景">
    <div className="pool-scene">
      <div className="pool-host" ref={host} />
      <div className="pool-hero-copy">
        <h1 tabIndex={-1}>Hi, I'm STAGEY.</h1>
        <p>Your next stage starts here.</p>
      </div>
      <div className="toy-links" aria-label="漂浮功能入口" hidden={status !== 'ready'}>{toyEntries.map((toy,i)=><Link key={toy.path} to={toy.path} ref={el=>{links.current[i]=el;}} className="toy-link" onPointerEnter={()=>appRef.current?.setToyHover(i)} onPointerLeave={()=>appRef.current?.setToyHover(-1)} onFocus={()=>appRef.current?.setToyHover(i)} onBlur={()=>appRef.current?.setToyHover(-1)} style={{left: '50%', top:'50%'}}><span>{toy.label}</span></Link>)}</div>
      {status !== 'ready' && <div className="pool-status" role="status">
        {status === 'loading' ? '泳池載入中…' : <>
          <p>目前無法呈現 3D 泳池，仍可使用上方文字導覽。</p>
          <button type="button" onClick={() => setAttempt(value => value + 1)}>重新載入泳池</button>
        </>}
      </div>}
    </div>
    <p className="stagey-note">點擊漂浮玩偶，探索你的下一場演唱會。<span>移動游標在水面上形成波紋 · 按空白鍵暫停／繼續</span></p>
    <a href={new URL('pool.html', document.baseURI).href} target="_blank" rel="noopener noreferrer">原始泳池測試與作者資訊</a>
  </section>;
}
