import { useDemoMember, setDemoMember } from '../member/demoMember';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { refundDemoTicket, purchaseRelease, usedCount, useOrders } from '../concerts/orderStore';
import type { DemoOrder } from '../concerts/orderStore';
import type { BookingSelection } from '../concerts/bookingService';
import { listTickets } from '../concerts/ticketService';
import { getBookingContext } from '../concerts/bookingService';
import { money, venues } from '../concerts/concertData';
import { releasePool } from '../exchange/exchangeService';
import { DEMO_OWNER_ID, DEMO_OTHER_ID, refundDeadline } from '../exchange/exchangeRules';
import { assessBooking, verifyBookingOtp } from '../antiScalping/antiScalpingService';
import './concerts.css';

type VerificationMode = 'backend' | 'classroom';
type ReleaseEntry = ReturnType<typeof releasePool>[number];
interface ReleaseFlow {
  releaseId: string;
  requestId: string;
  fingerprint: string;
  phase: 'checking' | 'otp' | 'verifying';
  challengeId?: string;
}

function releaseFingerprint(
  release: ReleaseEntry,
  member: string,
  verified: boolean,
  payment: string,
  mode: VerificationMode,
  currentOrders: DemoOrder[],
) {
  return [
    release.id,
    release.ticket.id,
    release.ticket.unitPrice,
    release.ticket.concertId,
    release.ticket.sessionId,
    release.ticket.zoneId,
    member,
    usedCount(currentOrders, release.ticket.concertId, member),
    verified,
    payment,
    mode,
  ].join('\u001f');
}

export function TicketExchangePage() {
  const orders = useOrders();
  const [params, setParams] = useSearchParams();
  const view = params.get('view');
  const tab = view === 'refund' || view === 'history' || view === 'purchases' ? view : 'pool';
  const setTab = (value: 'pool' | 'refund' | 'history' | 'purchases') => {
    const next = new URLSearchParams(params);
    if (value === 'pool') next.delete('view');
    else next.set('view', value);
    setParams(next);
  };
  const member = useDemoMember();
  const [verified, setVerified] = useState(false);
  const [payment, setPayment] = useState('success');
  const [mode, setMode] = useState<VerificationMode>('backend');
  const [flow, setFlow] = useState<ReleaseFlow | null>(null);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [venue, setVenue] = useState('');
  const [sort, setSort] = useState('new');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const operationId = useRef(0);
  const activeOperation = useRef<number | null>(null);
  const activeController = useRef<AbortController | null>(null);
  const fingerprintRef = useRef('');

  function invalidateFlow() {
    operationId.current += 1;
    activeOperation.current = null;
    activeController.current?.abort();
    activeController.current = null;
    fingerprintRef.current = '';
    setBusy(false);
    setFlow(null);
    setOtp('');
  }

  useEffect(() => {
    invalidateFlow();
    setVerified(false);
    setPayment('success');
    setMessage('');
    setError('');
  }, [member]);

  useEffect(() => {
    if (tab !== 'pool') invalidateFlow();
  }, [tab]);

  useEffect(() => () => {
    operationId.current += 1;
    activeController.current?.abort();
  }, []);

  function beginOperation() {
    if (activeOperation.current !== null) return null;
    const id = ++operationId.current;
    const controller = new AbortController();
    activeOperation.current = id;
    activeController.current = controller;
    setBusy(true);
    return { id, controller };
  }

  function finishOperation(id: number) {
    if (activeOperation.current !== id) return;
    activeOperation.current = null;
    activeController.current = null;
    setBusy(false);
  }

  const tickets = listTickets(orders).filter(ticket => ticket.ownerId === member);
  const allReleases = releasePool(orders);
  const pool = allReleases
    .filter(item => (!venue || item.ticket.venueId === venue)
      && [item.context.concert.artist, item.context.concert.title, item.context.venue.name, item.context.session.date]
        .join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === 'low' ? a.ticket.unitPrice - b.ticket.unitPrice
      : sort === 'high' ? b.ticket.unitPrice - a.ticket.unitPrice
        : sort === 'date' ? a.context.session.date.localeCompare(b.context.session.date)
          : b.refund.refundedAt - a.refund.refundedAt);
  const activeRelease = flow ? allReleases.find(item => item.id === flow.releaseId) : undefined;
  const activeFingerprint = activeRelease
    ? releaseFingerprint(activeRelease, member, verified, payment, mode, orders)
    : '';
  fingerprintRef.current = activeFingerprint;
  const purchases = orders
    .filter(order => order.releaseSourceId && order.status === 'paid' && (order.ownerId ?? DEMO_OWNER_ID) === member)
    .sort((a, b) => b.createdAt - a.createdAt);
  const history = orders.flatMap(order => (order.refunds ?? [])
    .filter(refund => refund.ownerId === member)
    .map(refund => ({ refund, order })))
    .sort((a, b) => b.refund.refundedAt - a.refund.refundedAt);

  function submitRefund(ticketId: string) {
    setError('');
    setMessage('');
    if (!window.confirm('確認模擬退票？原票將失效，並以原價加入官方釋票池。')) return;
    try {
      const refund = refundDemoTicket(ticketId, member);
      setMessage(`模擬退票成功，退款 ${money(refund.amount)}，原票已失效並上架釋票池。`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '退票失敗。');
    }
  }

  function completeRelease(releaseId: string) {
    try {
      const order = purchaseRelease(releaseId, member, true, payment === 'success');
      setMessage(`模擬付款成功，新票券：${order.id}-T01`);
      setError('');
      invalidateFlow();
      setTab('purchases');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '購買失敗。');
      invalidateFlow();
    }
  }

  async function beginRelease(release: ReleaseEntry) {
    setError('');
    setMessage('');
    if (busy) return;
    if (!verified) {
      setError('請先確認課堂示範身分聲明。');
      return;
    }
    if (usedCount(orders, release.ticket.concertId, member) >= 2) {
      setError('超過每活動限購 2 張（跨場次合計）。');
      return;
    }
    if (!window.confirm(`確認以原價 ${money(release.ticket.unitPrice)} 模擬購買？`)) return;

    if (mode === 'classroom') {
      completeRelease(release.id);
      return;
    }

    const snapshot = releaseFingerprint(release, member, verified, payment, mode, orders);
    const requestId = `STAGEY-RELEASE-${crypto.randomUUID()}`;
    const operation = beginOperation();
    if (!operation) return;
    fingerprintRef.current = snapshot;
    setFlow({ releaseId: release.id, requestId, fingerprint: snapshot, phase: 'checking' });
    const selection: BookingSelection = {
      concertId: release.ticket.concertId,
      sessionId: release.ticket.sessionId,
      zoneId: release.ticket.zoneId,
      ticketType: release.ticket.ticketType,
      quantity: 1,
    };

    try {
      const assessment = await assessBooking(
        selection, member, requestId, 'OFFICIAL_RELEASE', release.id,
        operation.controller.signal,
      );
      if (
        activeOperation.current !== operation.id
        || fingerprintRef.current !== snapshot
      ) return;
      if (assessment.decision === 'LOW') {
        completeRelease(release.id);
      } else if (assessment.decision === 'MEDIUM' && assessment.challengeId) {
        setFlow({
          releaseId: release.id,
          requestId,
          fingerprint: snapshot,
          phase: 'otp',
          challengeId: assessment.challengeId,
        });
        setMessage(assessment.message);
      } else {
        setError(assessment.message);
      }
    } catch (failure) {
      if (
        activeOperation.current === operation.id
        && fingerprintRef.current === snapshot
      ) {
        setError(failure instanceof Error ? failure.message : '後端風險檢查失敗，釋票未變更。');
      }
    } finally {
      finishOperation(operation.id);
    }
  }

  async function submitReleaseOtp(release: ReleaseEntry) {
    if (!flow?.challengeId || flow.fingerprint !== fingerprintRef.current) {
      invalidateFlow();
      setError('釋票或示範會員已變更，請重新進行後端風險檢查。');
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError('請輸入六位數驗證碼。');
      return;
    }
    const operation = beginOperation();
    if (!operation) return;
    const snapshot = flow.fingerprint;
    const selection: BookingSelection = {
      concertId: release.ticket.concertId,
      sessionId: release.ticket.sessionId,
      zoneId: release.ticket.zoneId,
      ticketType: release.ticket.ticketType,
      quantity: 1,
    };
    setError('');
    setMessage('正在向 FairTicket 後端驗證 OTP…');
    setFlow({ ...flow, phase: 'verifying' });
    try {
      const verification = await verifyBookingOtp(
        selection,
        member,
        flow.requestId,
        flow.challengeId,
        otp,
        'OFFICIAL_RELEASE',
        release.id,
        operation.controller.signal,
      );
      if (
        activeOperation.current !== operation.id
        || fingerprintRef.current !== snapshot
      ) return;
      if (!verification.success) {
        setError(verification.message);
        setFlow({ ...flow, phase: 'otp' });
        return;
      }
      setMessage(`${verification.message} 尚未建立釋票訂單或模擬付款。`);
      completeRelease(release.id);
    } catch (failure) {
      if (
        activeOperation.current === operation.id
        && fingerprintRef.current === snapshot
      ) {
        setError(failure instanceof Error ? failure.message : 'OTP 驗證失敗，釋票未變更。');
        setFlow({ ...flow, phase: 'otp' });
      }
    } finally {
      finishOperation(operation.id);
    }
  }

  return <section className="concert-page">
    <p className="concert-eyebrow">STAGEY LIVE SERIES · DEMO</p>
    <h1>Ticket Exchange</h1>
    <p>官方退票與即時釋票池</p>
    <p className="concert-disclaimer">課堂 DEMO：非官方售票服務、無真實金流。示範會員不是實際登入；後端使用分開的固定測試身分，非真實實名認證。一般購票與釋票購買共用全站目前示範會員。</p>
    <div className="concert-panel">
      <label>目前示範會員<select value={member} onChange={event => {
        invalidateFlow();
        setDemoMember(event.target.value);
        setVerified(false);
        setMessage('');
        setError('');
      }}>
        <option value={DEMO_OWNER_ID}>會員 A</option>
        <option value={DEMO_OTHER_ID}>會員 B</option>
      </select></label>
      <p><Link to={`/account?member=${member}`}>返回會員中心</Link> · <Link to={`/tickets?member=${member}`}>我的電子票券</Link> · <Link to={`/orders?member=${member}`}>模擬訂單紀錄</Link></p>
    </div>
    <div className="concert-tabs">
      {(['pool', 'refund', 'history', 'purchases'] as const).map((value, index) => <button
        key={value}
        type="button"
        aria-pressed={tab === value}
        onClick={() => { setTab(value); setMessage(''); setError(''); }}
      >{['官方釋票池', '申請退票', '退票紀錄', '釋票購買紀錄'][index]}</button>)}
    </div>
    {message && <p role="status" className="concert-disclaimer">{message}</p>}
    {error && <p role="alert" className="concert-disclaimer">{error}</p>}

    {tab === 'pool' && <>
      <div className="concert-panel">
        <label className="booking-agreement"><input type="checkbox" checked={verified} onChange={event => {
          invalidateFlow();
          setVerified(event.target.checked);
        }} />已閱讀課堂示範身分說明（非真實實名驗證）</label>
        <label>釋票驗證模式<select value={mode} onChange={event => {
          invalidateFlow();
          setMode(event.target.value as VerificationMode);
        }}>
          <option value="backend">FairTicket AI 後端（預設；離線不放行）</option>
          <option value="classroom">課堂本機模擬（非 AI、非後端）</option>
        </select></label>
        {mode === 'backend'
          ? <p className="concert-disclaimer">後端檢查僅決定能否繼續；付款和釋票訂單仍由 STAGEY 原模擬流程處理。</p>
          : <p className="concert-disclaimer">目前不呼叫防黃牛後端；這是明確隔離的課堂模擬模式。</p>}
        <label>模擬付款結果<select value={payment} onChange={event => {
          invalidateFlow();
          setPayment(event.target.value);
        }}>
          <option value="success">成功</option>
          <option value="failure">失敗</option>
        </select></label>
      </div>
      <div className="concert-filters">
        <label>搜尋釋票<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="藝人、活動、場館或日期" /></label>
        <div className="concert-filter-grid">
          <label>場館<select value={venue} onChange={event => setVenue(event.target.value)}><option value="">全部場館</option>{venues.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>排序<select value={sort} onChange={event => setSort(event.target.value)}><option value="new">最新釋票</option><option value="low">價格由低至高</option><option value="high">價格由高至低</option><option value="date">演出日期</option></select></label>
        </div>
        <button type="button" onClick={() => { setQuery(''); setVenue(''); setSort('new'); }}>清除篩選</button>
      </div>
      <p role="status">共 {pool.length} 張可購釋票</p>
      {!pool.length && <p className="concert-empty">目前沒有符合條件的釋票。</p>}
      <div className="concert-grid">
        {pool.map(release => {
          const currentUsed = usedCount(orders, release.ticket.concertId, member);
          const releaseFlow = flow?.releaseId === release.id && flow.fingerprint === activeFingerprint ? flow : null;
          return <article key={release.id} className="concert-panel">
            <h2>{release.context.concert.artist} — {release.context.concert.title}</h2>
            <p>{release.context.session.date} · {release.context.venue.name}</p>
            <p>{release.context.zones.find(item => item.id === release.ticket.zoneId)?.label} · 一般全票 · 1 張</p>
            <p>原價：{money(release.ticket.unitPrice)}</p>
            <p>狀態：可購釋票</p>
            <p>有效持有及保留票券：{currentUsed} / 2</p>
            <p>{!verified ? '尚未確認示範身分說明' : currentUsed >= 2 ? '已達限購上限' : '符合購買資格'}</p>
            <button disabled={!verified || currentUsed >= 2 || busy} type="button" onClick={() => void beginRelease(release)}>
              {releaseFlow?.phase === 'checking' ? '後端驗證中…' : '模擬購買'}
            </button>
            {releaseFlow?.phase === 'otp' && releaseFlow.challengeId && <div className="concert-panel">
              <label>FairTicket OTP（60 秒有效；測試碼見相容後端 Terminal）
                <input value={otp} inputMode="numeric" autoComplete="one-time-code" maxLength={6} onChange={event => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} />
              </label>
              <button type="button" disabled={busy} onClick={() => void submitReleaseOtp(release)}>確認 OTP 後繼續</button>
              <button type="button" disabled={busy} onClick={() => {
                invalidateFlow();
                setError('');
                setMessage('');
              }}>取消並重新檢查</button>
            </div>}
            {releaseFlow?.phase === 'verifying' && <p role="status">OTP 驗證中…</p>}
          </article>;
        })}
      </div>
    </>}

    {tab === 'refund' && <>
      <p>示範規則：僅限本人有效票券；演出當日臺灣時間 00:00 截止；模擬全額退款，原票立即失效。非實際主辦方規則。</p>
      {!tickets.length && <p className="concert-empty">此示範會員尚無票券。</p>}
      {tickets.map(ticket => {
        const context = getBookingContext(ticket.concertId, ticket.sessionId);
        const expired = !context || context.session.status === 'ended' || Date.now() >= refundDeadline(context.session.date);
        return <article key={ticket.id} className="concert-panel">
          <h2>{context?.concert.artist} · {context?.session.date}</h2>
          <p>{context?.venue.name} · {context?.zones.find(item => item.id === ticket.zoneId)?.label} · {money(ticket.unitPrice)}</p>
          <p>票券編號：<code style={{ overflowWrap: 'anywhere' }}>{ticket.id}</code></p>
          <p>{ticket.status === 'refunded' ? '已退票（原票失效）' : expired ? '已超過退票期限' : '有效票券，可申請退票'}</p>
          <button type="button" disabled={ticket.status !== 'issued' || expired} onClick={() => submitRefund(ticket.id)}>申請模擬退票</button>
        </article>;
      })}
    </>}

    {tab === 'history' && <>
      <h2>模擬退票紀錄</h2>
      {!history.length && <p className="concert-empty">此示範會員尚無退票紀錄。</p>}
      {history.map(({ refund, order }) => <article key={refund.ticketId} className="concert-panel">
        <h2>{getBookingContext(order.concertId, order.sessionId)?.concert.artist} · 退款成功</h2>
        <p>退款金額：{money(refund.amount)}</p>
        <p>原票已失效</p>
        <p>釋票狀態：{orders.some(item => item.releaseSourceId === `RELEASE-${refund.ticketId}`) ? '已重新售出' : releasePool(orders).some(item => item.id === `RELEASE-${refund.ticketId}`) ? '等待購買' : '已截止'}</p>
        <p>{new Date(refund.refundedAt).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}</p>
        <Link to={`/tickets/${encodeURIComponent(refund.ticketId)}?member=${member}`}>查看原始票券</Link>
      </article>)}
    </>}

    {tab === 'purchases' && <>
      <h2>模擬釋票購買紀錄</h2>
      {!purchases.length && <p className="concert-empty">此示範會員尚無釋票購買紀錄。</p>}
      {purchases.map(order => {
        const context = getBookingContext(order.concertId, order.sessionId);
        const ticket = tickets.find(item => item.orderId === order.id);
        return <article className="concert-panel" key={order.id}>
          <h2>{context?.concert.artist} · {context?.session.date}</h2>
          <p>{context?.venue.name} · {context?.zones.find(item => item.id === order.zoneId)?.label}</p>
          <p>原價付款成功：{money(order.total)}</p>
          <p>購買時間：{new Date(order.createdAt).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })}</p>
          <p>電子票券：{ticket?.status === 'refunded' ? '已退票（原票失效）' : '已重新發行'}</p>
          <p><Link to={`/orders/${encodeURIComponent(order.id)}?member=${member}`}>查看訂單</Link>{ticket && <> · <Link to={`/tickets/${encodeURIComponent(ticket.id)}?member=${member}`}>查看電子票券</Link></>}</p>
        </article>;
      })}
    </>}
  </section>;
}
