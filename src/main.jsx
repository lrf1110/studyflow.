import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowLeft, ArrowRight, Camera, Check, ChevronDown, Heart, ImagePlus, LogOut, MessageCircle, Music2, Pause, Play, Plus, Send, Sparkles, X } from 'lucide-react';
import './styles.css';

const CATEGORIES = ['全部回忆', '约会日常', '旅行', '美食', '小小惊喜'];
const SEED = [
  { id: 'seed-1', src: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1100&q=85', title: '刚好是你', date: '2025.10.18', category: '约会日常', likes: 12, liked: false, comments: ['今天也很开心。'] },
  { id: 'seed-2', src: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1100&q=85', title: '一起看过的日落', date: '2025.09.02', category: '旅行', likes: 8, liked: false, comments: [] },
  { id: 'seed-3', src: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1100&q=85', title: '路边买的一束花', date: '2025.08.14', category: '小小惊喜', likes: 16, liked: false, comments: ['下次还要买白色的！'] },
  { id: 'seed-4', src: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=85', title: '周末的早午餐', date: '2025.07.27', category: '美食', likes: 5, liked: false, comments: [] },
  { id: 'seed-5', src: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1100&q=85', title: '去有风的地方', date: '2025.06.06', category: '旅行', likes: 21, liked: false, comments: ['想再去一次。'] },
  { id: 'seed-6', src: 'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=1100&q=85', title: '平平常常也很喜欢', date: '2025.05.20', category: '约会日常', likes: 9, liked: false, comments: [] },
];

function readStore(key, fallback) {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}
function App() {
  const [loggedIn, setLoggedIn] = useState(() => localStorage.getItem('love-wall-user') || '');
  const [name, setName] = useState(() => localStorage.getItem('love-wall-user') || '');
  const [photos, setPhotos] = useState(() => readStore('love-wall-photos', SEED));
  const [activeCategory, setActiveCategory] = useState('全部回忆');
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState('');
  const [musicOn, setMusicOn] = useState(false);
  const [toast, setToast] = useState('');
  const audioRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => { localStorage.setItem('love-wall-photos', JSON.stringify(photos)); }, [photos]);
  useEffect(() => { if (loggedIn) localStorage.setItem('love-wall-user', loggedIn); else localStorage.removeItem('love-wall-user'); }, [loggedIn]);
  useEffect(() => { if (selected) setSelected(photos.find(p => p.id === selected.id) || null); }, [photos]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 2600); return () => clearTimeout(timer); }, [toast]);

  const visiblePhotos = useMemo(() => activeCategory === '全部回忆' ? photos : photos.filter(p => p.category === activeCategory), [photos, activeCategory]);
  const totalLikes = photos.reduce((sum, photo) => sum + photo.likes, 0);

  function login(event) {
    event.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) return;
    setLoggedIn(cleaned);
  }
  function logout() { setLoggedIn(''); setName(''); }
  function uploadPhotos(event) {
    const files = Array.from(event.target.files || []).filter(file => file.type.startsWith('image/'));
    if (!files.length) return;
    Promise.all(files.map(file => new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve({ id: crypto.randomUUID(), src: reader.result, title: file.name.replace(/\.[^.]+$/, ''), date: new Date().toLocaleDateString('zh-CN').replaceAll('/', '.'), category: activeCategory === '全部回忆' ? '约会日常' : activeCategory, likes: 0, liked: false, comments: [] });
      reader.readAsDataURL(file);
    }))).then(items => { setPhotos(current => [...items.reverse(), ...current]); setToast(`收藏了 ${items.length} 张新照片`); });
    event.target.value = '';
  }
  function toggleLike(id) { setPhotos(current => current.map(photo => photo.id === id ? { ...photo, liked: !photo.liked, likes: Math.max(0, photo.likes + (photo.liked ? -1 : 1)) } : photo)); }
  function addComment(event) {
    event.preventDefault();
    if (!draft.trim() || !selected) return;
    setPhotos(current => current.map(photo => photo.id === selected.id ? { ...photo, comments: [...photo.comments, `${loggedIn || '我'}：${draft.trim()}`] } : photo));
    setDraft('');
  }
  function toggleMusic() {
    if (musicOn) { audioRef.current?.suspend(); setMusicOn(false); return; }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) { setToast('你的浏览器暂不支持背景音乐'); return; }
      if (!audioRef.current) {
        const ctx = new AudioContext();
        const master = ctx.createGain(); master.gain.value = 0.035; master.connect(ctx.destination);
        [174.61, 220, 261.63].forEach((frequency, index) => {
          const oscillator = ctx.createOscillator(); const gain = ctx.createGain();
          oscillator.type = 'sine'; oscillator.frequency.value = frequency;
          gain.gain.value = index === 0 ? 0.45 : 0.25;
          oscillator.connect(gain); gain.connect(master); oscillator.start();
        });
        audioRef.current = ctx;
      }
      audioRef.current.resume(); setMusicOn(true);
    } catch { setToast('无法播放背景音乐，请检查浏览器设置'); }
  }
  function movePhoto(direction) {
    const index = visiblePhotos.findIndex(photo => photo.id === selected?.id);
    if (index < 0 || !visiblePhotos.length) return;
    setSelected(visiblePhotos[(index + direction + visiblePhotos.length) % visiblePhotos.length]);
  }

  if (!loggedIn) return <main className="login-page"><div className="login-card"><div className="brand-mark"><Heart size={20} fill="currentColor" /></div><span className="eyebrow">A LITTLE SPACE FOR TWO</span><h1>把喜欢的日子，<br />慢慢收藏起来。</h1><p>一个只属于你们的照片角落。</p><form onSubmit={login}><label htmlFor="nickname">怎么称呼你？</label><input id="nickname" value={name} onChange={event => setName(event.target.value)} placeholder="输入昵称，例如：小满" maxLength={24} autoFocus /><button className="primary-button" type="submit">进入我们的照片墙 <ArrowRight size={17} /></button></form><small>此演示版仅在当前浏览器本地保存内容</small></div><div className="login-image" /></main>;

  return <main className="app-shell">
    <header className="topbar"><a className="wordmark" href="#top"><span className="tiny-heart"><Heart size={16} fill="currentColor" /></span>日常来信</a><nav className="top-nav"><a className="nav-active" href="#memories">我们的回忆</a><a href="#about">关于我们</a></nav><div className="top-actions"><button className={`music-button ${musicOn ? 'is-playing' : ''}`} onClick={toggleMusic} aria-label={musicOn ? '暂停背景音乐' : '播放背景音乐'}>{musicOn ? <Pause size={15} /> : <Music2 size={15} />}<span>{musicOn ? '正在播放' : '一点背景音乐'}</span></button><button className="avatar-button" title="退出登录" onClick={logout}>{loggedIn.slice(0, 1).toUpperCase()}<span className="logout-pop"><LogOut size={14} />退出</span></button></div></header>
    <section className="hero" id="top"><div className="hero-copy"><span className="eyebrow"><Sparkles size={13} /> OUR LITTLE STORY</span><h1>平凡日子里的<br /><em>闪闪发光。</em></h1><p>把每一次见面、每一顿饭、每个拥抱，都收进我们的故事里。</p><a className="scroll-link" href="#memories">往下看看 <ArrowDown size={15} /></a></div><div className="hero-photo"><img src="https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1200&q=90" alt="两个人的温柔时刻"/><div className="photo-note"><Heart size={14} fill="currentColor"/> 一起度过的每一天</div></div><div className="hero-counter"><strong>{String(photos.length).padStart(2, '0')}</strong><span>次心动<br />被好好收藏</span></div></section>
    <section className="memory-section" id="memories"><div className="section-heading"><div><span className="eyebrow">THE MEMORY WALL</span><h2>我们的回忆<span className="heading-dot">.</span></h2><p>每一张照片，都是一句没说完的喜欢。</p></div><button className="upload-button" onClick={() => fileRef.current?.click()}><ImagePlus size={17} />收藏新照片</button><input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={uploadPhotos}/></div>
      <div className="filter-row"><div className="filters">{CATEGORIES.map(category => <button key={category} className={activeCategory === category ? 'filter active-filter' : 'filter'} onClick={() => setActiveCategory(category)}>{category}</button>)}</div><span className="memory-count">{visiblePhotos.length} 个瞬间 <ChevronDown size={14}/></span></div>
      {visiblePhotos.length ? <div className="photo-grid">{visiblePhotos.map((photo, index) => <article className={`photo-card card-${index % 4}`} key={photo.id}><button className="photo-open" onClick={() => setSelected(photo)} aria-label={`查看${photo.title}`}><img src={photo.src} alt={photo.title} loading={index > 2 ? 'lazy' : 'eager'} /><span className="view-hint">打开回忆 <ArrowRight size={14}/></span></button><div className="photo-info"><div><span className="photo-date">{photo.date} <i>·</i> {photo.category}</span><h3>{photo.title || '我们的日常'}</h3></div><div className="photo-actions"><button className={photo.liked ? 'like-button liked' : 'like-button'} onClick={() => toggleLike(photo.id)} aria-label="喜欢"><Heart size={16} fill={photo.liked ? 'currentColor' : 'none'} /></button><span>{photo.likes}</span><button className="comment-count" onClick={() => setSelected(photo)} aria-label="查看评论"><MessageCircle size={15}/>{photo.comments.length}</button></div></div></article>)}</div> : <div className="empty-state"><Camera size={28}/><h3>这里还没有这类回忆</h3><p>换个分类看看，或者收藏一张新照片。</p></div>}
    </section>
    <footer id="about"><div className="footer-heart"><Heart size={15} fill="currentColor"/></div><p>给 <strong>{loggedIn}</strong> 和那个特别的人</p><span>MADE OF LITTLE MOMENTS · {totalLikes} 次喜欢</span><button onClick={logout} className="footer-logout"><LogOut size={13}/>退出登录</button></footer>
    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><div className="photo-modal" onClick={event => event.stopPropagation()}><button className="close-modal" onClick={() => setSelected(null)} aria-label="关闭"><X size={20}/></button><div className="modal-image-wrap"><img src={selected.src} alt={selected.title}/><button className="modal-arrow left" onClick={() => movePhoto(-1)} aria-label="上一张"><ArrowLeft size={18}/></button><button className="modal-arrow right" onClick={() => movePhoto(1)} aria-label="下一张"><ArrowRight size={18}/></button></div><div className="modal-details"><div className="modal-title"><span className="photo-date">{selected.date} <i>·</i> {selected.category}</span><h2>{selected.title || '我们的日常'}</h2></div><button className={selected.liked ? 'like-button liked' : 'like-button'} onClick={() => toggleLike(selected.id)}><Heart size={18} fill={selected.liked ? 'currentColor' : 'none'}/><span>{selected.likes}</span></button><div className="comments"><h3>留下的小纸条 <span>{selected.comments.length}</span></h3>{selected.comments.length ? selected.comments.map((comment, index) => <p className="comment-item" key={`${selected.id}-${index}`}>{comment}</p>) : <p className="no-comments">还没有留言，写下第一句喜欢吧。</p>}<form className="comment-form" onSubmit={addComment}><input value={draft} onChange={event => setDraft(event.target.value)} placeholder="写一句温柔的话…" maxLength={180}/><button type="submit" disabled={!draft.trim()} aria-label="发送留言"><Send size={16}/></button></form></div></div></div></div>}
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </main>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
