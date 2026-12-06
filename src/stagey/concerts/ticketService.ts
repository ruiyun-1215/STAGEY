import type { DemoOrder } from './orderStore';
import { ticketIdFor, DEMO_OWNER_ID } from '../exchange/exchangeRules';
export interface DemoTicket {
 id:string; orderId:string; concertId:string; sessionId:string; venueId:string; zoneId:string; ticketType:'standard'; unitPrice:number; ordinal:number; status:'issued'|'refunded'; ownerId:string;
}
// Deterministic projection: paid orders are the sole source of truth in this classroom demo.
// No second storage write, no random ID on refresh, no duplicate issuance.
export function ticketsForOrder(order:DemoOrder):DemoTicket[]{
 if(order.status!=='paid')return [];
 return Array.from({length:order.quantity},(_,i)=>({
  id:ticketIdFor(order.id,i+1),orderId:order.id,concertId:order.concertId,
  sessionId:order.sessionId,venueId:order.venueId,zoneId:order.zoneId,ticketType:order.ticketType,
  unitPrice:order.unitPrice,ordinal:i+1,ownerId:order.ownerId??DEMO_OWNER_ID,status:order.refunds?.some(r=>r.ticketId===ticketIdFor(order.id,i+1))?'refunded':'issued'
 }));
}
export function listTickets(orders:DemoOrder[]):DemoTicket[]{
 return [...new Map(orders.flatMap(ticketsForOrder).map(t=>[t.id,t])).values()];
}
