import { useSyncExternalStore } from 'react';
import { validateSelection } from './bookingService';
import type { BookingQuote } from './bookingService';
export type OrderStatus='pending'|'paid'|'cancelled'|'expired';
export interface DemoOrder extends BookingQuote { id:string; status:OrderStatus; createdAt:number; expiresAt:number; paymentAttempts:number; lastPayment:'none'|'failed'|'success' }
const key='stagey.demo.orders.v1';
function load():DemoOrder[]{
 try { const raw=localStorage.getItem(key); if(!raw)return []; const data:unknown=JSON.parse(raw); if(!Array.isArray(data))return []; return data.filter((o):o is DemoOrder=>!!o&&typeof o.id==='string'&&['pending','paid','cancelled','expired'].includes(o.status)&&Number.isFinite(o.expiresAt)&&Number.isFinite(o.createdAt)&&Number.isInteger(o.paymentAttempts)&&o.paymentAttempts>=0&&['none','failed','success'].includes(o.lastPayment)&&validateSelection(o).ok).map(o=>{const v=validateSelection(o);return v.ok?{...o,...v.quote}:o;}); } catch {return [];}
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
export function usedCount(list:DemoOrder[],concertId:string){return activeOrders(list).filter(o=>o.concertId===concertId).reduce((n,o)=>n+o.quantity,0);}
export function reservedCount(list:DemoOrder[],zoneId:string){return activeOrders(list).filter(o=>o.zoneId===zoneId).reduce((n,o)=>n+o.quantity,0);}
export function expireOrders(){const now=Date.now();if(orders.some(o=>o.status==='pending'&&o.expiresAt<=now))publish(orders.map(o=>o.status==='pending'&&o.expiresAt<=now?{...o,status:'expired'}:o));}
export function createOrder(quote:BookingQuote,simulatedExisting:number,requestId:string){
 expireOrders();
 const duplicate=orders.find(o=>o.id===requestId);if(duplicate)return duplicate;
 const result=validateSelection(quote,usedCount(orders,quote.concertId)+simulatedExisting);
 if(!result.ok)throw new Error(result.message);
 const checked=result.quote;
 const stock=validateSelection({...checked,quantity:1});
 if(!stock.ok)throw new Error(stock.message);
 // Fixture stock is checked separately from the per-user limit.
 const {zoneId}=checked;
 const base=zoneId.endsWith('-A')?12:zoneId.endsWith('-B')?24:40;
 if(reservedCount(orders,zoneId)+checked.quantity>base)throw new Error('模擬庫存不足。');
 const now=Date.now();
 const order:DemoOrder={...checked,id:requestId,status:'pending',createdAt:now,expiresAt:now+5*60*1000,paymentAttempts:0,lastPayment:'none'};
 publish([...orders,order]);return order;
}
export function actOnOrder(id:string,action:'success'|'failure'|'cancel'){
 expireOrders();
 const order=orders.find(o=>o.id===id);
 if(!order||order.status!=='pending')throw new Error('此訂單已不可操作。');
 const next:DemoOrder=action==='cancel'?{...order,status:'cancelled'}:action==='success'?{...order,status:'paid',paymentAttempts:order.paymentAttempts+1,lastPayment:'success'}:{...order,paymentAttempts:order.paymentAttempts+1,lastPayment:'failed'};
 publish(orders.map(o=>o.id===id?next:o));
}
export function resetDemoOrders(){publish([]);}
