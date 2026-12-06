import type { DemoOrder } from './orderStore';
export interface DemoTicket {
 id:string; orderId:string; concertId:string; sessionId:string; venueId:string; zoneId:string; ticketType:'standard'; unitPrice:number; ordinal:number; status:'issued';
}
// Deterministic projection: paid orders are the sole source of truth in this classroom demo.
// No second storage write, no random ID on refresh, no duplicate issuance.
export function ticketsForOrder(order:DemoOrder):DemoTicket[]{
 if(order.status!=='paid')return [];
 return Array.from({length:order.quantity},(_,i)=>({
  id:order.id+'-T'+String(i+1).padStart(2,'0'),orderId:order.id,concertId:order.concertId,
  sessionId:order.sessionId,venueId:order.venueId,zoneId:order.zoneId,ticketType:order.ticketType,
  unitPrice:order.unitPrice,ordinal:i+1,status:'issued'
 }));
}
export function listTickets(orders:DemoOrder[]):DemoTicket[]{
 return [...new Map(orders.flatMap(ticketsForOrder).map(t=>[t.id,t])).values()];
}
