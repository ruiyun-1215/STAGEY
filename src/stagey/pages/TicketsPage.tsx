import { Link,useParams,useSearchParams } from 'react-router-dom';
import { useOrders } from '../concerts/orderStore';
import { listTickets } from '../concerts/ticketService';
import { getBookingContext } from '../concerts/bookingService';
import { money } from '../concerts/concertData';
import './concerts.css';
export function TicketsPage(){
 const {ticketId}=useParams();
 const [params]=useSearchParams();
 const member=params.get('member')==='DEMO-B'?'DEMO-B':'DEMO-A';
 const suffix='?member='+member;
 const tickets=listTickets(useOrders()).filter(t=>t.ownerId===member);
 const selected=tickets.find(t=>t.id===ticketId);
 if(ticketId&&!selected)return <section className="concert-page"><h1>找不到電子票券</h1><p>此票券不存在，或對應的模擬訂單已清除。</p><Link to={"/tickets"+suffix}>返回我的票券</Link></section>;
 return <section className="concert-page">
 <p className="concert-eyebrow">STAGEY LIVE SERIES · DEMO</p><h1>{selected?'電子票券詳細資訊':'我的電子票券'}</h1>
 <p className="concert-disclaimer">課堂 DEMO：票券僅供系統流程展示，不可入場、轉售或兌換；非真實票券。</p>
 <p>目前示範會員：{member}</p><p><Link to={"/orders"+suffix}>查看模擬訂單紀錄</Link>{selected&&<> · <Link to={"/tickets"+suffix}>返回我的票券</Link></>}</p>
 {!selected&&<p role="status">共 {tickets.length} 張電子票券（有效 {tickets.filter(t=>t.status==='issued').length} 張）</p>}
 {!tickets.length&&<p>尚無電子票券，完成模擬付款後即可取得。 <Link to="/concerts">探索演唱會</Link></p>}
 {(selected?[selected]:tickets).map(t=>{
 const c=getBookingContext(t.concertId,t.sessionId);
 return <article className="concert-panel" key={t.id}>
 <p className="concert-eyebrow">DEMO TICKET · {t.ordinal} · {t.ownerId}</p><h2>{c?.concert.artist} — {c?.concert.title}</h2>
 <p>{c?.session.date} · {c?.venue.name}</p><p>{c?.zones.find(z=>z.id===t.zoneId)?.label} · 一般全票</p>
 <p>票面金額：{money(t.unitPrice)}</p><p>狀態：{t.status==='refunded'?'已退票（原票失效）':'已出票（模擬）'}</p>{t.status==='issued'&&<p><Link to={"/exchange"+suffix}>前往官方退票與釋票池</Link></p>}
 <p>票券編號：<code style={{overflowWrap:'anywhere'}}>{t.id}</code></p>
 {c&&<p><Link to={"/seat-view?"+new URLSearchParams({concert:t.concertId,session:t.sessionId,venue:c.venue.id,zone:t.zoneId.slice(-1)})}>查看票券座位視角</Link></p>}
 {selected?<><p>本票券使用文字 DEMO 識別碼，尚未提供可掃描 QR Code 或驗票服務。</p><Link to={'/orders/'+encodeURIComponent(t.orderId)+suffix}>查看來源訂單</Link></>:<Link to={'/tickets/'+encodeURIComponent(t.id)+suffix}>查看票券詳細資訊 →</Link>}
 </article>;
 })}
 <p><Link to="/concerts">返回演唱會列表</Link></p></section>;
}
