import { useDemoMember } from '../member/demoMember';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { concerts, sessions, venues, money, statusLabels } from '../concerts/concertData';
import { getTicketZones, venueNotes } from '../concerts/concertDetails';
import { useOrders, reservedCount } from '../concerts/orderStore';
import { layouts, resolveSeatContext, seatZones } from '../seats/seatData';
import SeatPhotos from '../seats/SeatPhotos';
import './concerts.css';
import './seatView.css';

const ArenaPreview = lazy(() => import('../seats/ArenaPreview'));

export function SeatViewPage(){
 const [params,setParams]=useSearchParams();
 const member=useDemoMember();
 const orders=useOrders();
 const [show3D,setShow3D]=useState(false);
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(timer);},[]);
 const {venue,session,concert,zone,invalid,invalidZone}=resolveSeatContext(params);
 const layout=layouts[venue.id];
 const options=sessions.filter(s=>s.venueId===venue.id);
 const ticketZone=session?getTicketZones(session).find(z=>z.id===session.id+'-'+zone.id):undefined;
 const available=ticketZone?Math.max(0,ticketZone.available-reservedCount(orders.filter(o=>o.status!=='pending'||o.expiresAt>now),ticketZone.id)):0;
 function selectVenue(id:string){setParams({venue:id,zone:'A',member});}
 function selectSession(id:string){const s=options.find(x=>x.id===id);setParams(s?{venue:venue.id,session:s.id,concert:s.concertId,zone:zone.id,member}:{venue:venue.id,zone:zone.id,member});}
 function selectZone(id:string){setParams(previous=>{const next=new URLSearchParams(previous);next.set('zone',id);return next;});}
 return <section className="concert-page seat-page">
 <p className="concert-eyebrow">YOUR NEXT STAGE STARTS HERE.</p><h1>Seat View</h1><p>探索你的觀演視角</p>
 <p className="concert-disclaimer">課堂 DEMO · 場館形狀、票區與視野敘述均為示意，非官方座位圖。尚不代表實際樓層、座號或遮擋情況。</p>
 {(invalid||invalidZone)&&<p role="status">指定場次、場館或票區不相符；已安全顯示有效場館或預設票區。請重新選擇場次以取得票價。</p>}
 <p><Link to={"/account?member="+member+"&view=photos"}>返回我的座位照片</Link></p>
 <div className="concert-panel seat-filters">
 <label>場館<select value={venue.id} onChange={e=>selectVenue(e.target.value)}>{venues.map(v=><option value={v.id} key={v.id}>{v.name}</option>)}</select></label>
 <label>演出場次<select value={session?.id??''} onChange={e=>selectSession(e.target.value)}><option value="">僅瀏覽場館</option>{options.map(s=><option key={s.id} value={s.id}>{concerts.find(c=>c.id===s.concertId)?.artist} · {s.date} · {statusLabels[s.status]}</option>)}</select></label>
 </div>
 <div className="concert-detail-columns">
 <section className="concert-panel"><h2>{venue.name} · 票區示意</h2><p>{venueNotes[venue.id]}</p>
 <svg className="seat-map" viewBox="0 0 360 310" role="group" aria-label="示意座位圖，可選擇 A B C 區">
 <path className="seat-outline" d={layout.outline}/>
 <rect x="110" y="32" width="140" height="40" rx="8" fill="#145a83"/><text x="180" y="57" textAnchor="middle" fill="white" fontSize="15">STAGE 舞台</text>
 {seatZones.map((z,i)=><g key={z.id} role="button" tabIndex={0} aria-label={z.id+' 區 '+z.label} aria-pressed={zone.id===z.id} onClick={()=>selectZone(z.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectZone(z.id);}}}><path d={layout.blocks[i]} fill={z.color} stroke={zone.id===z.id?'#145a83':'transparent'} strokeWidth="4"/><text x="180" y={116+i*63} textAnchor="middle" fill="#183b4e" fontSize="15" pointerEvents="none">{z.id} 區</text></g>)}
 </svg>
 <div className="seat-zone-buttons" role="group" aria-label="票區選擇">{seatZones.map(z=><button key={z.id} type="button" aria-pressed={zone.id===z.id} onClick={()=>selectZone(z.id)}>{z.id} 區 · {z.label}</button>)}</div>
 </section>
 <section className="concert-panel"><h2>{zone.id} 區 · {zone.label}</h2><p>示意距離：{zone.distance}</p><p>{zone.note}</p><p>下方可開啟虛擬 3D 視角；也可查看下方已審核的座位照片。</p>
 {session&&concert&&ticketZone?<><h2>{concert.artist} · {session.date}</h2><p>售票狀態：{statusLabels[session.status]}</p><p>單價：<strong>{money(ticketZone.price)}</strong></p><p>模擬可售：{available} 張</p><Link to={'/concerts/'+concert.id+'?session='+session.id}>返回活動詳細頁 →</Link></>:<p>請選擇演出場次以查看對應票價及模擬庫存。</p>}
 </section>
 </div><section className="concert-panel"><h2>虛擬 3D 觀演視角</h2><p>臺北小巨蛋優先原型；其餘場館暫提供 2D 示意。3D 內容為原創示意模型，非實景、非精確座號或官方配置。</p>{venue.id==='tpe-arena'?<><button type="button" aria-expanded={show3D} onClick={()=>setShow3D(v=>!v)}>{show3D?'關閉 3D 預覽':'開啟 3D 預覽'}</button>{show3D&&<Suspense fallback={<p role="status">載入 3D 模型…</p>}><ArenaPreview zone={zone.id}/></Suspense>}</>:<p>此場館的 3D 模型尚未建立；請使用上方座位圖。</p>}</section><SeatPhotos member={member} key={member+":"+venue.id+":"+ (session?.id??"")+":"+zone.id} venueId={venue.id} sessionId={session?.id} zone={zone.id}/><Link to="/concerts">探索演唱會 →</Link>
 </section>;
}
