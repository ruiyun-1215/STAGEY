export function PoolFrame() {
  const url = new URL('pool.html', document.baseURI).href;
  return <>
    <iframe title="原始 Three.js 互動泳池測試" className="pool-frame" src={url} />
    <a href={url} target="_blank" rel="noopener noreferrer">另開原始泳池測試（畫面未正常載入時）</a>
  </>;
}
