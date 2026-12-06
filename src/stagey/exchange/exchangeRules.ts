// Classroom assumptions, not actual organizer refund terms.
export const DEMO_OWNER_ID='DEMO-A';
export const DEMO_OTHER_ID='DEMO-B';
export function ticketIdFor(orderId:string,ordinal:number){return orderId+'-T'+String(ordinal).padStart(2,'0');}
// Demo deadline: midnight at the start of the event day, Taiwan time.
export function refundDeadline(eventDate:string){return Date.parse(eventDate+'T00:00:00+08:00');}
