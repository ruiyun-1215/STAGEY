import { Link, useParams, useSearchParams } from 'react-router-dom';
import { money, regionLabels, sessions, statusLabels, venues } from '../concerts/concertData';
import type { Concert } from '../concerts/concertData';
import { getConcert, listConcerts } from '../concerts/concertService';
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
 const results = listConcerts(filters);
 return <section className="concert-page">
  <p className="concert-eyebrow">YOUR NEXT STAGE STARTS HERE.</p><h1>Concerts</h1><p>探索你的下一場演唱會</p>
  <p className="concert-disclaimer">課堂 DEMO：以下藝人、演出、日期、票價與海報為虛構測試資料，非實際售票。</p>
  <div className="concert-filters">
   <div className="concert-tabs" role="group" aria-label="演唱會分類">
    {([['all','全部'],['western','歐美演唱會'],['asian','日韓演唱會']]).map(([value,label])=><button key={value} type="button" aria-pressed={filters.region===value} onClick={()=>update('region',value)}>{label}</button>)}
   </div>
   <label className="concert-search">搜尋活動<input type="search" value={filters.keyword} onChange={e=>update('q',e.target.value)} placeholder="搜尋藝人、演唱會或場館"/></label>
   <div className="concert-filter-grid">
    <label>場館<select value={filters.venue} onChange={e=>update('venue',e.target.value)}><option value="all">全部場館</option>{venues.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
    <label>日期<select value={filters.month} onChange={e=>update('month',e.target.value)}><option value="all">全部月份</option>{months.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
    <label>售票狀態<select value={filters.status} onChange={e=>update('status',e.target.value)}><option value="all">全部狀態</option>{Object.entries(statusLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label>排序<select value={filters.sort} onChange={e=>update('sort',e.target.value)}><option value="date">演出日期</option><option value="price">最低票價</option></select></label>
   </div>
  </div>
  <div className="concert-results"><span role="status">共 {results.length} 場次</span><button type="button" onClick={()=>setParams({})}>清除篩選</button></div>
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
 const {id}=useParams();
 const [params]=useSearchParams();
 const detail=getConcert(id??'');
 if (!detail) return <section className="concert-page"><h1>找不到活動</h1><Link to="/concerts">返回演唱會列表</Link></section>;
 const selected=detail.sessions.find(s=>s.id===params.get('session'));
 return <section className="concert-page"><Link to={`/concerts?region=${detail.concert.region}`}>← 返回演唱會列表</Link><p className="concert-eyebrow">STAGEY LIVE SERIES</p><h1>{detail.concert.artist}</h1><p>{detail.concert.title}</p><Poster concert={detail.concert}/><p className="concert-disclaimer">虛構活動，完整詳情及模擬購票將於後續版本開放。</p><h2>演出場次</h2>{detail.sessions.map(s=><div key={s.id} className="concert-session" data-selected={s.id===selected?.id}><strong>{s.date} · {venues.find(v=>v.id===s.venueId)?.name}</strong><span>{statusLabels[s.status]} · {money(s.minPrice)} 起</span></div>)}<p><button type="button" disabled>購票功能尚未開放</button></p></section>;
}
