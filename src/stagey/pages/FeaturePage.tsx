import { Link, useSearchParams } from 'react-router-dom';
export function FeaturePage({ title, description }: { title: string; description: string }) {
  const [params] = useSearchParams();
  const region = params.get('region');
  return <>
    <h1>{title}</h1>
    {title === 'Concerts' && <p>{region === 'western' ? '歐美演唱會' : region === 'asian' ? '日韓演唱會' : '所有演唱會'}</p>}
    <p>{description}</p>
    <p className="stagey-note">功能頁面骨架 · 尚未實作，不提供真實交易或資料提交。</p>
    <Link to="/">返回泳池首頁</Link>
  </>;
}
export function NotFoundPage() {
  return <><h1>找不到頁面</h1><Link to="/">返回首頁</Link></>;
}
