import { concerts, sessions, venues } from './concertData';
import type { Concert, EventSession, Venue } from './concertData';
export interface ConcertListing { concert: Concert; session: EventSession; venue: Venue }
export interface ConcertFilters { region: string; keyword: string; venue: string; month: string; status: string; sort: string }
export function listConcerts(filters: ConcertFilters): ConcertListing[] {
 const query = filters.keyword.trim().toLowerCase();
 return sessions.flatMap(session => {
  const concert = concerts.find(c => c.id === session.concertId);
  const venue = venues.find(v => v.id === session.venueId);
  if (!concert || !venue) return [];
  if (filters.region !== 'all' && concert.region !== filters.region) return [];
  if (filters.venue !== 'all' && venue.id !== filters.venue) return [];
  if (filters.month !== 'all' && !session.date.startsWith(filters.month)) return [];
  if (filters.status !== 'all' && session.status !== filters.status) return [];
  if (!(`${concert.artist} ${concert.title} ${venue.name}`).toLowerCase().includes(query)) return [];
  return [{concert,session,venue}];
 }).sort((a,b) => (filters.sort === 'price' ? a.session.minPrice-b.session.minPrice : 0) || a.session.date.localeCompare(b.session.date) || a.session.id.localeCompare(b.session.id));
}
export function getConcert(id: string) {
 const concert = concerts.find(c => c.id === id);
 return concert ? {concert, sessions: sessions.filter(s => s.concertId === id).sort((a,b)=>a.date.localeCompare(b.date))} : undefined;
}
