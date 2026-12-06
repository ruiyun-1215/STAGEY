import { useEffect, useState } from 'react';
import { Link,useSearchParams } from 'react-router-dom';
import { useOrders,refundDemoTicket,purchaseRelease,usedCount } from '../concerts/orderStore';
import { listTickets } from '../concerts/ticketService';
import { getBookingContext } from '../concerts/bookingService';
import { money,venues } from '../concerts/concertData';
import { releasePool } from '../exchange/exchangeService';
import { DEMO_OWNER_ID,DEMO_OTHER_ID,refundDeadline } from '../exchange/exchangeRules';
import './concerts.css';
export function TicketExchangePage(){
 const orders=useOrders();
 const [params,setParams]=useSearchParams();
 const view=params.get('view');
 const tab=view==='refund'||view==='history'||view==='purchases'?view:'pool';
 const setTab=(value:'pool'|'refund'|'history'|'purchases')=>{const next=new URLSearchParams(params);if(value==='pool')next.delete('view');else next.set('view',value);setParams(next);};
 const member=params.get('member')===DEMO_OTHER_ID?DEMO_OTHER_ID:DEMO_OWNER_ID;
 const setMember=(id:string)=>{const next=new URLSearchParams(params);next.set('member',id);setParams(next,{replace:true});};
 const [verified,setVerified]=useState(false);
 const [payment,setPayment]=useState('success');
 const [query,setQuery]=useState('');
 const [venue,setVenue]=useState('');
 const [sort,setSort]=useState('new');
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 useEffect(()=>{setVerified(false);setPayment('success');setMessage('');setError('');},[member]);
 const tickets=listTickets(orders).filter(t=>t.ownerId===member);
 const pool=releasePool(orders).filter(p=>(!venue||p.ticket.venueId===venue)&&[p.context.concert.artist,p.context.concert.title,p.context.venue.name,p.context.session.date].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>sort==='low'?a.ticket.unitPrice-b.ticket.unitPrice:sort==='high'?b.ticket.unitPrice-a.ticket.unitPrice:sort==='date'?a.context.session.date.localeCompare(b.context.session.date):b.refund.refundedAt-a.refund.refundedAt);
 const purchases=orders.filter(o=>o.releaseSourceId&&o.status==='paid'&&(o.ownerId??DEMO_OWNER_ID)===member).sort((a,b)=>b.createdAt-a.createdAt);
 const history=orders.flatMap(o=>(o.refunds??[]).filter(r=>r.ownerId===member).map(r=>({r,o}))).sort((a,b)=>b.r.refundedAt-a.r.refundedAt);
 function submit(id:string){
  setError('');setMessage('');
  if(!window.confirm('確認模擬退票？原票將失效，並以原價加入官方釋票池。'))return;
  try{const refund=refundDemoTicket(id,member);setMessage('模擬退票成功，退款 '+money(refund.amount)+'，原票已失效並上架釋票池。');}catch(e){setError(e instanceof Error?e.message:'退票失敗。');}
 }
 return <section className="concert-page">
 <p className="concert-eyebrow">STAGEY LIVE SERIES · DEMO</p><h1>Ticket Exchange</h1><p>官方退票與即時釋票池</p>
 <p className="concert-disclaimer">課堂 DEMO：非官方售票服務、無真實金流。示範會員非真實登入；一般購票預設會員 A，釋票購買依本頁選擇會員。V0.5-C 提供退票及釋票購買紀錄。</p>
 <div className="concert-panel"><label>目前示範會員<select value={member} onChange={e=>{setMember(e.target.value);setVerified(false);setMessage('');setError('');}}><option value={DEMO_OWNER_ID}>會員 A（既有購票會員）</option><option value={DEMO_OTHER_ID}>會員 B（其他會員）</option></select></label><p><Link to={"/account?member="+member}>返回會員中心</Link> · <Link to={"/tickets?member="+member}>我的電子票券</Link> · <Link to={"/orders?member="+member}>模擬訂單紀錄</Link></p></div>
 <div className="concert-tabs">{(['pool','refund','history','purchases'] as const).map((t,i)=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>{setTab(t);setMessage('');setError('');}}>{['官方釋票池','申請退票','退票紀錄','釋票購買紀錄'][i]}</button>)}</div>
 {message&&<p role="status" className="concert-disclaimer">{message}</p>}{error&&<p role="alert" className="concert-disclaimer">{error}</p>}
 {tab==='pool'&&<><div className="concert-panel"><label className="booking-agreement"><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)}/> 已完成模擬實名驗證</label><label>模擬付款結果<select value={payment} onChange={e=>setPayment(e.target.value)}><option value="success">成功</option><option value="failure">失敗</option></select></label></div><div className="concert-filters"><label>搜尋釋票<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="藝人、活動、場館或日期"/></label><div className="concert-filter-grid"><label>場館<select value={venue} onChange={e=>setVenue(e.target.value)}><option value="">全部場館</option>{venues.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label><label>排序<select value={sort} onChange={e=>setSort(e.target.value)}><option value="new">最新釋票</option><option value="low">價格由低至高</option><option value="high">價格由高至低</option><option value="date">演出日期</option></select></label></div><button type="button" onClick={()=>{setQuery('');setVenue('');setSort('new');}}>清除篩選</button></div><p role="status">共 {pool.length} 張可購釋票</p>{!pool.length&&<p className="concert-empty">目前沒有符合條件的釋票。</p>}<div className="concert-grid">{pool.map(p=><article key={p.id} className="concert-panel"><h2>{p.context.concert.artist} — {p.context.concert.title}</h2><p>{p.context.session.date} · {p.context.venue.name}</p><p>{p.context.zones.find(z=>z.id===p.ticket.zoneId)?.label} · 一般全票 · 1 張</p><p>原價：{money(p.ticket.unitPrice)}</p><p>狀態：可購釋票</p><p>有效持有及保留票券：{usedCount(orders,p.ticket.concertId,member)} / 2</p><p>{!verified?'尚未通過模擬實名驗證':usedCount(orders,p.ticket.concertId,member)>=2?'已達限購上限':'符合購買資格'}</p><button disabled={!verified||usedCount(orders,p.ticket.concertId,member)>=2} type="button" onClick={()=>{setMessage('');setError('');if(!window.confirm('確認以原價 '+money(p.ticket.unitPrice)+' 模擬購買？'))return;try{const o=purchaseRelease(p.id,member,verified,payment==='success');setMessage('模擬付款成功，新票券：'+o.id+'-T01');setTab('purchases');}catch(e){setError(e instanceof Error?e.message:'購買失敗。');}}}>模擬購買</button></article>)}</div></>}
 {tab==='refund'&&<><p>示範規則：僅限本人有效票券；演出當日臺灣時間 00:00 截止；模擬全額退款，原票立即失效。非實際主辦方規則。</p>{!tickets.length&&<p className="concert-empty">此示範會員尚無票券。</p>}{tickets.map(t=>{const c=getBookingContext(t.concertId,t.sessionId);const expired=!c||c.session.status==='ended'||Date.now()>=refundDeadline(c.session.date);return <article key={t.id} className="concert-panel"><h2>{c?.concert.artist} · {c?.session.date}</h2><p>{c?.venue.name} · {c?.zones.find(z=>z.id===t.zoneId)?.label} · {money(t.unitPrice)}</p><p>票券編號：<code style={{overflowWrap:'anywhere'}}>{t.id}</code></p><p>{t.status==='refunded'?'已退票（原票失效）':expired?'已超過退票期限':'有效票券，可申請退票'}</p><button type="button" disabled={t.status!=='issued'||expired} onClick={()=>submit(t.id)}>申請模擬退票</button></article>})}</>}
 {tab==='history'&&<><h2>模擬退票紀錄</h2>{!history.length&&<p className="concert-empty">此會員尚無退票紀錄。</p>}{history.map(({r,o})=><article key={r.ticketId} className="concert-panel"><h2>{getBookingContext(o.concertId,o.sessionId)?.concert.artist} · 退款成功</h2><p>退款金額：{money(r.amount)}</p><p>原票已失效</p><p>釋票狀態：{orders.some(x=>x.releaseSourceId==='RELEASE-'+r.ticketId)?'已重新售出':releasePool(orders).some(x=>x.id==='RELEASE-'+r.ticketId)?'等待購買':'已截止'}</p><p>{new Date(r.refundedAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})}</p><Link to={'/tickets/'+encodeURIComponent(r.ticketId)+'?member='+member}>查看原始票券</Link></article>)}</>}
 {tab==='purchases'&&<><h2>模擬釋票購買紀錄</h2>{!purchases.length&&<p className="concert-empty">此會員尚無釋票購買紀錄。</p>}{purchases.map(o=>{const c=getBookingContext(o.concertId,o.sessionId);const t=tickets.find(t=>t.orderId===o.id);return <article className="concert-panel" key={o.id}><h2>{c?.concert.artist} · {c?.session.date}</h2><p>{c?.venue.name} · {c?.zones.find(z=>z.id===o.zoneId)?.label}</p><p>原價付款成功：{money(o.total)}</p><p>購買時間：{new Date(o.createdAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})}</p><p>電子票券：{t?.status==='refunded'?'已退票（原票失效）':'已重新發行'}</p><p><Link to={'/orders/'+encodeURIComponent(o.id)+'?member='+member}>查看訂單</Link>{t&&<> · <Link to={'/tickets/'+encodeURIComponent(t.id)+'?member='+member}>查看電子票券</Link></>}</p></article>})}</>}
 </section>;
}
