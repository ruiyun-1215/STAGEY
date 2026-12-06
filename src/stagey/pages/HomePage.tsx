import { PoolScene } from '../components/PoolScene';
export function HomePage({ theme }: { theme: 'day' | 'night' }) {
  return <div className="stagey-home"><PoolScene theme={theme} /></div>;
}
