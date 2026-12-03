import { Link } from 'react-router-dom';
export function FeaturePage({ title, description }: { title: string; description: string }) {
  return <>
    <h1>{title}</h1>
    <p>{description}</p>
    <p className="stagey-note">功能頁面骨架 · 尚未實作，不提供真實交易或資料提交。</p>
    <Link to="/">返回泳池首頁</Link>
  </>;
}
export function NotFoundPage() {
  return <><h1>找不到頁面</h1><Link to="/">返回首頁</Link></>;
}
