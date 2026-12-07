import { useDemoMember } from '../member/demoMember';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { money, statusLabels } from '../concerts/concertData';
import { maxTicketsPerConcert } from '../concerts/concertDetails';
import { getBookingContext, mockVerify, validateSelection } from '../concerts/bookingService';
import type { BookingQuote, BookingSelection, VerificationDecision } from '../concerts/bookingService';
import { createOrder, expireOrders, reservedCount, usedCount, useOrders } from '../concerts/orderStore';
import { assessBooking, verifyBookingOtp } from '../antiScalping/antiScalpingService';
import type { AntiScalpingAssessment, AntiScalpingDecision } from '../antiScalping/antiScalpingService';
import './concerts.css';

type VerificationMode = 'backend' | 'classroom';
interface PendingOtp {
  requestId: string;
  challengeId: string;
  fingerprint: string;
}

export function BookingPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const sessionId = params.get('session') ?? '';
  const member = useDemoMember();
  return <BookingForm key={`${id ?? ''}:${sessionId}:${member}`} concertId={id ?? ''} sessionId={sessionId} member={member} />;
}

function BookingForm({ concertId, sessionId, member }: { concertId: string; sessionId: string; member: string }) {
  const context = getBookingContext(concertId, sessionId);
  const orders = useOrders();
  const navigate = useNavigate();
  const requestId = useRef('');
  const orderId = useRef('');
  const operationId = useRef(0);
  const activeOperation = useRef<number | null>(null);
  const activeController = useRef<AbortController | null>(null);
  const fingerprintRef = useRef('');
  const [zoneId, setZoneId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [agreed, setAgreed] = useState(false);
  const [mode, setMode] = useState<VerificationMode>('backend');
  const [scenario, setScenario] = useState<VerificationDecision>('allow');
  const [existing, setExisting] = useState(0);
  const [classroomChallenge, setClassroomChallenge] = useState(false);
  const [pendingOtp, setPendingOtp] = useState<PendingOtp | null>(null);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState<AntiScalpingDecision | 'ERROR' | null>(null);
  const [message, setMessage] = useState('');
  const [quote, setQuote] = useState<BookingQuote | null>(null);

  useEffect(() => {
    const tick = () => {
      try {
        expireOrders();
      } catch {
        // Storage errors are surfaced when the user creates or updates an order.
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => () => {
    operationId.current += 1;
    activeController.current?.abort();
  }, []);

  if (!context) {
    return <section className="concert-page"><h1>無效的購票場次</h1><p>活動與場次必須相符。</p><Link to="/concerts">返回演唱會列表</Link></section>;
  }

  const { concert, session, venue } = context;
  const zones = context.zones.map(zone => ({
    ...zone,
    available: Math.max(0, zone.available - reservedCount(orders, zone.id)),
  }));
  if (session.status !== 'on') {
    return <section className="concert-page"><h1>目前無法購票</h1><p>{concert.artist} · {statusLabels[session.status]}</p><Link to={`/concerts/${encodeURIComponent(concertId)}?session=${encodeURIComponent(sessionId)}`}>返回活動詳細頁</Link></section>;
  }

  const zone = zones.find(item => item.id === zoneId);
  const memberUsed = usedCount(orders, concertId, member);
  const validationExisting = mode === 'classroom' ? existing : 0;
  const selection: BookingSelection = {
    concertId,
    sessionId,
    zoneId,
    ticketType: 'standard',
    quantity,
  };
  const result = validateSelection(selection, memberUsed + validationExisting);
  const fingerprint = [
    mode, member, concertId, sessionId, zoneId, 'standard', quantity,
    validationExisting, memberUsed, zone?.available ?? -1, agreed,
    mode === 'classroom' ? scenario : '',
  ].join('\u001f');
  fingerprintRef.current = fingerprint;

  function reset() {
    operationId.current += 1;
    activeOperation.current = null;
    activeController.current?.abort();
    activeController.current = null;
    requestId.current = '';
    orderId.current = '';
    setBusy(false);
    setQuote(null);
    setMessage('');
    setDecision(null);
    setPendingOtp(null);
    setOtp('');
    setClassroomChallenge(false);
  }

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

  async function submitAssessment(completedClassroomChallenge = false) {
    if (busy || quote || pendingOtp || (classroomChallenge && !completedClassroomChallenge)) return;
    setQuote(null);
    if (!agreed) {
      setMessage('請先閱讀並同意模擬購票須知。');
      return;
    }
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    if (!zone || quantity > zone.available) {
      setMessage('模擬庫存不足。');
      return;
    }

    if (mode === 'classroom') {
      setPendingOtp(null);
      const simulation = mockVerify(scenario, completedClassroomChallenge);
      setDecision(simulation.decision === 'error' ? 'ERROR' : null);
      setMessage(`課堂情境模擬（非 AI）：${simulation.message}`);
      setClassroomChallenge(simulation.decision === 'challenge');
      if (simulation.decision === 'allow') setQuote(result.quote);
      return;
    }

    const operation = beginOperation();
    if (!operation) return;
    const submittedFingerprint = fingerprint;
    const submittedRequestId = `STAGEY-VERIFY-${crypto.randomUUID()}`;
    requestId.current = submittedRequestId;
    setPendingOtp(null);
    setOtp('');
    setMessage('正在連線 FairTicket 後端進行風險檢查…');
    try {
      const assessment: AntiScalpingAssessment = await assessBooking(
        selection, member, submittedRequestId, 'GENERAL', undefined, operation.controller.signal,
      );
      if (
        activeOperation.current !== operation.id
        || fingerprintRef.current !== submittedFingerprint
      ) return;
      setDecision(assessment.decision);
      setMessage(assessment.message);
      if (assessment.decision === 'LOW') {
        setQuote(result.quote);
      } else if (assessment.decision === 'MEDIUM' && assessment.challengeId) {
        setPendingOtp({
          requestId: submittedRequestId,
          challengeId: assessment.challengeId,
          fingerprint: submittedFingerprint,
        });
      }
    } catch (error) {
      if (
        activeOperation.current === operation.id
        && fingerprintRef.current === submittedFingerprint
      ) {
        setDecision('ERROR');
        setMessage(error instanceof Error ? error.message : 'FairTicket 風險檢查失敗，未放行購票。');
      }
    } finally {
      finishOperation(operation.id);
    }
  }

  async function submitOtp() {
    const pending = pendingOtp;
    if (!pending || pending.fingerprint !== fingerprintRef.current) {
      reset();
      setMessage('選票資料已變更，請重新進行後端風險檢查。');
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setMessage('請輸入六位數驗證碼。');
      return;
    }
    if (!result.ok) {
      reset();
      setMessage(result.message);
      return;
    }

    const operation = beginOperation();
    if (!operation) return;
    const submittedFingerprint = fingerprint;
    setMessage('正在向 FairTicket 後端驗證 OTP…');
    try {
      const verification = await verifyBookingOtp(
        selection, member, pending.requestId, pending.challengeId, otp,
        'GENERAL', undefined, operation.controller.signal,
      );
      if (
        activeOperation.current !== operation.id
        || fingerprintRef.current !== submittedFingerprint
      ) return;
      if (!verification.success) {
        setMessage(verification.message);
        return;
      }
      setPendingOtp(null);
      setOtp('');
      setMessage(`${verification.message} 尚未建立訂單或付款。`);
      setQuote(result.quote);
    } catch (error) {
      if (
        activeOperation.current === operation.id
        && fingerprintRef.current === submittedFingerprint
      ) {
        setDecision('ERROR');
        setMessage(error instanceof Error ? error.message : 'OTP 驗證失敗，未放行購票。');
      }
    } finally {
      finishOperation(operation.id);
    }
  }

  const back = `/concerts/${encodeURIComponent(concertId)}?session=${encodeURIComponent(sessionId)}`;
  const messageRole = decision === 'HIGH' || decision === 'IDENTITY_REJECTED' || decision === 'ERROR' ? 'alert' : 'status';

  return <section className="concert-page booking-page">
    <Link to={back}>← 返回活動詳細頁</Link>
    <p className="concert-eyebrow">STAGEY LIVE SERIES</p>
    <h1>模擬購票</h1>
    <p className="concert-disclaimer">課堂 DEMO · 不收款、不蒐集真實個人資料。後端只使用固定示範身分，並非真實登入或實名認證。訂單與庫存仍只在本瀏覽器模擬。</p>
    <section className="concert-panel">
      <h2>{concert.artist} — {concert.title}</h2>
      <p>{session.date} · {venue.name}</p>
      <p>每活動限購 {maxTicketsPerConcert} 張，跨場次合計。</p>
      <p>{member} 目前有效持有或保留：{memberUsed} 張</p>
      <Link to="/orders">查看模擬訂單紀錄</Link>
    </section>
    <div className="concert-detail-columns">
      <form className="concert-panel booking-form" onSubmit={event => { event.preventDefault(); void submitAssessment(); }}>
        <h2>1. 選擇票區及票種</h2>
        <div role="group" aria-label="票區" className="concert-session-list">
          {zones.map(item => <button
            className="concert-session"
            type="button"
            key={item.id}
            disabled={!item.available}
            aria-pressed={zoneId === item.id}
            onClick={() => { reset(); setZoneId(item.id); }}
          >
            <strong>{item.label}</strong><span>{money(item.price)} · 模擬可售 {item.available} 張</span>
          </button>)}
        </div>
        <label>票種<select value="standard" onChange={() => reset()}><option value="standard">一般全票</option></select></label>
        <label>張數<select value={quantity} onChange={event => { reset(); setQuantity(Number(event.target.value)); }}><option value={1}>1 張</option><option value={2}>2 張</option></select></label>
        <h2>2. 防黃牛驗證</h2>
        <label>驗證模式
          <select value={mode} onChange={event => { reset(); setMode(event.target.value as VerificationMode); }}>
            <option value="backend">FairTicket AI 後端（預設；離線不放行）</option>
            <option value="classroom">課堂情境模擬（非 AI、非後端）</option>
          </select>
        </label>
        {mode === 'backend' ? <p className="concert-disclaimer">實際使用 FairTicket V3 後端風險判定；MEDIUM 需輸入後端 Terminal 顯示的 OTP。後端檢查通過不代表訂單或付款成功。</p> : <>
          <label>課堂情境（明確非 AI）<select value={scenario} onChange={event => { reset(); setScenario(event.target.value as VerificationDecision); }}><option value="allow">模擬通過</option><option value="challenge">模擬額外驗證</option><option value="deny">模擬拒絕</option><option value="error">模擬服務異常</option></select></label>
          <label>課堂模擬持票數（不含上述既有訂單）<select value={existing} onChange={event => { reset(); setExisting(Number(event.target.value)); }}>{[0, 1, 2].map(count => <option key={count} value={count}>{count} 張</option>)}</select></label>
        </>}
        <label className="booking-agreement"><input type="checkbox" checked={agreed} onChange={event => { reset(); setAgreed(event.target.checked); }} />我了解這是模擬購票，並同意限購規則。</label>
        <button type="submit" disabled={busy || Boolean(quote) || Boolean(pendingOtp) || classroomChallenge}> {busy ? '後端驗證中…' : '確認選票並驗證'}</button>
        {classroomChallenge && mode === 'classroom' && <button type="button" onClick={() => void submitAssessment(true)}>完成課堂模擬驗證</button>}
        {pendingOtp && pendingOtp.fingerprint === fingerprint && <div className="concert-panel">
          <label>FairTicket OTP（60 秒有效；測試碼見相容後端 Terminal）
            <input value={otp} inputMode="numeric" autoComplete="one-time-code" maxLength={6} onChange={event => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} />
          </label>
          <button type="button" disabled={busy} onClick={() => void submitOtp()}>{busy ? 'OTP 驗證中…' : '確認 OTP'}</button>
          <button type="button" disabled={busy} onClick={reset}>取消並重新檢查</button>
        </div>}
        {message && <p role={messageRole}>{message}</p>}
      </form>
      <section className="concert-panel">
        <h2>3. 購票摘要</h2>
        <p>票區：{zone?.label ?? '尚未選擇'}</p>
        <p>票種：一般全票</p>
        <p>張數：{quantity}</p>
        <p>單價：{zone ? money(zone.price) : '—'}</p>
        <p>總額：<strong>{zone ? money(zone.price * quantity) : '—'}</strong></p>
        {quote ? <>
          <p role="status">風險驗證完成，尚未建立訂單或付款。</p>
          <button type="button" disabled={busy} onClick={() => {
            try {
              if (!orderId.current) orderId.current = `DEMO-${crypto.randomUUID()}`;
              const order = createOrder(quote, validationExisting, orderId.current, member);
              navigate(`/orders/${order.id}`);
            } catch (error) {
              setMessage(error instanceof Error ? error.message : '建立訂單失敗。');
            }
          }}>建立訂單</button>
        </> : <p>請先完成選票及風險驗證。</p>}
      </section>
    </div>
  </section>;
}
