// ===== Pilihan (boleh kamu tambah di akhir daftar) =====
// tema: [nama, warna kertas, warna teks, warna garis, warna motif]
const THEMES = [
  ['Pink Soft','#ffe8ee','#7a1f35','#f2a9bb','#ffd3de'],
  ['Marun','#6e1a30','#ffe8ee','#c9667e','#85273f'],
  ['Cream Rose','#fff6ee','#8a3346','#e6b3a8','#fbe3da'],
  ['Cherry','#f7c6d2','#5a1427','#a8324e','#fbd9e1'],
  ['Midnight Wine','#2b0c17','#f7cdd8','#8d3a52','#431526'],
  ['Lilac','#f1e6fa','#5b2a63','#c7a4dc','#e4d0f3']
];
const BGS = [['Polos',''],['Polkadot','bg-dots'],['Gingham','bg-gingham'],['Garis','bg-stripes'],['Kertas','bg-lined'],['Glow','bg-glow'],['Hati','bg-hearts']];
const FONTS = [['Playfair',"'Playfair Display',serif"],['Dancing',"'Dancing Script',cursive"],['Caveat',"'Caveat',cursive"],['Quicksand',"'Quicksand',sans-serif"],['Pacifico',"'Pacifico',cursive"],['Ketik',"'Special Elite',monospace"]];
const ALIGNS = [['Tengah','center'],['Kiri','left'],['Kanan','right']];
const STICKERS = ['💌','🎀','🌷','🌹','🧸','💖','✨','🍓','🍒','🐰','🐱','🦋','🌙','⭐','🎂','🎉','☕','🍞','🫶','💐'];

const $ = id => document.getElementById(id);
const blank = () => ({to:'',title:'',msg:'',from:'',cap:'',p1:'',p2:'',song:'',theme:0,bg:6,font:0,align:0,st:[['🎀',50,8,15,0,0],['🌷',15,89,15,-12,0],['✨',84,10,11,0,2]],re:''});
let card = blank(), selected = -1, page = 0;
const PAGES = ['Cover','Halaman foto','Halaman pesan'];
const PHOTO = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const SONG = /^(track|album|playlist|episode)\/[A-Za-z0-9]{22}$/;

// ===== Data card <-> link =====
const b64 = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

async function encode(data){
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  if (window.CompressionStream) return 'z' + b64(await pipe(bytes, new CompressionStream('deflate-raw')));
  return 'j' + b64(bytes);
}
async function decode(code){
  let bytes = unb64(code.slice(1));
  if (code[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  else if (code[0] !== 'j') throw new Error('format');
  return clean(JSON.parse(new TextDecoder().decode(bytes)));
}
// isi link tidak dipercaya begitu saja: dibatasi & dicek dulu
function clean(d){
  const text = (v,n) => typeof v === 'string' ? v.slice(0,n) : '';
  const pick = (v,list) => Number.isInteger(v) && list[v] ? v : 0;
  const num = (v,min,max) => Math.min(max, Math.max(min, Number(v) || 0));
  const photo = v => typeof v === 'string' && v.length <= 16000 && PHOTO.test(v) ? v : '';
  return {
    cap:text(d.cap,40), p1:photo(d.p1), p2:photo(d.p2), song:SONG.test(d.song) ? d.song : '',
    to:text(d.to,40), title:text(d.title,60), msg:text(d.msg,1200), from:text(d.from,40), re:text(d.re,60),
    theme:pick(d.theme,THEMES), bg:pick(d.bg,BGS), font:pick(d.font,FONTS), align:pick(d.align,ALIGNS),
    st:(Array.isArray(d.st)?d.st:[]).slice(0,15).filter(s => Array.isArray(s) && STICKERS.includes(s[0]))
      .map(s => [s[0], num(s[1],0,100), num(s[2],0,100), num(s[3],6,35), num(s[4],-180,180), pick(s[5],PAGES)])
  };
}

// ===== Gambar card =====
function el(tag, cls, text){
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function photoFrame(src, cap, empty){
  const f = el('figure','polaroid');
  if (src) { const i = el('img'); i.src = src; i.alt = 'foto'; f.append(i); }
  else f.append(el('div','empty', empty));
  if (cap) f.append(el('figcaption','', cap));
  return f;
}
function makePage(d, n, editing){
  const page_ = el('div', 'page p' + n), paper = el('div', 'paper ' + (n === 2 ? 'bg-lined' : BGS[d.bg][1]));
  if (n === 0) {
    paper.append(el('p','for','for my favorite person'));
    paper.append(el('h2','', d.title || 'Our little book'));
    if (d.p1 || editing) paper.append(photoFrame(d.p1, '', 'foto cover'));
    paper.append(el('p','name', d.to || (editing ? 'nama dia' : 'you')));
  } else if (n === 1) {
    if (d.p2 || editing) paper.append(photoFrame(d.p2, d.cap, 'foto kenangan'));
    else paper.append(el('p','bigHeart','♡'), el('p','for', d.cap || 'you are loved'));
  } else {
    if (d.to || editing) paper.append(el('p','to','Untuk ' + (d.to || 'kamu') + ','));
    paper.append(el('p','msg', d.msg || (editing ? 'Pesanmu akan muncul di sini ♡' : '')));
    if (d.from || editing) paper.append(el('p','sign','with love, ' + (d.from || 'aku')));
  }
  page_.append(paper);
  d.st.forEach((s, i) => {
    if (s[5] !== n) return;
    const [emoji,x,y,size,rot] = s;
    const t = el('span', 'sticker' + (editing && i === selected ? ' sel' : ''), emoji);
    t.style.cssText = `left:${x}%;top:${y}%;font-size:${size}cqw;transform:translate(-50%,-50%) rotate(${rot}deg)`;
    if (editing) t.onpointerdown = ev => drag(ev, i, t, page_);
    page_.append(t);
  });
  if (editing && n) page_.addEventListener('pointerdown', () => { if (page !== n) { page = n; tabs(); } });
  return page_;
}
// kecilkan huruf sampai pesan muat di halaman
function fit(box){
  const m = box.querySelector('.msg');
  if (!m) return;
  let size = 6;
  m.closest('.page').classList.remove('long');
  m.style.fontSize = size + 'cqw';
  while (m.scrollHeight > m.clientHeight + 1 && size > 3.4) m.style.fontSize = (size -= .2) + 'cqw';
  // masih tidak muat: halamannya yang dipanjangkan
  if (m.scrollHeight > m.clientHeight + 1) m.closest('.page').classList.add('long');
}
// view: 'cover' atau 'inside'
function draw(box, d, view, editing){
  const [, bg, ink, line, soft] = THEMES[d.theme];
  const book = el('article', 'book ' + view);
  book.style.cssText = `--c-bg:${bg};--c-ink:${ink};--c-line:${line};--c-soft:${soft};font-family:${FONTS[d.font][1]};text-align:${ALIGNS[d.align][1]}`;
  const rings = el('div','rings');
  for (let i = 0; i < 7; i++) rings.append(el('i'));
  if (view === 'cover') book.append(makePage(d,0,editing), rings);
  else book.append(makePage(d,1,editing), rings, makePage(d,2,editing));
  box.replaceChildren(book);
  fit(box);
}
function setSong(box, song){
  if (box.dataset.song === song) return;
  box.dataset.song = song;
  if (!song) return box.replaceChildren();
  const f = el('iframe');
  f.src = 'https://open.spotify.com/embed/' + song;
  f.title = 'Lagu dari Spotify'; f.height = 152;
  f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen';
  box.replaceChildren(el('p','','🎵 our song'), f);
}
function parseSong(v){
  const m = v.match(/(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?|spotify:)(track|album|playlist|episode)[\/:]([A-Za-z0-9]{22})/);
  return m ? m[1] + '/' + m[2] : '';
}
// foto dipotong kotak & dikecilkan supaya muat di dalam link
async function shrink(file){
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
    for (const [px,q] of [[320,.7],[300,.6],[260,.55],[220,.5],[180,.45],[140,.4]]) {
      c.width = c.height = px;
      c.getContext('2d').drawImage(img, (img.naturalWidth-side)/2, (img.naturalHeight-side)/2, side, side, 0, 0, px, px);
      let out = c.toDataURL('image/webp', q);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q);
      if (out.length <= 11000) return out;
    }
    throw new Error('terlalu besar');
  } finally { URL.revokeObjectURL(url); }
}

// ===== Editor =====
function drag(ev, i, node, cardNode){
  page = card.st[i][5]; tabs();
  ev.preventDefault();
  selected = i; $('tools').hidden = false;
  cardNode.querySelectorAll('.sticker').forEach(n => n.classList.toggle('sel', n === node));
  node.setPointerCapture(ev.pointerId);
  node.onpointermove = m => {
    const r = cardNode.getBoundingClientRect();
    card.st[i][1] = Math.round(Math.min(96, Math.max(4, (m.clientX - r.left) / r.width * 100)));
    card.st[i][2] = Math.round(Math.min(97, Math.max(3, (m.clientY - r.top) / r.height * 100)));
    node.style.left = card.st[i][1] + '%'; node.style.top = card.st[i][2] + '%';
  };
  node.onpointerup = node.onpointercancel = () => { node.onpointermove = null; update(); };
}
function update(){
  draw($('preview'), card, page ? 'inside' : 'cover', true);
  setSong($('previewSong'), card.song);
  tabs();
  ['p1','p2'].forEach(k => document.querySelector(`[data-remove=${k}]`).hidden = !card[k]);
  $('tools').hidden = !card.st[selected];
  $('count').textContent = card.msg.length + '/1200';
  $('result').hidden = true; // link lama tidak berlaku setelah diubah
  try { localStorage.setItem('zippyloafs-draft', JSON.stringify(card)); } catch {}
}
function chips(id, names, key){
  $(id).replaceChildren(...names.map((name,i) => {
    const b = el('button','',name); b.type = 'button';
    b.setAttribute('aria-pressed', card[key] === i);
    b.onclick = () => { card[key] = i; chips(id,names,key); update(); };
    return b;
  }));
}
function tabs(){
  $('pages').replaceChildren(...PAGES.map((name,i) => {
    const b = el('button','',name); b.type = 'button';
    b.setAttribute('aria-pressed', page === i);
    b.onclick = () => { page = i; selected = -1; update(); };
    return b;
  }));
}
function openEditor(){
  show('editor'); selected = -1; page = 0;
  $('song').value = card.song ? 'https://open.spotify.com/' + card.song : '';
  ['to','title','msg','from','cap'].forEach(k => $(k).value = card[k]);
  chips('themes', THEMES.map(t => t[0]), 'theme');
  chips('bgs', BGS.map(t => t[0]), 'bg');
  chips('fonts', FONTS.map(t => t[0]), 'font');
  chips('aligns', ALIGNS.map(t => t[0]), 'align');
  $('replyNote').hidden = !card.re;
  $('replyNote').textContent = `Kamu lagi membalas “${card.re}”. Setelah jadi, kirim link balasannya ke dia ya.`;
  update();
}
const goto = {to:0, title:0, cap:1, msg:2, from:2};
Object.keys(goto).forEach(k => $(k).oninput = e => { card[k] = e.target.value; page = goto[k]; selected = -1; update(); });
$('song').oninput = e => {
  card.song = parseSong(e.target.value);
  $('songInfo').textContent = card.song ? 'Lagu terpasang ♡' : e.target.value ? 'Link belum dikenali. Pakai link open.spotify.com ya.' : 'Di Spotify: Bagikan → Salin link lagu';
  update();
};
document.querySelectorAll('[data-photo]').forEach(input => input.onchange = async () => {
  const k = input.dataset.photo, file = input.files[0];
  input.value = '';
  if (!file) return;
  try { card[k] = await shrink(file); page = k === 'p1' ? 0 : 1; update(); }
  catch { alert('Fotonya tidak bisa dibaca. Coba foto JPG atau PNG ya.'); }
});
document.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => { card[b.dataset.remove] = ''; update(); });
$('jump').onclick = e => { e.preventDefault(); $('pv').scrollIntoView({behavior:'smooth'}); };
$('stickers').replaceChildren(...STICKERS.map(s => {
  const b = el('button','',s); b.type = 'button';
  b.onclick = () => {
    if (card.st.length >= 15) return alert('Maksimal 15 stiker ya.');
    const spots = [[85,9],[86,91],[15,9],[50,92],[84,76],[16,77],[68,8],[32,92]];
    const [x,y] = spots.find(p => !card.st.some(o => o[5] === page && Math.hypot(o[1]-p[0], o[2]-p[1]) < 10)) || [50,85];
    card.st.push([s, x, y, 14, 0, page]);
    selected = card.st.length - 1; update();
  };
  return b;
}));
$('tools').onclick = e => {
  const act = e.target.dataset.act, s = card.st[selected];
  if (!act || !s) return;
  if (act === 'small') s[3] = Math.max(6, s[3] - 2);
  if (act === 'big') s[3] = Math.min(35, s[3] + 2);
  if (act === 'turn') s[4] = s[4] >= 165 ? -180 : s[4] + 15;
  if (act === 'del') { card.st.splice(selected,1); selected = -1; }
  update();
};
$('make').onclick = async () => {
  if (!card.msg.trim()) { alert('Isi pesannya dulu ya ♡'); return $('msg').focus(); }
  const url = location.href.split('#')[0] + '#c=' + await encode(card);
  $('link').value = url; $('try').href = url;
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent((card.re ? 'Aku balas card kamu 💌 ' : 'Ada buku kecil buat kamu 💌 ') + url);
  $('share').hidden = !navigator.share;
  $('fileWarn').hidden = location.protocol !== 'file:';
  $('copy').textContent = 'Salin link';
  $('longNote').hidden = url.length < 4000;
  $('wa').hidden = url.length >= 4000;
  $('result').hidden = false;
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('link').value); }
  catch { $('link').select(); document.execCommand('copy'); }
  $('copy').textContent = 'Tersalin ♡';
};
$('share').onclick = () => navigator.share({title:'Buku kecil buat kamu 💌', url:$('link').value}).catch(() => {});

// ===== Halaman baca =====
function show(id){ ['editor','reader','broken'].forEach(x => $(x).hidden = x !== id); window.scrollTo(0,0); }
function openReader(d){
  show('reader');
  $('envelope').hidden = false; $('opened').hidden = true;
  $('envText').textContent = d.to ? 'Untuk ' + d.to : 'Ada buku kecil buat kamu';
  $('reInfo').hidden = !d.re;
  $('reInfo').textContent = `💌 Ini balasan untuk card “${d.re}”`;
  $('shownSong').dataset.song = ''; $('shownSong').replaceChildren();
  $('envelope').onclick = () => {
    $('envelope').hidden = true; $('opened').hidden = false;
    let view = 'cover';
    const turn = () => {
      draw($('shown'), d, view, false);
      $('flip').textContent = view === 'cover' ? 'Buka bukunya 📖' : 'Lihat cover';
    };
    $('flip').onclick = () => { view = view === 'cover' ? 'inside' : 'cover'; turn(); if (view === 'inside') setSong($('shownSong'), d.song); };
    turn();
    for (let i = 0; i < 26; i++) {
      const h = el('span','fall',['♡','🌸','💗','✨'][i % 4]);
      h.style.cssText = `left:${Math.random()*95}%;animation-delay:${Math.random()*1.5}s;font-size:${14+Math.random()*18}px;color:#7a1f35`;
      document.body.append(h); setTimeout(() => h.remove(), 5500);
    }
  };
  $('reply').onclick = () => {
    card = {...blank(), to:d.from, from:d.to, theme:d.theme, bg:d.bg, font:d.font, re:d.title || 'card dari ' + (d.from || 'dia')};
    card.re = card.re.slice(0,60);
    history.pushState(null, '', location.href.split('#')[0]); openEditor();
  };
  $('fresh').onclick = () => { card = blank(); history.pushState(null,'',location.href.split('#')[0]); openEditor(); };
}
async function route(){
  if (location.hash.startsWith('#c=')) {
    try { openReader(await decode(location.hash.slice(3))); } catch { show('broken'); }
  } else openEditor();
}
try { const saved = localStorage.getItem('zippyloafs-draft'); if (saved) card = clean(JSON.parse(saved)); } catch {}
addEventListener('hashchange', route);
addEventListener('popstate', route);
route();
document.fonts.ready.then(() => ['preview','shown'].forEach(id => fit($(id))));
addEventListener('resize', () => ['preview','shown'].forEach(id => fit($(id))));
// hiasan melayang di belakang
for (let i = 0; i < 18; i++) {
  const s = el('span','',['♡','✿','✦','♡','🎀'][i % 5]);
  s.style.cssText = `left:${(i*37)%100}%;font-size:${12+(i*7)%20}px;animation-duration:${14+(i*5)%12}s;animation-delay:-${(i*3)%20}s`;
  $('deco').append(s);
}
