import { sessions, concerts, venues } from './concertData';
import { getTicketZones, maxTicketsPerConcert } from './concertDetails';

export type VerificationDecision = 'allow' | 'challenge' | 'deny' | 'error';
export type TicketType = 'standard';
export interface BookingSelection { concertId:string; sessionId:string; zoneId:string; ticketType:TicketType; quantity:number }
export interface BookingQuote extends BookingSelection { unitPrice:number; total:number; currency:'TWD'; venueId:string }
export function getBookingContext(concertId:string,sessionId:string) {
 const concert=concerts.find(c=>c.id===concertId);
 const session=sessions.find(s=>s.id===sessionId && s.concertId===concertId);
 const venue=venues.find(v=>v.id===session?.venueId);
 return concert && session && venue ? {concert,session,venue,zones:getTicketZones(session)} : undefined;
}
export function validateSelection(selection:BookingSelection, existingCount=0): {ok:true;quote:BookingQuote}|{ok:false;message:string} {
 const context=getBookingContext(selection.concertId,selection.sessionId);
 if(!context) return {ok:false,message:'活動或場次不存在。'};
 if(context.session.status!=='on') return {ok:false,message:'此場次目前不可購票。'};
 const zone=context.zones.find(z=>z.id===selection.zoneId);
 if(!zone) return {ok:false,message:'請選擇有效票區。'};
 if(selection.ticketType!=='standard') return {ok:false,message:'票種無效。'};
 if(!Number.isInteger(selection.quantity)||selection.quantity<1) return {ok:false,message:'請選擇有效張數。'};
 if(!Number.isInteger(existingCount)||existingCount<0||selection.quantity+existingCount>maxTicketsPerConcert) return {ok:false,message:'超過每活動限購 2 張（跨場次合計）。'};
 if(selection.quantity>zone.available) return {ok:false,message:'票區庫存不足。'};
 return {ok:true,quote:{...selection,unitPrice:zone.price,total:zone.price*selection.quantity,currency:'TWD',venueId:context.venue.id}};
}
// Explicit classroom scenarios only; not a security mechanism.
export function mockVerify(decision:VerificationDecision, challengeCompleted:boolean): {decision:VerificationDecision;message:string} {
 switch(decision){
 case 'allow': return {decision:'allow',message:'模擬驗證通過。'};
 case 'challenge': return challengeCompleted?{decision:'allow',message:'模擬額外驗證通過。'}:{decision:'challenge',message:'需要完成額外模擬驗證。'};
 case 'deny': return {decision:'deny',message:'模擬驗證未通過，無法繼續。'};
 default: return {decision:'error',message:'模擬驗證服務異常，請重試。'};
 }
}
