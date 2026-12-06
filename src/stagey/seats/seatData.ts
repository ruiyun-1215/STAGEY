import { concerts, sessions, venues } from '../concerts/concertData';
export type ZoneCode = 'A' | 'B' | 'C';
export const seatZones = [
 {id:'A',label:'舞台前方',color:'#e6a3ad',distance:'近距離',note:'表演者較清楚，舞台全景可能受距離限制。'},
 {id:'B',label:'中段視角',color:'#b4a6df',distance:'中距離',note:'兼顧表演者及舞台整體配置。'},
 {id:'C',label:'後方視角',color:'#91cdbd',distance:'較遠距離',note:'舞台全景較完整，表演者相對較小。'}
] as const;
export const layouts:Record<string,{outline:string;blocks:readonly string[]}> = {
 'tpe-dome':{outline:'M65 12 H295 Q350 12 350 65 V245 Q350 298 295 298 H65 Q10 298 10 245 V65 Q10 12 65 12Z',blocks:['M105 87 H255 V139 H105Z','M82 149 H278 V206 H82Z','M57 216 H303 V270 H57Z']},
 'tpe-arena':{outline:'M180 10 C285 10 346 65 346 155 S285 300 180 300 S14 245 14 155 S75 10 180 10Z',blocks:['M110 87 Q180 78 250 87 L260 137 Q180 128 100 137Z','M86 149 Q180 138 274 149 L285 203 Q180 193 75 203Z','M68 216 Q180 205 292 216 Q270 273 180 276 Q90 273 68 216Z']},
 'kh-arena':{outline:'M90 12 H270 L342 83 V227 L270 298 H90 L18 227 V83Z',blocks:['M115 87 H245 L260 139 H100Z','M95 149 H265 L287 204 H73Z','M62 215 H298 L270 273 H90Z']},
 'kh-stadium':{outline:'M105 10 H255 Q350 10 350 155 Q350 300 255 300 H105 Q10 300 10 155 Q10 10 105 10Z',blocks:['M110 87 H250 V139 H110Z','M70 149 H290 V205 H70Z','M45 215 H315 Q290 280 255 280 H105 Q70 280 45 215Z']}
};
export function resolveSeatContext(params:URLSearchParams){
 const venueId=params.get('venue'), sessionId=params.get('session'), concertId=params.get('concert');
 const session=sessionId?sessions.find(s=>s.id===sessionId):undefined;
 const invalid=(sessionId!==null&&!session)||(venueId!==null&&!venues.some(v=>v.id===venueId))||(concertId!==null&&(!session||session.concertId!==concertId))||(session&&venueId!==null&&session.venueId!==venueId);
 const venue=venues.find(v=>v.id===venueId)??venues.find(v=>v.id===session?.venueId)??venues.find(v=>v.id==='tpe-arena')??venues[0];
 const selected=invalid?undefined:session;
 const zone=seatZones.find(z=>z.id===params.get('zone'))??seatZones[0];
 return {venue,session:selected,concert:concerts.find(c=>c.id===selected?.concertId),zone,invalid:!!invalid,invalidZone:params.has('zone')&&!seatZones.some(z=>z.id===params.get('zone'))};
}
