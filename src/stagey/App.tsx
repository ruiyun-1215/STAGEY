import { useDemoMember, setDemoMember } from './member/demoMember';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { pages } from './router/routes';
import { PoolScene } from './components/PoolScene';
import { toyEntries } from './scene/FloatingToys';
import { usePoolTransition } from './animations/usePoolTransition';
import { NotFoundPage } from './pages/FeaturePage';
import { ConcertsPage, ConcertDetailPage } from './pages/ConcertsPage';
import { TicketsPage } from './pages/TicketsPage';
import { OrderPage } from './pages/OrderPage';
import { SeatViewPage } from './pages/SeatViewPage';
import { TicketExchangePage } from './pages/TicketExchangePage';
import { LostFoundPage } from './pages/LostFoundPage';
import { MemberCenterPage } from './pages/MemberCenterPage';
import { BookingPage } from './pages/BookingPage';
import { usePageEntrance } from './animations/usePageEntrance';

export function App() {
  const { pathname, search } = useLocation();
  const member=useDemoMember();
  const home = pathname === '/';
  const main = usePageEntrance(pathname);
  const transition = usePoolTransition(home);
  const previousPath = useRef(pathname);
  const [theme, setTheme] = useState<'day' | 'night'>('day');
  useEffect(() => {
    document.title = (pages.find(page => page.path === pathname)?.title ?? (pathname.startsWith('/tickets') ? 'Demo Tickets' : pathname.startsWith('/orders') ? 'Demo Orders' : pathname.startsWith('/concerts/') ? 'Concert Details' : '找不到頁面')) + ' | STAGEY';
    if (previousPath.current !== pathname) { if (home) document.querySelector<HTMLElement>('.persistent-pool h1')?.focus({preventScroll:true}); else main.current?.focus({preventScroll:true}); window.scrollTo(0,0); }
    previousPath.current = pathname;
  }, [pathname, main, home]);
  return <div className="stagey-app" data-theme={theme} data-home={pathname === "/"}>
    <header className="stagey-header">
      <Link className="brand" to="/">STAGEY.</Link>
      <nav aria-label="主要導覽">
        {pages.map(page => <NavLink key={page.path} to={page.path} end={page.path !== '/concerts'}>{page.label}</NavLink>)}
      </nav>
      <label>示範會員 <select aria-label="全站示範會員" value={member} onChange={e=>setDemoMember(e.target.value)}><option value="DEMO-A">會員 A</option><option value="DEMO-B">會員 B</option></select></label>
      <button className="theme-toggle" type="button" aria-pressed={theme === 'night'} onClick={() => setTheme(current => current === 'day' ? 'night' : 'day')}>
        {theme === 'day' ? '夜間介面' : '日間介面'}
      </button>
    </header>
    <div className="stagey-workspace" data-home={home} ref={transition}>
      <div className="stagey-home persistent-pool" hidden={!home} inert={!home}><PoolScene theme={theme} active={home} /></div>
      {!home && <aside className="mini-pool" aria-label="泳池功能導覽"><Link className="mini-home" to="/">← 泳池首頁</Link><div className="mini-water">{toyEntries.map((toy,i)=><NavLink key={toy.path} to={toy.path} end className={({isActive})=>`mini-entry${isActive && (!toy.path.startsWith("/concerts?") || new URLSearchParams(toy.path.split("?")[1]).get("region") === new URLSearchParams(search).get("region")) ? " selected" : ""}`}><span className="mini-icon" aria-hidden="true" style={{backgroundColor:"#"+toy.color.toString(16).padStart(6,"0")}}>{["🎧","♥","📷","🎟","🛟","🐤"][i]}</span><span>{toy.label}</span></NavLink>)}</div></aside>}
      <main id="stagey-main" tabIndex={-1} ref={main} hidden={home}>
      <Routes key={member}>
        <Route path="/" element={null} />
        <Route path="/concerts" element={<ConcertsPage />} />
        <Route path="/concerts/:id" element={<ConcertDetailPage />} />
        <Route path="/concerts/:id/booking" element={<BookingPage />} />
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/tickets/:ticketId" element={<TicketsPage />} />
        <Route path="/orders" element={<OrderPage />} />
        <Route path="/orders/:orderId" element={<OrderPage />} />
        <Route path="/seat-view" element={<SeatViewPage />} />
        <Route path="/exchange" element={<TicketExchangePage />} />
        <Route path="/lost-found" element={<LostFoundPage />} />
        <Route path="/account" element={<MemberCenterPage />} />
                <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
    </div>
    <footer>STAGEY · 系統分析與設計課堂 DEMO · 非拓元官方服務</footer>
  </div>;
}
