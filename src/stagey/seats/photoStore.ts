import { sessions } from '../concerts/concertData';
import type { ZoneCode } from './seatData';
export type Photo = {id:string;memberId?:string;venueId:string;sessionId:string;zone:ZoneCode;image:string;note:string;status:'pending'|'approved'|'rejected'};
export const photoKey='stagey-seat-photos-v1';
export function readPhotos():Photo[]{
 try { const data:unknown=JSON.parse(localStorage.getItem(photoKey)??'[]');if(!Array.isArray(data))throw new Error('照片資料格式異常');return data.filter((p):p is Photo=>!!p&&typeof p.id==='string'&&typeof p.image==='string'&&/^data:image\/jpeg;base64,/.test(p.image)&&typeof p.note==='string'&&['A','B','C'].includes(p.zone)&&['pending','approved','rejected'].includes(p.status)&&sessions.some(s=>s.id===p.sessionId&&s.venueId===p.venueId)); }catch{throw new Error('照片資料無法讀取，請保留原有資料。');}
}
