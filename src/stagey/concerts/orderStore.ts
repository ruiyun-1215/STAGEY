import { useSyncExternalStore } from 'react';
import { getBookingContext, validateSelection } from './bookingService';
import { maxTicketsPerConcert } from './concertDetails';
import type { BookingQuote } from './bookingService';
import { refundDeadline, ticketIdFor, DEMO_OWNER_ID, DEMO_OTHER_ID } from '../exchange/exchangeRules';
export type OrderStatus='pending'|'paid'|'cancelled'|'expired';
export interface DemoRefund { ticketId:string; ownerId:string; amount:number; refundedAt:number }
export interface DemoOrder extends BookingQuote { id:string; status:OrderStatus; createdAt:number; expiresAt:number; paymentAttempts:number; lastPayment:'none'|'failed'|'success'; refunds?:DemoRefund[]; ownerId?:string; releaseSourceId?:string }
const key='stagey.demo.orders.v1';
function load():DemoOrder[]{
 try { const raw=localStorage.getItem(key); if(!raw)return []; const data:unknown=JSON.parse(raw); if(!Array.isArray(data))return []; return data.filter((o):o is DemoOrder=>!!o&&typeof o.id==='string'&&['pending','paid','cancelled','expired'].includes(o.status)&&Number.isFinite(o.expiresAt)&&Number.isFinite(o.createdAt)&&Number.isInteger(o.paymentAttempts)&&o.paymentAttempts>=0&&['none','failed','success'].includes(o.lastPayment)&&validateSelection(o).ok).map(o=>{const v=validateSelection(o);return v.ok?{...o,...v.quote,refunds:cleanRefunds(o)}:o;}); } catch {return [];}
}
function cleanRefunds(order:DemoOrder):DemoRefund[]{
 if(order.status!=='paid'||!Array.isArray(order.refunds))return [];
 const ids=new Set(Array.from({length:order.quantity},(_,i)=>ticketIdFor(order.id,i+1)));
 const seen=new Set<string>();
 return order.refunds.filter(r=>{
  if(!r||!ids.has(r.ticketId)||seen.has(r.ticketId)||r.ownerId!==(order.ownerId??DEMO_OWNER_ID)||r.amount!==order.unitPrice||!Number.isFinite(r.refundedAt))return false;
  seen.add(r.ticketId);return true;
 });
}
let orders=load();
const listeners=new Set<()=>void>();
function publish(next:DemoOrder[]){
 localStorage.setItem(key,JSON.stringify(next));
 orders=next; listeners.forEach(fn=>fn());
}
function subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn);};}
export function useOrders(){return useSyncExternalStore(subscribe,()=>orders);}
export function activeOrders(list:DemoOrder[],now=Date.now()){return list.filter(o=>o.status==='paid'||(o.status==='pending'&&o.expiresAt>now));}
export function usedCount(list:DemoOrder[],concertId:string,memberId=DEMO_OWNER_ID){return activeOrders(list).filter(o=>o.concertId===concertId&&(o.ownerId??DEMO_OWNER_ID)===memberId).reduce((n,o)=>n+o.quantity-cleanRefunds(o).length,0);}
// Refunded tickets remain allocated to the separate official release pool.
export function reservedCount(list:DemoOrder[],zoneId:string){return activeOrders(list).filter(o=>o.zoneId===zoneId&&!o.releaseSourceId).reduce((n,o)=>n+o.quantity,0);}
export function expireOrders(){const now=Date.now();if(orders.some(o=>o.status==='pending'&&o.expiresAt<=now))publish(orders.map(o=>o.status==='pending'&&o.expiresAt<=now?{...o,status:'expired'}:o));}
export function createOrder(quote:BookingQuote,simulatedExisting:number,requestId:string,memberId=DEMO_OWNER_ID){
 if(![DEMO_OWNER_ID,DEMO_OTHER_ID].includes(memberId))throw new Error('無效示範會員。');
 expireOrders();
 const duplicate=orders.find(o=>o.id===requestId);if(duplicate){if((duplicate.ownerId??DEMO_OWNER_ID)!==memberId)throw new Error('訂單不屬於目前示範會員。');return duplicate;}
 const result=validateSelection(quote,usedCount(orders,quote.concertId,memberId)+simulatedExisting);
 if(!result.ok)throw new Error(result.message);
 const checked=result.quote;
 const {zoneId}=checked;
 const base=getBookingContext(checked.concertId,checked.sessionId)?.zones.find(z=>z.id===zoneId)?.available??0;
 if(reservedCount(orders,zoneId)+checked.quantity>base)throw new Error('模擬庫存不足。');
 const now=Date.now();
 const order:DemoOrder={...checked,id:requestId,ownerId:memberId,status:'pending',createdAt:now,expiresAt:now+5*60*1000,paymentAttempts:0,lastPayment:'none'};
 publish([...orders,order]);return order;
}
export function actOnOrder(id:string,action:'success'|'failure'|'cancel',memberId=DEMO_OWNER_ID){
 expireOrders();
 const order=orders.find(o=>o.id===id);
 if(!order||(order.ownerId??DEMO_OWNER_ID)!==memberId||order.status!=='pending')throw new Error('此訂單已不可操作。');
 const next:DemoOrder=action==='cancel'?{...order,status:'cancelled'}:action==='success'?{...order,status:'paid',paymentAttempts:order.paymentAttempts+1,lastPayment:'success'}:{...order,paymentAttempts:order.paymentAttempts+1,lastPayment:'failed'};
 publish(orders.map(o=>o.id===id?next:o));
}
export function resetDemoOrders(){publish([]);}

export function refundDemoTicket(ticketId:string,memberId:string){
 const order=orders.find(o=>Array.from({length:o.quantity},(_,i)=>ticketIdFor(o.id,i+1)).includes(ticketId));
 if(!order||order.status!=='paid')throw new Error('找不到有效的已付款票券。');
 if(memberId!==(order.ownerId??DEMO_OWNER_ID))throw new Error('票券不屬於目前示範會員。');
 if(cleanRefunds(order).some(r=>r.ticketId===ticketId))throw new Error('此票券已退票，不可重複申請。');
 const context=getBookingContext(order.concertId,order.sessionId);
 const now=Date.now();
 if(!context||context.session.status==='ended'||now>=refundDeadline(context.session.date))throw new Error('已超過模擬退票截止時間。');
 const refund:DemoRefund={ticketId,ownerId:memberId,amount:order.unitPrice,refundedAt:now};
 // One storage write records both refund and pool source; no independent stock duplication.
 publish(orders.map(o=>o.id===order.id?{...o,refunds:[...cleanRefunds(o),refund]}:o));
 return refund;
}

export function purchaseRelease(releaseId:string,memberId:string,verified:boolean,paymentSuccess:boolean){
 if(![DEMO_OWNER_ID,DEMO_OTHER_ID].includes(memberId)||!verified)throw new Error('請先完成模擬實名驗證。');
 const source=orders.find(o=>cleanRefunds(o).some(r=>'RELEASE-'+r.ticketId===releaseId));
 if(!source||orders.some(o=>o.releaseSourceId===releaseId))throw new Error('此釋票已不可購買。');
 const context=getBookingContext(source.concertId,source.sessionId);
 const now=Date.now();
 if(!context||context.session.status==='ended'||now>=refundDeadline(context.session.date))throw new Error('已超過釋票購買期限。');
 if(usedCount(orders,source.concertId,memberId)>=maxTicketsPerConcert)throw new Error('超過每活動限購 2 張（跨場次合計）。');
 if(!paymentSuccess)throw new Error('模擬付款失敗，釋票仍可購買。');
 const order:DemoOrder={concertId:source.concertId,sessionId:source.sessionId,zoneId:source.zoneId,venueId:source.venueId,ticketType:source.ticketType,quantity:1,unitPrice:source.unitPrice,total:source.unitPrice,currency:'TWD',id:'DEMO-'+crypto.randomUUID(),ownerId:memberId,releaseSourceId:releaseId,status:'paid',createdAt:now,expiresAt:now,paymentAttempts:1,lastPayment:'success'};
 publish([...orders,order]);return order;
}
