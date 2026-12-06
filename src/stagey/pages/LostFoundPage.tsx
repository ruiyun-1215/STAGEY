import { useDemoMember, setDemoMember } from '../member/demoMember';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { concerts, venues } from '../concerts/concertData';
import { categories, statuses, itemContext, searchLostItems } from '../lostFound/lostFoundData';
import { DEMO_OWNER_ID, DEMO_OTHER_ID } from '../exchange/exchangeRules';
import { readClaims, effectiveItems, markClaimNoticeRead } from '../lostFound/claimStore';
import type { ClaimRecord } from '../lostFound/claimStore';
import { ClaimForm } from '../lostFound/ClaimForm';
import { ClaimHistory } from '../lostFound/ClaimHistory';
import './concerts.css';

export function LostFoundPage(){
 const [params,setParams]=useSearchParams();
 const query=params.get('q')??'', concertId=params.get('concert')??'', venueId=params.get('venue')??'', category=params.get('category')??'', status=params.get('status')??'', sort=params.get('sort')??'new', itemId=params.get('item');
 const set=(key:string,value:string)=>{const next=new URLSearchParams(params);if(value)next.set(key,value);else next.delete(key);setParams(next,{replace:key!=='item'});};
 const [draft,setDraft]=useState(query);
 const composing=useRef(false);
 useEffect(()=>{if(!composing.current)setDraft(query);},[query]);
 const member=useDemoMember();
 const view=params.get('view')==='history'?'history':params.get('view')==='notices'?'notices':'catalog';
 const [noticeError,setNoticeError]=useState('');
 const navigateView=(value:string,id?:string)=>{const next=new URLSearchParams(params);next.delete('item');if(value==='catalog')next.delete('view');else next.set('view',value);if(id)next.set('item',id);setParams(next);};
 const [,setRevision]=useState(0);
 const [formOpen,setFormOpen]=useState(false);
 const [result,setResult]=useState<ClaimRecord|null>(null);
 useEffect(()=>{setFormOpen(false);setResult(null);},[itemId,member,view]);
 useEffect(()=>{const refresh=()=>setRevision(v=>v+1);window.addEventListener('storage',refresh);return()=>window.removeEventListener('storage',refresh);},[]);
 const snapshot=(()=>{try{return {state:readClaims(),error:''};}catch{return {state:{claims:[],notices:[]},error:'認領資料無法讀取，暫停認領操作。'};}})();
 const items=effectiveItems(snapshot.state);
 const item=items.find(i=>i.id===itemId);
 const results=searchLostItems(query,concertId,venueId,category,status,sort,items);
 return <section className="concert-page">
 <p className="concert-eyebrow">STAGEY LIVE SERIES · DEMO</p><h1>Lost &amp; Found</h1><p>官方失物公告與認領</p>
 <p className="concert-disclaimer">課堂 DEMO：所有失物與拾獲資訊均為虛構，不代表場館官方公告。詳細辨識特徵不公開；核對與通知僅在本瀏覽器模擬。</p>
 <div className="concert-panel"><p><Link to={"/account?member="+member+"&view="+(view==='notices'?'notices':'claims')}>返回會員中心</Link></p><label>目前示範會員<select value={member} onChange={e=>{setFormOpen(false);setResult(null);setNoticeError('');setDemoMember(e.target.value);}}><option value={DEMO_OWNER_ID}>會員 A</option><option value={DEMO_OTHER_ID}>會員 B</option></select></label></div>
 {snapshot.error&&<p role="alert" className="concert-disclaimer">{snapshot.error}</p>}
 <div className="concert-tabs" aria-label="失物招領功能">
 <button type="button" aria-pressed={view==='catalog'} onClick={()=>navigateView('catalog')}>官方失物公告</button>
 <button type="button" aria-pressed={view==='history'} onClick={()=>navigateView('history')}>我的認領紀錄</button>
 <button type="button" aria-pressed={view==='notices'} onClick={()=>navigateView('notices')}>領取通知（{snapshot.state.notices.filter(n=>n.memberId===member&&!n.readAt).length} 未讀）</button>
 </div>
 {noticeError&&<p role="alert">{noticeError}</p>}
 {view!=='catalog'?<ClaimHistory claims={snapshot.state.claims} notices={snapshot.state.notices} member={member} view={view} onItem={id=>navigateView('catalog',id)} onRead={id=>{try{markClaimNoticeRead(id,member);setNoticeError('');setRevision(v=>v+1);}catch(err){setNoticeError(err instanceof Error?err.message:'無法更新通知。');}}}/>:itemId!==null?<><button type="button" onClick={()=>set('item','')}>← 返回失物公告</button>{item?(()=>{const {session,concert,venue}=itemContext(item);return <article className="concert-panel" style={{marginTop:'1rem'}}><h2>{item.name}</h2><p>公告編號：{item.id}</p><p>狀態：{item.status}</p><p>物品類別：{item.category}</p><p>活動：{concert?.artist} — {concert?.title}</p><p>演出日期：{session?.date}</p><p>場館：{venue?.name}</p><p>拾獲日期：{item.foundDate}</p><p>拾獲區域：{item.area}</p><p>{item.description}</p><button type="button" disabled={item.status!=='待認領'||!!snapshot.error||formOpen} onClick={()=>{setResult(null);setFormOpen(true);}}>申請認領</button>{item.status!=='待認領'&&<p>此物品目前不可提出新認領申請。</p>}</article>})():<p role="status" className="concert-empty">找不到此失物公告。</p>}
 {result&&result.itemId===itemId&&result.memberId===member&&<div role="status" className="concert-panel"><h2>{result.result==='matched'?'模擬核對成功':'核對未通過'}</h2><p>{result.result==='matched'?'認領結果已儲存，物品轉為處理中，已產生模擬領取通知。可至領取通知或會員中心查看。':'認領結果已儲存，物品仍可認領。請確認辨識特徵後重新申請。'}</p><p>認領編號：{result.id}</p></div>}
 {item&&formOpen&&item.status==='待認領'&&!snapshot.error&&<ClaimForm key={item.id+member} itemId={item.id} member={member} onCancel={()=>setFormOpen(false)} onResult={record=>{setResult(record);setFormOpen(false);setRevision(v=>v+1);}}/>}
 </>:<>
 <div className="concert-filters"><label>搜尋失物<input type="search" value={draft} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={e=>{composing.current=false;const value=e.currentTarget.value;setDraft(value);set('q',value);}} onChange={e=>{const value=e.currentTarget.value;setDraft(value);if(!composing.current)set('q',value);}} placeholder="物品、藝人、活動、場館或公告編號"/></label><div className="concert-filter-grid">
 <label>演唱會<select value={concertId} onChange={e=>set('concert',e.target.value)}><option value="">全部演唱會</option>{concerts.map(c=><option key={c.id} value={c.id}>{c.artist}</option>)}</select></label>
 <label>場館<select value={venueId} onChange={e=>set('venue',e.target.value)}><option value="">全部場館</option>{venues.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
 <label>物品類別<select value={category} onChange={e=>set('category',e.target.value)}><option value="">全部類別</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>認領狀態<select value={status} onChange={e=>set('status',e.target.value)}><option value="">全部狀態</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
 <label>排序<select value={sort} onChange={e=>set('sort',e.target.value)}><option value="new">最新拾獲</option><option value="old">最早拾獲</option></select></label>
 </div><button type="button" onClick={()=>{composing.current=false;setDraft('');setParams({member}, {replace:true});}}>清除篩選</button></div>
 <p role="status" className="concert-results">共 {results.length} 筆失物公告</p>
 {!results.length&&<p className="concert-empty">查無符合條件的失物，請調整搜尋條件。</p>}
 <div className="concert-grid">{results.map(i=>{const {concert,venue}=itemContext(i);return <article key={i.id} className="concert-panel"><h2>{i.name}</h2><p>{i.category} · {i.status}</p><p>{concert?.artist} · {venue?.name}</p><p>拾獲日期：{i.foundDate}</p><p>{i.area}</p><button type="button" onClick={()=>set('item',i.id)}>查看失物詳情</button></article>})}</div>
 </>}
 </section>;
}
