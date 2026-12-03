import './shell.css';

const routes = [
  { id: 'home', label: '泳池首頁', title: "Hi, I'm STAGEY.", description: 'Your next stage starts here.' },
  { id: 'concerts', label: '演唱會購票', title: 'Concerts', description: '歐美、日韓演唱會、活動詳情及模擬購票。' },
  { id: 'seat-view', label: '座位視角', title: 'Seat View', description: '場館、虛擬 3D 座位及現場照片。' },
  { id: 'exchange', label: '官方讓票', title: 'Ticket Exchange', description: '讓票交流、收票申請及官方轉讓。' },
  { id: 'lost-found', label: '失物招領', title: 'Lost & Found', description: '依演唱會及場館查詢、發布及認領物品。' },
  { id: 'account', label: '會員中心', title: 'My STAGEY', description: '我的票券、讓票、照片、公告及通知。' },
] as const;

const root = document.querySelector<HTMLDivElement>('#stagey-root');
if (!root) throw new Error('STAGEY root not found');
root.innerHTML = `
  <header class="stagey-header">
    <a class="brand" href="#/">STAGEY.</a>
    <nav aria-label="主要導覽"></nav>
  </header>
  <main id="stagey-main" tabindex="-1"></main>
  <footer>STAGEY · 系統分析與設計課堂 DEMO · 非拓元官方服務</footer>
`;
const nav = root.querySelector('nav')!;
const main = root.querySelector<HTMLElement>('main')!;
for (const route of routes) {
  const link = document.createElement('a');
  link.href = route.id === 'home' ? '#/' : '#/' + route.id;
  link.dataset.route = route.id;
  link.textContent = route.label;
  nav.append(link);
}

let activeRoute = '';
function render() {
  const id = location.hash.slice(1).replace(/^\//, '');
  const route = routes.find(item => item.id === (id || 'home'));
  if (!route) {
    activeRoute = '';
    main.replaceChildren();
    const heading = document.createElement('h1');
    heading.textContent = '找不到頁面';
    const back = document.createElement('a');
    back.href = '#/';
    back.textContent = '返回首頁';
    main.append(heading, back);
    nav.querySelectorAll('a').forEach(link => link.removeAttribute('aria-current'));
    document.title = '找不到頁面 | STAGEY';
    main.focus();
    return;
  }
  if (activeRoute === route.id) return;
  const initial = activeRoute === '';
  activeRoute = route.id;
  document.title = route.title + ' | STAGEY';
  nav.querySelectorAll('a').forEach(link => {
    if (link.dataset.route === route.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  // Removing the iframe destroys its browsing context, including the legacy
  // simulation's global listeners and animation loop. Returning creates a fresh one.
  main.replaceChildren();
  const heading = document.createElement('h1');
  heading.textContent = route.title;
  const description = document.createElement('p');
  description.textContent = route.description;
  main.append(heading, description);
  if (route.id === 'home') {
    const note = document.createElement('p');
    note.className = 'stagey-note';
    note.textContent = 'V0.0-B1 · 原始泳池相容性測試區，尚未套用正式視覺。';
    const frame = document.createElement('iframe');
    frame.title = '原始 Three.js 互動泳池測試';
    frame.className = 'pool-frame';
    frame.src = new URL('pool.html', document.baseURI).href;
    const direct = document.createElement('a');
    direct.href = frame.src;
    direct.target = '_blank';
    direct.rel = 'noopener noreferrer';
    direct.textContent = '另開原始泳池測試（畫面未正常載入時）';
    main.append(note, frame, direct);
  } else {
    const note = document.createElement('p');
    note.className = 'stagey-note';
    note.textContent = '功能頁面骨架 · 尚未實作，不提供真實交易或資料提交。';
    const back = document.createElement('a');
    back.href = '#/';
    back.textContent = '返回泳池首頁';
    main.append(note, back);
  }
  if (!initial) main.focus();
}
window.addEventListener('hashchange', render);
render();
