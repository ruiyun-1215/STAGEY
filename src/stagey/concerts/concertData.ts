export type Region = 'western' | 'asian';
export type SaleStatus = 'on' | 'soon' | 'sold' | 'ended';
export interface Venue { id: string; name: string }
export interface EventSession { id: string; concertId: string; venueId: string; date: string; minPrice: number; status: SaleStatus }
export interface Concert { id: string; artist: string; title: string; region: Region; colors: readonly [string,string] }
export const venues: Venue[] = [
 {id:'tpe-dome',name:'臺北大巨蛋'}, {id:'tpe-arena',name:'臺北小巨蛋'}, {id:'kh-arena',name:'高雄巨蛋'}, {id:'kh-stadium',name:'高雄國家體育場'}
];
export const concerts: Concert[] = [
 {id:'STG001',artist:'LUMINA',title:'AFTERGLOW WORLD TOUR',region:'western',colors:['#48304f','#b66f8c']},
 {id:'STG002',artist:'NOVA',title:'INTO THE BLUE TOUR',region:'asian',colors:['#25295b','#7161a5']},
 {id:'STG003',artist:'VELVET ECHO',title:'MIDNIGHT LIVE',region:'western',colors:['#174653','#397b78']},
 {id:'STG004',artist:'HANA',title:'BLOOM IN TAIPEI',region:'asian',colors:['#854961','#a95e79']},
 {id:'STG005',artist:'THE COAST',title:'WAVES WORLD TOUR',region:'western',colors:['#254c68','#397e9e']},
 {id:'STG006',artist:'MOONRISE',title:'OUR LITTLE UNIVERSE',region:'asian',colors:['#685847','#927447']},
 {id:'STG007',artist:'DAYBREAK',title:'BEFORE THE DAWN',region:'asian',colors:['#34475b','#6b778e']}
];
export const sessions: EventSession[] = [
 {id:'SES001',concertId:'STG001',venueId:'tpe-dome',date:'2027-03-13',minPrice:2800,status:'on'},
 {id:'SES002',concertId:'STG002',venueId:'tpe-arena',date:'2027-02-20',minPrice:2200,status:'soon'},
 {id:'SES003',concertId:'STG003',venueId:'kh-arena',date:'2027-04-10',minPrice:1800,status:'on'},
 {id:'SES004',concertId:'STG004',venueId:'tpe-arena',date:'2027-03-06',minPrice:2400,status:'sold'},
 {id:'SES005',concertId:'STG005',venueId:'kh-stadium',date:'2027-05-08',minPrice:2600,status:'soon'},
 {id:'SES006',concertId:'STG006',venueId:'kh-arena',date:'2027-04-17',minPrice:2200,status:'on'},
 {id:'SES007',concertId:'STG007',venueId:'tpe-arena',date:'2026-11-21',minPrice:1800,status:'ended'},
 {id:'SES008',concertId:'STG001',venueId:'tpe-dome',date:'2027-03-14',minPrice:3000,status:'sold'}
];
export const statusLabels: Record<SaleStatus,string> = {on:'熱賣中',soon:'即將開賣',sold:'已售完',ended:'已結束'};
export const regionLabels: Record<Region,string> = {western:'歐美',asian:'日韓'};
export const money = (value: number) => 'NT$ ' + value.toLocaleString('zh-TW');
