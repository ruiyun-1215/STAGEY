import type { EventSession, SaleStatus } from './concertData';
export interface TicketZone { id: string; label: string; price: number; available: number }
export const descriptions: Record<string,string> = {
 STG001:'以暮色與光影為主題的世界巡演，結合流行音樂、現場樂團與沉浸式舞台。',
 STG002:'以海洋與夢境為主題，透過團體舞台與個人表演呈現不同音樂風格。',
 STG003:'以午夜城市為靈感，帶來電子音樂、吉他與現場聲光演出。',
 STG004:'以花朵與成長為主題，安排抒情曲目、舞蹈與觀眾互動。',
 STG005:'以海浪為靈感的戶外樂團巡演，呈現充滿活力的現場音樂。',
 STG006:'以星空與宇宙為主題，結合舞台影像與團體表演。',
 STG007:'以日出為主題的回顧演出，呈現樂團歷年代表曲目。'
};
export const venueNotes: Record<string,string> = {
 'tpe-dome':'臺北市信義區；大型室內場館。實際交通、入口及座位配置以場館公告為準。',
 'tpe-arena':'臺北市松山區；室內多功能場館。實際交通、入口及座位配置以場館公告為準。',
 'kh-arena':'高雄市左營區；室內多功能場館。實際交通、入口及座位配置以場館公告為準。',
 'kh-stadium':'高雄市左營區；大型戶外場館。實際交通、入口及座位配置以場館公告為準。'
};
export const maxTicketsPerConcert = 2;
export function getTicketZones(session: EventSession): TicketZone[] {
 const stock = session.status === 'on' ? [12,24,40] : [0,0,0];
 return [
  {id:session.id+'-A',label:'A 區 · 舞台前方',price:session.minPrice+2400,available:stock[0]},
  {id:session.id+'-B',label:'B 區 · 中段視角',price:session.minPrice+1000,available:stock[1]},
  {id:session.id+'-C',label:'C 區 · 後方視角',price:session.minPrice,available:stock[2]}
 ];
}
export const saleMessages: Record<SaleStatus,string> = {
 on:'此場次開放模擬購票；下一階段將啟用選票流程。',
 soon:'此場次尚未開賣，暫不可購票。',
 sold:'此場次已售完，暫不可購票。',
 ended:'此場次已結束，不可購票。'
};
