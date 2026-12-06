import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { pages } from './router/routes';
import { HomePage } from './pages/HomePage';
import { FeaturePage, NotFoundPage } from './pages/FeaturePage';
import { usePageEntrance } from './animations/usePageEntrance';

export function App() {
  const { pathname } = useLocation();
  const main = usePageEntrance(pathname);
  const previousPath = useRef(pathname);
  const [theme, setTheme] = useState<'day' | 'night'>('day');
  useEffect(() => {
    document.title = (pages.find(page => page.path === pathname)?.title ?? '找不到頁面') + ' | STAGEY';
    if (previousPath.current !== pathname) main.current?.focus();
    previousPath.current = pathname;
  }, [pathname, main]);
  return <div className="stagey-app" data-theme={theme} data-home={pathname === "/"}>
    <header className="stagey-header">
      <Link className="brand" to="/">STAGEY.</Link>
      <nav aria-label="主要導覽">
        {pages.map(page => <NavLink key={page.path} to={page.path} end>{page.label}</NavLink>)}
      </nav>
      <button className="theme-toggle" type="button" aria-pressed={theme === 'night'} onClick={() => setTheme(current => current === 'day' ? 'night' : 'day')}>
        {theme === 'day' ? '夜間介面' : '日間介面'}
      </button>
    </header>
    <main id="stagey-main" tabIndex={-1} ref={main}>
      <Routes>
        <Route path="/" element={<HomePage theme={theme} />} />
        {pages.filter(page => page.path !== '/').map(page => <Route key={page.path} path={page.path} element={<FeaturePage title={page.title} description={page.description} />} />)}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
    <footer>STAGEY · 系統分析與設計課堂 DEMO · 非拓元官方服務</footer>
  </div>;
}
