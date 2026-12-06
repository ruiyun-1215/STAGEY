import { useEffect,useState } from 'react';
import { Link,useParams,useSearchParams } from 'react-router-dom';
import { money } from '../concerts/concertData';
import { getBookingContext } from '../concerts/bookingService';
import { actOnOrder,expireOrders,useOrders,resetDemoOrders } from '../concerts/orderStore';
import { ticketsForOrder } from '../concerts/ticketService';
import './concerts.css';
const labels={pending:'待付款',paid:'付款成功',cancelled:'已取消',expired:'已逾時'};
export function OrderPage(){
 const {orderId}=useParams();
 const allOrders=useOrders();
 const [params]=useSearchParams();
 const member=params.get('member')==='DEMO-B'?'DEMO-B':'DEMO-A';
 const suffix='?member='+member;
 const orders=allOrders.filter(o=>(o.ownerId??'DEMO-A')===member);
 const [now,setNow]=useState(Date.now);
 const [error,setError]=useState('');
 useEffect(()=>{const tick=()=>{setNow(Date.now());try{expireOrders();}catch{setError('無法儲存訂單狀態，請確認瀏覽器儲存空間。');}};tick();const timer=window.setInterval(tick,1000);return()=>window.clearInterval(timer);},[]);
 const order=orders.find(o=>o.id===orderId);
 if(!orderId)return <section className="concert-page"><h1>模擬訂單紀錄</h1><p className="concert-disclaimer">此瀏覽器的課堂測試訂單，非真實交易。</p><p>目前示範會員：{member}</p><p><Link to={"/account"+suffix}>返回會員中心</Link> · <Link to={"/tickets"+suffix}>我的電子票券</Link></p>{orders.length===0&&<p>尚無訂單。</p>}{[...orders].sort((a,b)=>b.createdAt-a.createdAt).map(o=><section className="concert-panel" key={o.id}><h2>{getBookingContext(o.concertId,o.sessionId)?.concert.artist??o.concertId}</h2><p>{getBookingContext(o.concertId,o.sessionId)?.session.date}</p><Link to={'/orders/'+encodeURIComponent(o.id)+suffix}>{o.id}</Link><p>{o.releaseSourceId?'官方釋票購買 · ':'一般購票 · '}{labels[o.status]} · {money(o.total)} · {o.quantity} 張</p></section>)}<button type="button" onClick={()=>{if(window.confirm('清除本瀏覽器所有會員的模擬訂單、退票、釋票及對應電子票券？'))try{resetDemoOrders();setError('');}catch{setError('清除失敗。');}}}>清除所有 DEMO 訂單</button>{error&&<p role="alert">{error}</p>}<p><Link to="/concerts">返回演唱會列表</Link></p></section>;
 if(!order)return <section className="concert-page"><h1>找不到訂單</h1><Link to={"/orders"+suffix}>查看模擬訂單紀錄</Link></section>;
 const context=getBookingContext(order.concertId,order.sessionId);
 const remaining=Math.max(0,Math.ceil((order.expiresAt-now)/1000));
 const status=order.status==='pending'&&remaining===0?'expired':order.status;
 const act=(action:'success'|'failure'|'cancel')=>{try{actOnOrder(order.id,action);setError('');}catch(e){setError(e instanceof Error?e.message:'操作失敗。');}};
 return <section className="concert-page"><Link to={"/orders"+suffix}>← 模擬訂單紀錄</Link> · <Link to={"/account"+suffix}>返回會員中心</Link><h1>模擬訂單與付款</h1><p className="concert-disclaimer">課堂 DEMO · 無真實金流、無信用卡資料；訂單僅儲存在本瀏覽器。</p><section className="concert-panel"><h2 role="status">{labels[status]}</h2><p>訂單來源：{order.releaseSourceId?'官方釋票購買':'一般購票'}</p><p>訂單編號：{order.id}</p><p>{context?.concert.artist} · {context?.session.date} · {context?.venue.name}</p><p>{context?.zones.find(z=>z.id===order.zoneId)?.label} · 一般全票 · {order.quantity} 張</p><p>單價：{money(order.unitPrice)}</p><p>總額：<strong>{money(order.total)}</strong></p>{status==='pending'&&<p>付款剩餘時間：{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</p>}{order.lastPayment==='failed'&&status==='pending'&&<p role="alert">模擬付款失敗，期限內可重試。</p>}<p>付款嘗試次數：{order.paymentAttempts}</p>{status==='pending'&&<div className="concert-tabs"><button type="button" onClick={()=>act('success')}>模擬付款成功</button><button type="button" onClick={()=>act('failure')}>模擬付款失敗</button><button type="button" onClick={()=>act('cancel')}>取消訂單</button></div>}{status==='paid'&&<><p role="status">付款完成，原始購買 {order.quantity} 張模擬電子票券；目前有效 {ticketsForOrder(order).filter(t=>t.status==='issued').length} 張。</p>{ticketsForOrder(order).map(t=><p key={t.id}><Link to={'/tickets/'+encodeURIComponent(t.id)+'?member='+t.ownerId}>查看第 {t.ordinal} 張電子票券</Link></p>)}<Link to={"/tickets"+suffix}>查看我的全部票券</Link></>}{(status==='cancelled'||status==='expired')&&<p>模擬庫存已釋放。</p>}{error&&<p role="alert">{error}</p>}</section><Link to={'/concerts/'+order.concertId+'?session='+order.sessionId}>返回活動詳細頁</Link></section>;
}
