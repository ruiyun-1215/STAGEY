import { useDemoMember } from '../member/demoMember';
import { useState, useRef, useEffect } from 'react';
import { Link,useParams,useSearchParams,useNavigate } from 'react-router-dom';
import { money,statusLabels } from '../concerts/concertData';
import { maxTicketsPerConcert } from '../concerts/concertDetails';
import { getBookingContext,validateSelection,mockVerify } from '../concerts/bookingService';
import type { BookingQuote,VerificationDecision } from '../concerts/bookingService';
import { createOrder, useOrders, usedCount, reservedCount, expireOrders } from '../concerts/orderStore';
import './concerts.css';

export function BookingPage(){
 const {id}=useParams();
 const [params]=useSearchParams();
 const sessionId=params.get('session')??'';
 const member=useDemoMember();
 return <BookingForm key={(id??'')+':'+sessionId+':'+member} concertId={id??''} sessionId={sessionId} member={member}/>;
}
function BookingForm({concertId,sessionId,member}:{concertId:string;sessionId:string;member:string}){
 const context=getBookingContext(concertId,sessionId);
 const orders=useOrders();
 const navigate=useNavigate();
 const requestId=useRef('');
 useEffect(()=>{const tick=()=>{try{expireOrders();}catch{/* storage failure handled when creating order */}};tick();const timer=window.setInterval(tick,1000);return()=>window.clearInterval(timer);},[]);
 const [zoneId,setZoneId]=useState('');
 const [quantity,setQuantity]=useState(1);
 const [agreed,setAgreed]=useState(false);
 const [scenario,setScenario]=useState<VerificationDecision>('allow');
 const [existing,setExisting]=useState(0);
 const [challenge,setChallenge]=useState(false);
 const [message,setMessage]=useState('');
 const [quote,setQuote]=useState<BookingQuote|null>(null);
 const reset=()=>{requestId.current='';setQuote(null);setMessage('');setChallenge(false);};
 const back='/concerts/'+encodeURIComponent(concertId)+'?session='+encodeURIComponent(sessionId);
 if(!context) return <section className="concert-page"><h1>無效的購票場次</h1><p>活動與場次必須相符。</p><Link to="/concerts">返回演唱會列表</Link></section>;
 const {concert,session,venue}=context;
 const zones=context.zones.map(z=>({...z,available:Math.max(0,z.available-reservedCount(orders,z.id))}));
 if(session.status!=='on') return <section className="concert-page"><h1>目前無法購票</h1><p>{concert.artist} · {statusLabels[session.status]}</p><Link to={back}>返回活動詳細頁</Link></section>;
 const zone=zones.find(z=>z.id===zoneId);
 const result=validateSelection({concertId,sessionId,zoneId,ticketType:'standard',quantity},existing+usedCount(orders,concertId,member));
 function verify(completed=false){
  setQuote(null);
  if(!agreed){setMessage('請先閱讀並同意模擬購票須知。');return;}
  if(!result.ok){setMessage(result.message);return;}
  if(!zone||quantity>zone.available){setMessage('模擬庫存不足。');return;}
  const response=mockVerify(scenario,completed);
  setMessage(response.message);
  setChallenge(response.decision==='challenge');
  if(response.decision==='allow')setQuote(result.quote);
 }
 return <section className="concert-page booking-page">
  <Link to={back}>← 返回活動詳細頁</Link><p className="concert-eyebrow">STAGEY LIVE SERIES</p><h1>模擬購票</h1>
  <p className="concert-disclaimer">課堂 DEMO · 不收款、不蒐集個人資料。本頁驗證與庫存為前端模擬，訂單與庫存僅在本瀏覽器模擬。</p>
  <section className="concert-panel"><h2>{concert.artist} — {concert.title}</h2><p>{session.date} · {venue.name}</p><p>每活動限購 {maxTicketsPerConcert} 張，跨場次合計。</p><p>{member} 目前有效持有或保留：{usedCount(orders,concertId,member)} 張</p><Link to="/orders">查看模擬訂單紀錄</Link></section>
  <div className="concert-detail-columns">
   <form className="concert-panel booking-form" onSubmit={e=>{e.preventDefault();verify();}}>
    <h2>1. 選擇票區及票種</h2><div role="group" aria-label="票區" className="concert-session-list">{zones.map(z=><button className="concert-session" type="button" key={z.id} disabled={!z.available} aria-pressed={zoneId===z.id} onClick={()=>{setZoneId(z.id);reset();}}><strong>{z.label}</strong><span>{money(z.price)} · 模擬可售 {z.available} 張</span></button>)}</div>
    <label>票種<select value="standard" onChange={()=>{}}><option value="standard">一般全票</option></select></label>
    <label>張數<select value={quantity} onChange={e=>{setQuantity(Number(e.target.value));reset();}}><option value={1}>1 張</option><option value={2}>2 張</option></select></label>
    <h2>2. 模擬驗證</h2>
    <label>測試情境（非真實防黃牛）<select value={scenario} onChange={e=>{setScenario(e.target.value as VerificationDecision);reset();}}><option value="allow">通過</option><option value="challenge">需要額外驗證</option><option value="deny">拒絕</option><option value="error">服務異常</option></select></label>
    <label>額外模擬持票數（不含上述既有訂單）<select value={existing} onChange={e=>{setExisting(Number(e.target.value));reset();}}>{[0,1,2].map(n=><option key={n} value={n}>{n} 張</option>)}</select></label>
    <label className="booking-agreement"><input type="checkbox" checked={agreed} onChange={e=>{setAgreed(e.target.checked);reset();}}/>我了解這是模擬購票，並同意限購規則。</label>
    <button type="submit">確認選票並驗證</button>
    {challenge&&<button type="button" onClick={()=>verify(true)}>完成額外模擬驗證</button>}
    {message&&<p role="status">{message}</p>}
   </form>
   <section className="concert-panel"><h2>3. 購票摘要</h2><p>票區：{zone?.label??'尚未選擇'}</p><p>票種：一般全票</p><p>張數：{quantity}</p><p>單價：{zone?money(zone.price):'—'}</p><p>總額：<strong>{zone?money(zone.price*quantity):'—'}</strong></p>
    {quote?<><p role="status">選票與模擬驗證完成，尚未建立訂單。</p><button type="button" onClick={()=>{try{if(!requestId.current)requestId.current='DEMO-'+crypto.randomUUID();const order=createOrder(quote,existing,requestId.current,member);navigate('/orders/'+order.id);}catch(e){setMessage(e instanceof Error?e.message:'建立訂單失敗。');}}}>建立訂單</button></>:<p>請先完成選票及驗證。</p>}
   </section>
  </div>
 </section>;
}
