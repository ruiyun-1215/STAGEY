import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useOrders } from '../concerts/orderStore';
import { listTickets } from '../concerts/ticketService';
import { DEMO_OWNER_ID, DEMO_OTHER_ID } from '../exchange/exchangeRules';
import { readClaims } from '../lostFound/claimStore';
import './concerts.css';
import './memberCenter.css';

export function MemberCenterPage() {
  const [params, setParams] = useSearchParams();
  const member = params.get('member') === DEMO_OTHER_ID ? DEMO_OTHER_ID : DEMO_OWNER_ID;
  const label = member === DEMO_OTHER_ID ? 'B' : 'A';
  const orders = useOrders();
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh(n => n + 1);
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    return () => {
      window.removeEventListener('storage', update);
      window.removeEventListener('focus', update);
    };
  }, []);
  const ownOrders = orders.filter(o => (o.ownerId ?? DEMO_OWNER_ID) === member);
  const issued = listTickets(orders).filter(t => t.ownerId === member && t.status === 'issued').length;
  const notices = (() => {
    try { return readClaims().notices.filter(n => n.memberId === member && !n.readAt).length; }
    catch { return null; }
  })();
  const link = (path: string, extra: Record<string,string> = {}) =>
    path + '?' + new URLSearchParams({ ...extra, member }).toString();
  const services = [
    { title: '我的電子票券', description: '查看有效票券、已退票及座位資訊。', to: link('/tickets'), color: 'pink', symbol: '🎟', action: '查看票券' },
    { title: '我的購票訂單', description: '查看模擬購票及付款狀態。', to: link('/orders'), color: 'purple', symbol: '▤', action: '查看訂單' },
    { title: '官方讓票紀錄', description: '前往官方退票與釋票購買紀錄。', to: link('/exchange'), color: 'peach', symbol: '⇄', action: '前往官方讓票' },
    { title: '失物認領紀錄', description: '查看本人認領申請及核對結果。', to: link('/lost-found', { view: 'history' }), color: 'orange', symbol: '🛟', action: '查看認領紀錄' },
    { title: '我的座位照片', description: '目前可前往座位視角投稿；個人投稿紀錄將於 V0.7-C 整合。', to: link('/seat-view'), color: 'mint', symbol: '📷', action: '前往座位視角' },
    { title: '站內通知中心', description: '目前提供失物領取通知及已讀管理。', to: link('/lost-found', { view: 'notices' }), color: 'yellow', symbol: '🔔', action: '查看領取通知' },
  ];
  return <section className="concert-page member-center">
    <p className="concert-eyebrow">STAGEY LIVE SERIES · DEMO</p>
    <h1>My STAGEY</h1>
    <p>你的每一場熱愛，都在這裡。</p>
    <p className="concert-disclaimer">課堂 DEMO：示範會員並非真實登入，資料僅儲存於本瀏覽器。一般購票目前預設會員 A；全站會員身分一致性將於 V0.7-D 整合。</p>
    <section className="concert-panel member-profile">
      <div className="member-welcome"><span className="member-avatar" aria-hidden="true">🐤</span><div><h2>Hello, Member {label}!</h2><p>{member} · 示範會員</p></div></div>
      <label>目前示範會員<select value={member} onChange={e => {
        const next = new URLSearchParams(params);
        next.set('member', e.target.value);
        setParams(next, { replace: true });
      }}><option value={DEMO_OWNER_ID}>會員 A</option><option value={DEMO_OTHER_ID}>會員 B</option></select></label>
    </section>
    <section className="member-summary" aria-label="個人資料摘要" aria-live="polite">
      <Link className="concert-panel" to={link('/tickets')}><span>有效票券</span><strong>{issued}</strong></Link>
      <Link className="concert-panel" to={link('/orders')}><span>購票訂單</span><strong>{ownOrders.length}</strong></Link>
      <Link className="concert-panel" to={link('/lost-found', { view: 'notices' })}><span>未讀領取通知</span><strong>{notices ?? '—'}</strong></Link>
    </section>
    {notices === null && <p role="alert">通知資料無法讀取，請至失物招領頁確認。</p>}
    <h2>我的個人服務</h2>
    <div className="member-services">
      {services.map(s => <article className="concert-panel member-service" key={s.title}>
        <span className="member-icon" data-color={s.color} aria-hidden="true">{s.symbol}</span>
        <h3>{s.title}</h3><p>{s.description}</p><Link to={s.to}>{s.action} →</Link>
      </article>)}
    </div>
    <p><Link to="/">返回泳池首頁</Link></p>
  </section>;
}
