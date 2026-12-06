import { lostItems, itemContext } from './lostFoundData';
import { DEMO_OWNER_ID, DEMO_OTHER_ID } from '../exchange/exchangeRules';

export type ClaimResult = 'matched' | 'rejected';
export interface ClaimRecord {
 id:string; itemId:string; memberId:string; lostTime:string; lostPlace:string; feature:string; result:ClaimResult; createdAt:number;
}
export interface ClaimNotice {
 id:string; claimId:string; memberId:string; itemId:string; createdAt:number; message:string; readAt?:number;
}
interface ClaimState { claims:ClaimRecord[]; notices:ClaimNotice[] }
const key='stagey.lostFound.v1';
const empty=():ClaimState=>({claims:[],notices:[]});
export function readClaims():ClaimState {
 const raw=localStorage.getItem(key);
 if(!raw)return empty();
 const value=JSON.parse(raw) as ClaimState;
 if(!Array.isArray(value.claims)||!Array.isArray(value.notices))throw new Error('認領資料格式異常，請勿繼續提交。');
 return value;
}
export function effectiveItems(state:ClaimState){
 return lostItems.map(item=>item.status==='待認領'&&state.claims.some(c=>c.itemId===item.id&&c.result==='matched')?{...item,status:'處理中' as const}:item);
}
// Fictional answer keys only. These are not secure secrets in a frontend demo.
const features:Record<string,string>={LF001:'星星貼紙',LF002:'銀色吊飾',LF004:'月亮貼紙',LF006:'紅色掛繩'};
const normalize=(s:string)=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,'');
export function submitClaim(input:{itemId:string;memberId:string;lostTime:string;lostPlace:string;feature:string;confirmed:boolean}):ClaimRecord{
 const state=readClaims();
 if(input.memberId!==DEMO_OWNER_ID&&input.memberId!==DEMO_OTHER_ID)throw new Error('無效的示範會員。');
 const item=effectiveItems(state).find(i=>i.id===input.itemId);
 if(!item||item.status!=='待認領')throw new Error('此物品目前不可提出認領申請。');
 const time=input.lostTime.trim(),place=input.lostPlace.trim(),feature=input.feature.trim();
 if(!input.confirmed||!time||!place||!feature)throw new Error('請完整填寫資料並確認示範聲明。');
 if(time.length>80||place.length>120||feature.length>200)throw new Error('輸入內容超過長度限制。');
 const expected=features[item.id];
 const result:ClaimResult=expected&&normalize(feature)===normalize(expected)?'matched':'rejected';
 const now=Date.now();
 const record:ClaimRecord={id:crypto.randomUUID(),itemId:item.id,memberId:input.memberId,lostTime:time,lostPlace:place,feature,result,createdAt:now};
 const notices=[...state.notices];
 if(result==='matched')notices.push({id:crypto.randomUUID(),claimId:record.id,memberId:record.memberId,itemId:item.id,createdAt:now,message:'模擬核對成功：'+item.name+'。請依示範領取通知至'+(itemContext(item).venue?.name??'場館')+'服務台核對並領取。此非真實領取通知。'});
 localStorage.setItem(key,JSON.stringify({claims:[...state.claims,record],notices}));
 return record;
}

export function markClaimNoticeRead(id:string,memberId:string){
 const state=readClaims();
 const notice=state.notices.find(n=>n.id===id&&n.memberId===memberId);
 if(!notice)throw new Error('找不到此會員的領取通知。');
 if(notice.readAt)return;
 localStorage.setItem(key,JSON.stringify({...state,notices:state.notices.map(n=>n.id===id&&n.memberId===memberId?{...n,readAt:Date.now()}:n)}));
}
