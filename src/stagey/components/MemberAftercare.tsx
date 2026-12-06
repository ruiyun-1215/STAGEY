import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClaimHistory } from '../lostFound/ClaimHistory';
import { readClaims, markClaimNoticeRead } from '../lostFound/claimStore';
import { readPhotos } from '../seats/photoStore';
import { sessions, venues } from '../concerts/concertData';

export function MemberAftercare({member,view,onChange}:{member:string;view:'claims'|'photos'|'notices';onChange:()=>void}){
 const navigate=useNavigate();
 const [,refresh]=useState(0);
 const [error,setError]=useState('');
 useEffect(()=>{const update=()=>refresh(n=>n+1);window.addEventListener('storage',update);window.addEventListener('focus',update);return()=>{window.removeEventListener('storage',update);window.removeEventListener('focus',update);};},[]);
 const link=(path:string,extra:Record<string,string>={})=>path+'?'+new URLSearchParams({...extra,member});
 const itemLink=(id:string)=>link('/lost-found',{item:id});
 const snapshot=(()=>{try{return {state:readClaims(),error:''};}catch{return {state:{claims:[],notices:[]},error:'認領與通知資料無法讀取。'};}})();
 const photos=(()=>{try{return {data:readPhotos(),error:''};}catch{return {data:[],error:'照片資料無法讀取。'};}})();
 const own=photos.data.filter(p=>p.memberId===member);
 const unread=snapshot.state.notices.filter(n=>n.memberId===member&&!n.readAt).length;
 return <section className="concert-panel">
 <p><Link to={link('/account')}>← 返回會員中心摘要</Link></p>
 <nav className="concert-tabs" aria-label="個人演後服務">
 {(['claims','photos','notices'] as const).map((v,i)=><Link key={v} aria-current={view===v?'page':undefined} to={link('/account',{view:v})}>{['我的認領紀錄','我的座位照片','站內通知（'+unread+' 未讀）'][i]}</Link>)}
 </nav>
 {view==='photos'?<>
 <h2>我的座位照片</h2><p>只顯示此示範會員的新投稿。舊投稿未記錄會員歸屬，仍保留於原照片及模擬審核管理，不自動分配。</p>
 {photos.error?<p role="alert">{photos.error}</p>:<>
 <p>共 {own.length} 筆 · 待審核 {own.filter(p=>p.status==='pending').length} · 已通過 {own.filter(p=>p.status==='approved').length} · 未通過 {own.filter(p=>p.status==='rejected').length}</p>
 {!own.length&&<p>此會員尚無座位照片投稿。</p>}
 {own.map(p=><article className="concert-panel" key={p.id}><h3>{venues.find(v=>v.id===p.venueId)?.name} · {p.zone} 區</h3><img src={p.image} alt="本人投稿示意照片" loading="lazy" style={{maxWidth:'100%',maxHeight:240,objectFit:'contain'}}/><p>{sessions.find(s=>s.id===p.sessionId)?.date} · {p.sessionId}</p><p>審核狀態：{({pending:'待審核',approved:'已通過',rejected:'未通過'})[p.status]}</p><p>{p.note}</p><Link to={link('/seat-view',{venue:p.venueId,session:p.sessionId,zone:p.zone})}>查看對應座位視角 →</Link></article>)}
 </>}
 <p><Link to={link('/seat-view')}>前往座位視角投稿 →</Link></p>
 </>:snapshot.error?<p role="alert">{snapshot.error}</p>:<>
 {view==='notices'&&<><h2>站內通知中心</h2><p>目前整合失物領取通知；照片審核結果請至我的座位照片查看。無真實推播或電子郵件。</p></>}
 {error&&<p role="alert">{error}</p>}
 <ClaimHistory claims={snapshot.state.claims} notices={snapshot.state.notices} member={member} view={view==='claims'?'history':'notices'} onItem={id=>{navigate(itemLink(id));}} onRead={id=>{try{markClaimNoticeRead(id,member);setError('');refresh(n=>n+1);onChange();}catch(e){setError(e instanceof Error?e.message:'無法更新通知。');}}}/>
 <p><Link to={link('/lost-found',{view:view==='claims'?'history':'notices'})}>前往失物招領 →</Link></p>
 </>}
 </section>;
}
