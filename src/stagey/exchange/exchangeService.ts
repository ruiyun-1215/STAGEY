import type { DemoOrder } from '../concerts/orderStore';
import { listTickets } from '../concerts/ticketService';
import { getBookingContext } from '../concerts/bookingService';
import { refundDeadline } from './exchangeRules';
export function releasePool(orders:DemoOrder[],now=Date.now()){
 return listTickets(orders).filter(t=>t.status==='refunded').flatMap(ticket=>{
  const order=orders.find(o=>o.id===ticket.orderId);
  const refund=order?.refunds?.find(r=>r.ticketId===ticket.id);
  const context=getBookingContext(ticket.concertId,ticket.sessionId);
  if(!refund||orders.some(o=>o.releaseSourceId==='RELEASE-'+ticket.id)||!context||context.session.status==='ended'||now>=refundDeadline(context.session.date))return [];
  return [{id:'RELEASE-'+ticket.id,ticket,refund,context,status:'available' as const}];
 });
}
