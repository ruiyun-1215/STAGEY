import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { money, regionLabels, sessions, statusLabels, venues } from '../concerts/concertData';
import type { Concert } from '../concerts/concertData';
import { getConcert, listConcerts } from '../concerts/concertService';
import { descriptions, venueNotes, getTicketZones, saleMessages, maxTicketsPerConcert } from '../concerts/concertDetails';
import { useOrders, reservedCount } from '../concerts/orderStore';
import './concerts.css';

function Poster({concert}: {concert: Concert}) {
 return <div className="concert-poster" style={{background: `linear-gradient(125deg,${concert.colors[0]},${concert.colors[1]})`}}>
  <span className="concert-poster-series">STAGEY LIVE SERIES</span><div><strong>{concert.artist}</strong><span>{concert.title}</span></div><small>DEMO / LIVE MUSIC</small>
 </div>;
}

const months = [...new Set(sessions.map(s=>s.date.slice(0,7)))].sort();
function valid(value: string | null, allowed: string[], fallback='all') { return value && allowed.includes(value) ? value : fallback; }

export function ConcertsPage() {
 const [params,setParams] = useSearchParams();
 const filters = {
  region:valid(params.get('region'),['western','asian']), keyword:params.get('q')??'',
  venue:valid(params.get('venue'),venues.map(v=>v.id)), month:valid(params.get('month'),months),
  status:valid(params.get('status'),Object.keys(statusLabels)), sort:valid(params.get('sort'),['price','date'],'date')
 };
 const update = (key:string,value:string) => setParams(previous => {
  const next=new URLSearchParams(previous);
  if (!value || value==='all' || (key==='sort' && value==='date')) next.delete(key); else next.set(key,value);
  return next;
 },{replace:key==='q'});
 const [draft,setDraft]=useState(filters.keyword);
 const composing=useRef(false);
 useEffect(()=>{if(!composing.current)setDraft(filters.keyword);},[filters.keyword]);
 const results = listConcerts(filters);
 return <section className="concert-page">
  <p className="concert-eyebrow">YOUR NEXT STAGE STARTS HERE.</p><h1>Concerts</h1><p>探索你的下一場演唱會</p><Link to="/orders">查看模擬訂單紀錄</Link> · <Link to="/tickets">我的電子票券</Link>
  <p className="concert-disclaimer">課堂 DEMO：以下藝人、演出、日期、票價與海報為虛構測試資料，非實際售票。</p>
  <div className="concert-filters">
   <div className="concert-tabs" role="group" aria-label="演唱會分類">
    {([['all','全部'],['western','歐美演唱會'],['asian','日韓演唱會']]).map(([value,label])=><button key={value} type="button" aria-pressed={filters.region===value} onClick={()=>update('region',value)}>{label}</button>)}
   </div>
   <label className="concert-search">搜尋活動<input type="search" value={draft} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={e=>{composing.current=false;const value=e.currentTarget.value;setDraft(value);update('q',value);}} onChange={e=>{const value=e.currentTarget.value;setDraft(value);if(!composing.current)update('q',value);}} placeholder="搜尋藝人、演唱會或場館"/></label>
   <div className="concert-filter-grid">
    <label>場館<select value={filters.venue} onChange={e=>update('venue',e.target.value)}><option value="all">全部場館</option>{venues.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
    <label>日期<select value={filters.month} onChange={e=>update('month',e.target.value)}><option value="all">全部月份</option>{months.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
    <label>售票狀態<select value={filters.status} onChange={e=>update('status',e.target.value)}><option value="all">全部狀態</option>{Object.entries(statusLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label>排序<select value={filters.sort} onChange={e=>update('sort',e.target.value)}><option value="date">演出日期</option><option value="price">最低票價</option></select></label>
   </div>
  </div>
  <div className="concert-results"><span role="status">共 {results.length} 場次</span><button type="button" onClick={()=>{composing.current=false;setDraft('');setParams({});}}>清除篩選</button></div>
  {results.length===0?<div className="concert-empty"><h2>找不到符合條件的演唱會</h2><p>請調整搜尋條件或清除篩選。</p></div>:<div className="concert-grid">
   {results.map(({concert,session,venue})=><article className="concert-card" key={session.id}>
    <Link className="concert-card-link" to={`/concerts/${concert.id}?session=${session.id}`} state={{listSearch:params.toString()}}>
     <Poster concert={concert}/><div className="concert-card-body"><div className="concert-meta"><span>{regionLabels[concert.region]}</span><span data-status={session.status}>{statusLabels[session.status]}</span></div>
      <h2>{concert.artist}</h2><p>{concert.title}</p><p><time dateTime={session.date}>{session.date}</time> · {venue.name}</p><strong>{money(session.minPrice)} 起</strong><span className="concert-more">查看活動資訊 →</span>
     </div>
    </Link>
   </article>)}
  </div>}
 </section>;
}

export function ConcertDetailPage() {
 const orders=useOrders();
 const {id}=useParams();
 const [params,setParams]=useSearchParams();
 const location=useLocation();
 const detail=getConcert(id??'');
 if (!detail) return <section className="concert-page"><h1>找不到活動</h1><Link to="/concerts">返回演唱會列表</Link></section>;
 const requested=params.get('session');
 const selected=detail.sessions.find(s=>s.id===requested) ?? detail.sessions[0];
 const venue=venues.find(v=>v.id===selected?.venueId);
 const listSearch=typeof location.state?.listSearch==='string' ? location.state.listSearch : 'region='+detail.concert.region;
 const back='/concerts'+(listSearch?'?'+listSearch:'');
 if (!selected || !venue) return <section className="concert-page"><h1>場次資訊暫不可用</h1><Link to={back}>返回活動列表</Link></section>;
 const zones=getTicketZones(selected).map(z=>({...z,available:Math.max(0,z.available-reservedCount(orders,z.id))}));
 const changeSession=(sessionId:string)=>setParams(previous=>{const next=new URLSearchParams(previous);next.set('session',sessionId);return next;},{state:location.state});
 return <section className="concert-page concert-detail">
  <Link to={back}>← 返回演唱會列表</Link>
  <p className="concert-eyebrow">STAGEY LIVE SERIES · {regionLabels[detail.concert.region]}</p>
  <div className="concert-detail-hero"><Poster concert={detail.concert}/><div><h1>{detail.concert.artist}</h1><h2>{detail.concert.title}</h2><p>{descriptions[detail.concert.id]}</p><p>{venue.name} · {selected.date}</p><strong>{money(selected.minPrice)} 起</strong></div></div>
  <p className="concert-disclaimer">課堂 DEMO：演出、場次、票區、庫存及票價皆為模擬資料，非真實活動或場館座位圖。</p>
  <h2>選擇演出場次</h2>
  {requested && !detail.sessions.some(s=>s.id===requested) && <p role="status">指定場次不存在，已顯示此活動的第一場。</p>}
  <div className="concert-session-list" role="group" aria-label="演出場次">{detail.sessions.map(s=><button type="button" key={s.id} className="concert-session" aria-pressed={s.id===selected.id} onClick={()=>changeSession(s.id)}><strong>{s.date} · {venues.find(v=>v.id===s.venueId)?.name}</strong><span>{statusLabels[s.status]} · {money(s.minPrice)} 起</span></button>)}</div>
  <div className="concert-detail-columns">
   <section className="concert-panel"><h2>場館及票區示意</h2><p>{venue.name}</p><p>{venueNotes[venue.id]}</p><div className="concert-zone-map" aria-label="示意票區，非實際座位圖"><div>STAGE 舞台</div>{zones.map(z=><div key={z.id}>{z.label}</div>)}</div><Link to={'/seat-view?'+new URLSearchParams({concert:selected.concertId,session:selected.id,venue:venue.id})}>查看座位視角 →</Link></section>
   <section className="concert-panel"><h2>票價資訊</h2><div className="concert-price-list">{zones.map(z=><div key={z.id}><strong>{z.label}</strong><span>{money(z.price)}</span><small>{selected.status==='on'?(z.available>0?'模擬可售 '+z.available+' 張':'已售完'):statusLabels[selected.status]}</small></div>)}</div><p>每人每活動最多 {maxTicketsPerConcert} 張（模擬規則）。</p></section>
  </div>
  <section className="concert-panel"><h2>購票須知</h2><ul><li>本系統為課堂展示，不收取真實款項或信用卡資料。</li><li>每活動限購 {maxTicketsPerConcert} 張，跨場次合計；模擬訂單建立時再次驗證庫存與限購。</li><li>票區示意不代表真實座位配置，實際場館資訊以官方公告為準。</li><li>官方讓票及退票須符合活動資格與規則，相關流程將於後續版本提供。</li></ul></section>
  <section className="concert-panel concert-purchase" aria-label="購票狀態"><div><strong>{statusLabels[selected.status]}</strong><p role="status">{saleMessages[selected.status]}</p></div>{selected.status==='on'?<Link className="booking-start" to={`/concerts/${detail.concert.id}/booking?session=${selected.id}`}>開始模擬購票 →</Link>:<button type="button" disabled>{statusLabels[selected.status]}</button>}</section>
 </section>;
}
