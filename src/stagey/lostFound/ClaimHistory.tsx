import { lostItems } from './lostFoundData';
import type { ClaimRecord, ClaimNotice } from './claimStore';

export function ClaimHistory({claims,notices,member,view,onItem,onRead}:{claims:ClaimRecord[];notices:ClaimNotice[];member:string;view:'history'|'notices';onItem:(id:string)=>void;onRead:(id:string)=>void}){
 const own=claims.filter(c=>c.memberId===member).sort((a,b)=>b.createdAt-a.createdAt);
 const messages=notices.filter(n=>n.memberId===member).sort((a,b)=>b.createdAt-a.createdAt);
 const name=(id:string)=>lostItems.find(i=>i.id===id)?.name??id;
 const date=(time:number)=>new Date(time).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'});
 return <section aria-label={view==='history'?'我的認領紀錄':'領取通知'}>
 <h2>{view==='history'?'我的認領紀錄':'領取通知'}</h2>
 {view==='history'?<>{!own.length&&<p className="concert-panel">此示範會員尚無認領紀錄。</p>}{own.map(c=><article className="concert-panel" key={c.id}><h3>{name(c.itemId)} · {c.result==='matched'?'核對成功／等待領取':'核對未通過'}</h3><p>公告編號：{c.itemId}</p><p>認領編號：{c.id}</p><p>申請時間：{date(c.createdAt)}</p><p>遺失時間：{c.lostTime}</p><p>遺失地點：{c.lostPlace}</p><button type="button" onClick={()=>onItem(c.itemId)}>查看失物公告</button></article>)}</>:<>{!messages.length&&<p className="concert-panel">此示範會員尚無領取通知。</p>}{messages.map(n=><article className="concert-panel" key={n.id}><h3>{name(n.itemId)} · {n.readAt?'已讀':'未讀'}</h3><p>{n.message}</p><p>通知時間：{date(n.createdAt)}</p><p>認領編號：{n.claimId}</p><button type="button" onClick={()=>onItem(n.itemId)}>查看失物公告</button>{!n.readAt&&<button type="button" onClick={()=>onRead(n.id)}>標記已讀</button>}</article>)}</>}
 </section>;
}
