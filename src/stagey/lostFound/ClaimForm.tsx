import { useState } from 'react';
import { DEMO_OWNER_ID, DEMO_OTHER_ID } from '../exchange/exchangeRules';
import { submitClaim } from './claimStore';
import type { ClaimRecord } from './claimStore';
export function ClaimForm({itemId,member,onResult,onCancel}:{itemId:string;member:string;onResult:(record:ClaimRecord)=>void;onCancel:()=>void}){
 const [time,setTime]=useState(''),[place,setPlace]=useState(''),[feature,setFeature]=useState(''),[confirmed,setConfirmed]=useState(false),[error,setError]=useState('');
 return <form className="concert-panel booking-form" onSubmit={e=>{e.preventDefault();setError('');try{onResult(submitClaim({itemId,memberId:member,lostTime:time,lostPlace:place,feature,confirmed}));}catch(err){setError(err instanceof Error?err.message:'認領申請無法儲存。');}}}>
 <h2>失物認領申請</h2><p>目前示範會員：{member===DEMO_OWNER_ID?'會員 A':member===DEMO_OTHER_ID?'會員 B':member}</p>
 <p>僅填寫虛構測試資料，請勿輸入真實姓名、聯絡方式或個人資料。系統以未公開特徵進行示範核對，遺失時間與地點僅記錄。</p>
 <label>遺失時間<input required maxLength={80} value={time} onChange={e=>setTime(e.target.value)} placeholder="例如：2026-11-21 晚間"/></label>
 <label>遺失地點<input required maxLength={120} value={place} onChange={e=>setPlace(e.target.value)} placeholder="例如：觀眾席附近"/></label>
 <label>物品辨識特徵<input required maxLength={200} value={feature} onChange={e=>setFeature(e.target.value)} placeholder="請描述公告未公開的特徵"/></label>
 <label className="booking-agreement"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>我確認此為虛構認領申請。</label>
 {error&&<p role="alert">{error}</p>}
 <div className="concert-tabs"><button type="submit" disabled={!confirmed||!time.trim()||!place.trim()||!feature.trim()}>提交認領並核對</button><button type="button" onClick={onCancel}>取消申請</button></div>
 </form>;
}
