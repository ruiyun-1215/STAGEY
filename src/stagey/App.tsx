import { useDemoMember, setDemoMember } from './member/demoMember';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { pages } from './router/routes';
import { PoolScene } from './components/PoolScene';
import { toyEntries } from './scene/toyEntries';
import { usePoolTransition } from './animations/usePoolTransition';
import { NotFoundPage } from './pages/FeaturePage';
import { usePageEntrance } from './animations/usePageEntrance';

const ConcertsPage = lazy(() => import('./pages/ConcertsPage').then(module => ({ default: module.ConcertsPage })));
const ConcertDetailPage = lazy(() => import('./pages/ConcertsPage').then(module => ({ default: module.ConcertDetailPage })));
const TicketsPage = lazy(() => import('./pages/TicketsPage').then(module => ({ default: module.TicketsPage })));
const OrderPage = lazy(() => import('./pages/OrderPage').then(module => ({ default: module.OrderPage })));
const SeatViewPage = lazy(() => import('./pages/SeatViewPage').then(module => ({ default: module.SeatViewPage })));
const TicketExchangePage = lazy(() => import('./pages/TicketExchangePage').then(module => ({ default: module.TicketExchangePage })));
const LostFoundPage = lazy(() => import('./pages/LostFoundPage').then(module => ({ default: module.LostFoundPage })));
const MemberCenterPage = lazy(() => import('./pages/MemberCenterPage').then(module => ({ default: module.MemberCenterPage })));
const BookingPage = lazy(() => import('./pages/BookingPage').then(module => ({ default: module.BookingPage })));

export function App() {
  const { pathname, search } = useLocation();
  const member=useDemoMember();
  const home = pathname === '/';
  const main = usePageEntrance(pathname);
  const transition = usePoolTransition(pathname);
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
      <nav className="stagey-primary-nav" aria-label="主要導覽">
        {pages.map(page => <NavLink key={page.path} to={page.path} end={page.path !== '/concerts'}>{page.label}</NavLink>)}
      </nav>
      <label className="member-picker"><span>示範會員</span><select aria-label="全站示範會員" value={member} onChange={e=>setDemoMember(e.target.value)}><option value="DEMO-A">會員 A</option><option value="DEMO-B">會員 B</option></select></label>
      <button className="theme-toggle" type="button" aria-pressed={theme === 'night'} onClick={() => setTheme(current => current === 'day' ? 'night' : 'day')}>
        {theme === 'day' ? '夜間介面' : '日間介面'}
      </button>
    </header>
    <div className="stagey-workspace" data-home={home} ref={transition}>
      <div className="stagey-home persistent-pool" hidden={!home} inert={!home}><PoolScene theme={theme} active={home} /></div>
      {!home && <aside className="mini-pool" aria-label="泳池功能導覽"><Link className="mini-home" to="/">← 泳池首頁</Link><div className="mini-water">{toyEntries.map((toy,i)=><NavLink key={toy.path} to={toy.path} end className={({isActive})=>`mini-entry${isActive && (!toy.path.startsWith("/concerts?") || new URLSearchParams(toy.path.split("?")[1]).get("region") === new URLSearchParams(search).get("region")) ? " selected" : ""}`}><span className="mini-icon" aria-hidden="true" style={{backgroundColor:"#"+toy.color.toString(16).padStart(6,"0")}}>{["🎧","♥","📷","🎟","🛟","🐤"][i]}</span><span>{toy.label}</span></NavLink>)}</div></aside>}
      <main id="stagey-main" tabIndex={-1} ref={main} hidden={home}>
        <Suspense fallback={<p className="route-loading" role="status">頁面載入中…</p>}>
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
        </Suspense>
      </main>
    </div>
    <footer>STAGEY · 課堂展示原型，非拓元官方服務 · 活動、會員、票券、訂單與付款皆為模擬資料；FairTicket AI 僅提供示範風險判定，不代表正式商用防黃牛安全能力。</footer>
  </div>;
}
