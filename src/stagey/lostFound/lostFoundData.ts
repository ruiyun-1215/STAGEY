import { concerts, sessions, venues } from '../concerts/concertData';
export const categories = ['3C用品','應援用品','隨身物品','其他'] as const;
export const statuses = ['待認領','處理中','已認領'] as const;
export interface LostItem {
 id:string; sessionId:string; name:string; category:typeof categories[number]; foundDate:string; area:string; description:string; status:typeof statuses[number];
}
export const lostItems: LostItem[] = [
 {id:'LF001',sessionId:'SES007',name:'白色無線耳機盒',category:'3C用品',foundDate:'2026-11-21',area:'觀眾席附近',description:'白色充電盒，部分辨識特徵未公開。',status:'待認領'},
 {id:'LF002',sessionId:'SES007',name:'紫色應援棒',category:'應援用品',foundDate:'2026-11-21',area:'出口附近',description:'紫色手持應援用品，詳細裝飾未公開。',status:'待認領'},
 {id:'LF003',sessionId:'SES007',name:'黑色隨身包',category:'隨身物品',foundDate:'2026-11-22',area:'公共走道',description:'黑色小包，內容物未公開。',status:'處理中'},
 {id:'LF004',sessionId:'SES007',name:'透明水壺',category:'其他',foundDate:'2026-11-22',area:'休息區',description:'透明水壺，細部標記未公開。',status:'待認領'},
 {id:'LF005',sessionId:'SES007',name:'藍色帽子',category:'隨身物品',foundDate:'2026-11-21',area:'入口附近',description:'藍色帽子。',status:'已認領'},
 {id:'LF006',sessionId:'SES007',name:'黑色行動電源',category:'3C用品',foundDate:'2026-11-22',area:'公共走道',description:'黑色行動電源，規格未公開。',status:'待認領'},
];
export function itemContext(item:LostItem){
 const session=sessions.find(s=>s.id===item.sessionId);
 const concert=concerts.find(c=>c.id===session?.concertId);
 const venue=venues.find(v=>v.id===session?.venueId);
 return {session,concert,venue};
}
export function searchLostItems(query:string,concertId:string,venueId:string,category:string,status:string,sort:string,items:LostItem[]=lostItems){
 const q=query.trim().toLowerCase();
 return items.filter(item=>{
  const {concert,venue}=itemContext(item);
  return (!concertId||concert?.id===concertId)&&(!venueId||venue?.id===venueId)&&(!category||item.category===category)&&(!status||item.status===status)&&[item.name,item.id,item.description,item.area,concert?.artist,concert?.title,venue?.name,item.foundDate].join(' ').toLowerCase().includes(q);
 }).sort((a,b)=>(sort==='old'?a.foundDate.localeCompare(b.foundDate):b.foundDate.localeCompare(a.foundDate))||a.id.localeCompare(b.id));
}
