import { useState } from 'react';
import { sessions } from '../concerts/concertData';
import type { ZoneCode } from './seatData';

type Photo = {id:string;venueId:string;sessionId:string;zone:ZoneCode;image:string;note:string;status:'pending'|'approved'|'rejected'};
const key='stagey-seat-photos-v1';
function read():Photo[]{
 try { const data:unknown=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(data)?data.filter((p):p is Photo=>!!p&&typeof p.id==='string'&&typeof p.image==='string'&&/^data:image\/jpeg;base64,/.test(p.image)&&typeof p.note==='string'&&['A','B','C'].includes(p.zone)&&['pending','approved','rejected'].includes(p.status)&&sessions.some(s=>s.id===p.sessionId&&s.venueId===p.venueId)):[]; }catch{return [];}
}
async function encodePhoto(file:File):Promise<string>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)throw new Error('僅接受 JPG、PNG、WebP，原始檔案最多 5 MB。');
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('無法處理圖片。');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const result=canvas.toDataURL('image/jpeg',.76);if(result.length>700000||!result.startsWith('data:image/jpeg;base64,'))throw new Error('圖片處理後仍過大，請選擇較小圖片。');return result;
 }finally{bitmap.close();}
}
export default function SeatPhotos({venueId,sessionId,zone}:{venueId:string;sessionId?:string;zone:ZoneCode}){
 const [photos,setPhotos]=useState(read);
 const [file,setFile]=useState<File|null>(null);
 const [inputVersion,setInputVersion]=useState(0);
 const [note,setNote]=useState('');
 const [consent,setConsent]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [review,setReview]=useState(false);
 const [scope,setScope]=useState<'all'|'session'>('all');
 const eligible=sessions.some(s=>s.id===sessionId&&s.venueId===venueId&&s.status==='ended');
 const matching=(p:Photo)=>p.venueId===venueId&&p.zone===zone&&(scope==='all'||p.sessionId===sessionId);
 const visible=photos.filter(p=>p.status==='approved'&&matching(p));
 function save(change:(old:Photo[])=>Photo[]){
  try{const next=change(read());localStorage.setItem(key,JSON.stringify(next));setPhotos(next);return true;}catch{setMessage('無法儲存：瀏覽器儲存空間不足或已停用。');return false;}
 }
 async function submit(){
  if(busy||!eligible||!sessionId||!file||!consent)return;
  setBusy(true);setMessage('');
  try{const image=await encodePhoto(file);if(save(old=>{if(old.length>=5)throw new Error('limit');return [...old,{id:crypto.randomUUID(),venueId,sessionId,zone,image,note:note.trim().slice(0,120),status:'pending'}];})){setFile(null);setInputVersion(v=>v+1);setNote('');setConsent(false);setMessage('投稿已儲存，等待模擬審核。');}else if(read().length>=5)setMessage('本機最多保留 5 筆照片，請先刪除測試資料。');}
  catch(e){setMessage(e instanceof Error?e.message:'無法讀取圖片。');}finally{setBusy(false);}
 }
 return <section className="concert-panel seat-photos"><h2>座位視角照片</h2><p>課堂 DEMO · 照片不是 3D 模型，也不代表精確座號或實際視野。尚無授權官方照片；會員投稿及審核僅於此瀏覽器模擬，不會上傳伺服器。</p>
 <div className="seat-zone-buttons"><button type="button" aria-pressed={scope==='all'} onClick={()=>setScope('all')}>同場館、同票區</button><button type="button" disabled={!sessionId} aria-pressed={scope==='session'} onClick={()=>setScope('session')}>指定場次</button></div>
 {visible.length===0?<p>目前沒有已審核照片。</p>:<div className="seat-photo-grid">{visible.map(p=><article key={p.id}><img src={p.image} alt={p.zone+' 區會員投稿示意照片'} loading="lazy"/><strong>會員投稿 · 模擬審核通過</strong><p>{sessions.find(s=>s.id===p.sessionId)?.date} · {p.zone} 區</p><p>{p.note}</p></article>)}</div>}
 <h3>投稿照片</h3><p>請選擇已結束的示範場次（例如 DAYBREAK），僅使用自行拍攝且有權使用、不含可辨識人物、票券條碼或個人資料的測試圖片。此階段尚未驗證會員持票資格。</p>
 {eligible?<form className="booking-form" onSubmit={e=>{e.preventDefault();void submit();}}>
 <label>照片（JPG / PNG / WebP，5 MB 以下）<input key={inputVersion} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
 <label>視角說明（選填）<input maxLength={120} value={note} disabled={busy} onChange={e=>setNote(e.target.value)}/></label>
 <label className="booking-agreement"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>確認有權使用此照片，且不含個人資料。</label>
 <button disabled={busy||!file||!consent}>{busy?'處理圖片中…':'提交模擬審核'}</button>
 </form>:<p>選擇已結束場次後即可投稿。</p>}
 <p role="status">{message}</p>
 <button type="button" aria-expanded={review} onClick={()=>setReview(v=>!v)}>{review?'關閉':'開啟'}模擬審核管理</button>
 {review&&<div className="seat-photo-review"><p>僅測試用管理介面，非真實權限驗證。下方列出本機所有投稿。</p>{photos.length===0&&<p>尚無投稿。</p>}{photos.map(p=><article key={p.id}><img src={p.image} alt="待管理的投稿圖片" loading="lazy"/><p>{p.sessionId} · {p.zone} 區 · {({pending:'待審核',approved:'已通過',rejected:'未通過'})[p.status]}</p><p>{p.note}</p><div className="seat-zone-buttons">{p.status==='pending'&&<><button type="button" onClick={()=>save(old=>old.map(x=>x.id===p.id&&x.status==='pending'?{...x,status:'approved'}:x))}>通過</button><button type="button" onClick={()=>save(old=>old.map(x=>x.id===p.id&&x.status==='pending'?{...x,status:'rejected'}:x))}>拒絕</button></>}<button type="button" onClick={()=>{if(window.confirm('刪除此筆本機測試照片？'))save(old=>old.filter(x=>x.id!==p.id));}}>刪除</button></div></article>)}</div>}
 </section>;
}
