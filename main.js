/* yang — vision & plan: builds the track from content.js, then runs it.
   The track is pinned from the first screen; the vertical scroll moves it sideways (a sideways swipe on the
   track moves the page in step). Scroll logic and ruler follow the aircord renewal demo 01 (v1.js). */
(() => {
  'use strict';
  const D = window.YANG;
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const raf = fn => { let q = 0; return () => { if (!q) q = requestAnimationFrame(() => { q = 0; fn(); }); }; };
  const n2 = i => String(i).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
  // bilingual text: both languages ship, html[data-lang] shows one
  const L = o => o == null ? '' : typeof o === 'string' ? fmt(o)
    : `<span class="l-ko">${fmt(o.ko)}</span><span class="l-ja" lang="ja">${fmt(o.ja)}</span>`;

  /* ---------------- build ---------------- */
  // panels carry id="p-<name>" while links and the URL use #<name>, so the browser's own fragment scroll
  // (which would move the track on its own after load) never finds a target
  const blk = b => `<div class="blk">${b.h ? `<h4>${L(b.h)}</h4>` : ''}${(b.p || []).map(p => `<p>${L(p)}</p>`).join('')}${
    b.li ? `<ul>${b.li.map(x => `<li>${L(x)}</li>`).join('')}</ul>` : ''}</div>`;

  const LOGO = { claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini', genspark: 'Genspark', grok: 'Grok' };
  // what sits in the middle of a page (content.js → mid)
  const mid = m => {
    if (!m) return '';
    let h = '';
    if (m.logos) h += `<div class="logos">${m.logos.map(n => `<svg role="img" aria-label="${LOGO[n]}"><use href="#lg-${n}"/></svg>`).join('')}</div>`;
    if (m.seq) h += `<p class="seq">${m.seq.map(esc).join('<span class="sep" aria-hidden="true">-</span>')}</p>`;
    if (m.t) h += `<p class="mid-t">${esc(m.t)}</p>`;
    if (m.link) h += `<p class="mid-s"><a href="${esc(m.link.href)}" target="_blank" rel="noopener">${esc(m.link.text)}</a></p>`;
    if (m.note) h += `<p class="mid-s"><span class="nt-l">${L(m.note.label)}</span><span class="nt-t">${L(m.note.text)}</span></p>`;
    if (m.img) {
      const i = m.img;
      const img = `<img src="${esc(i.src)}" width="${i.w}" height="${i.h}" alt="${esc(i.alt)}" decoding="async">`;
      h += i.href
        ? `<a class="media" href="${esc(i.href)}" target="_blank" rel="noopener">${img}</a>`
        : `<button type="button" class="media" data-zoom="${esc(i.src)}" aria-label="Enlarge image">${img}</button>`;
    }
    return `<div class="mid">${h}</div>`;
  };

  // plan roadmap: one horizontal timeline (now → 1 / 3 / 5 years, spaced to scale) + claims and evidence
  const kwList = list => `<ul class="kw">${list.map(k => `<li>${L(k)}</li>`).join('')}</ul>`;
  const road = r => {
    if (!r) return '';
    const steps = [{ y: 0 }].concat(r.steps), last = steps[steps.length - 1].y;
    const tl = `<div class="tl" style="--last: ${last}">${steps.map((st, i) => `
        <div class="tl-n${st.y ? '' : ' tl-0'}" style="--span: ${i < steps.length - 1 ? steps[i + 1].y - st.y : 0}">
          <p class="tl-y">${st.y ? `<span class="n">${st.y}</span><span class="u">${L(D.ui.yr)}</span>` : ''}<span class="yr">${D.ui.start + st.y}</span></p>
          <span class="dot" aria-hidden="true"></span>
          ${st.kw ? kwList(st.kw) : ''}
        </div>`).join('')}
      </div>`;
    const why = `<div class="why"><div><p class="rl">${L(D.ui.claim)}</p>${kwList(r.claim)}</div><div><p class="rl">${L(D.ui.proof)}</p>${kwList(r.proof)}</div></div>`;
    return tl + why;
  };

  // l3 = on wide screens no paragraph of the page runs past three lines (its block widens instead)
  const topic = (it, j, prose) => `
    <article class="pg ${prose ? 'pg-prose' : 'pg-plan'}${it.half ? ' pg-half' : ''}${prose || it.lines3 ? ' l3' : ''}${it.mid && it.mid.img ? ' has-media' : ''}" id="p-${it.id}" aria-labelledby="${it.id}-h">
      <h3 class="head" id="${it.id}-h"><span class="num" aria-hidden="true">${n2(j + 1)}</span><span class="sr-only">${n2(j + 1)} </span><span class="sub">${L(it.title)}</span></h3>
      ${mid(it.mid)}
      <div class="body">${it.blocks.map(blk).join('')}</div>
      ${road(it.road)}
    </article>`;

  const divider = P => `
    <section class="pg pg-part" id="p-${P.id}" aria-labelledby="${P.id}-h">
      <h2 class="head" id="${P.id}-h"><span class="num">${L(P.heading.num)}</span><span class="sub">${L(P.heading.title)}</span></h2>
      ${P.common ? `<dl class="common">${P.common.map(r => `<div><dt>${L(r.label)}</dt><dd>${r.kw.map(k => `<span>${L(k)}</span>`).join('')}</dd></div>`).join('')}</dl>` : ''}
    </section>`;

  const track = $('#track'), ticksEl = $('#ticks'), stage = $('#stage'), flow = $('#flow'), hint = $('#hint');
  track.innerHTML = `
    <section class="pg pg-intro" id="p-top" aria-label="Intro">
      <p class="kicker">${esc(D.intro.kicker)}</p>
      <h1 class="wm">yang</h1>
    </section>`
    + D.parts.map(P => (P.heading ? divider(P) : '') + P.items.map((it, j) => topic(it, j, !P.heading)).join('')).join('');

  // where each part starts (a part with a heading starts on its own page)
  const partStart = P => P.heading ? P.id : P.items[0].id;
  $('#links').innerHTML = D.parts.map(P => `<a href="#${partStart(P)}" data-go="${partStart(P)}" data-part="${P.id}">${L(P.label)}</a>`).join('');
  hint.innerHTML = `<span class="h-touch">${L(D.ui.hintTouch)}</span><span class="h-mouse">${L(D.ui.hintMouse)}</span> →`;

  // ruler: equal cells — part name, then its numbers; the A moves over the cell of the page in view
  const cells = [];
  D.parts.forEach(P => {
    cells.push({ html: L(P.label), go: partStart(P), page: P.heading ? P.id : null, grp: true });
    P.items.forEach((it, j) => cells.push({ html: n2(j + 1), go: it.id, page: it.id, aria: it.title.ko }));
  });
  ticksEl.innerHTML = cells.map((c, i) =>
    `<button type="button" class="tick${c.grp ? ' grp' : ''}" data-go="${c.go}" data-k="${i}"${c.aria ? ` aria-label="${esc(c.html)} ${esc(c.aria)}"` : ''}><span>${c.html}</span></button>`).join('')
    + '<svg class="scrub" id="scrub" viewBox="0 0 122.49 100" aria-hidden="true"><use href="#mark"/></svg>';

  /* ---------------- run ---------------- */
  const panel = id => document.getElementById(`p-${id}`);
  const scrub = $('#scrub'), introEl = panel('top');
  const ticks = $$('.tick', ticksEl);
  const navLinks = $$('#links a');
  const pages = $$('.pg', track);
  const cellOf = {}, partOf = {};
  cells.forEach((c, i) => { if (c.page) cellOf[c.page] = i; });
  D.parts.forEach(P => { if (P.heading) partOf[P.id] = P.id; P.items.forEach(it => { partOf[it.id] = P.id; }); });
  let dist = 0, top0 = 0, speed = 1, cur = -2, part = '', setAt = 0, tk = -1;

  // left edge of an element inside the track, in track scroll coordinates
  const xOf = el => el.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
  const pid = el => el.id.slice(2);

  const wide = matchMedia('(min-width: 720px)');

  // lines of a paragraph, ignoring the small baseline shifts between Latin (Aircord) and CJK glyphs
  function lines(el) {
    const r = document.createRange();
    r.selectNodeContents(el);
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const tops = [...r.getClientRects()].filter(q => q.width > 0.5).map(q => q.top).sort((a, b) => a - b);
    let n = 0, last = -1e9;
    for (const t of tops) if (t - last > fs * 0.6) { n++; last = t; }
    return n;
  }
  // widen a text block until no paragraph runs past three lines and each list item sits on one line
  // (text unchanged, no breaks added)
  function toThree(b) {
    const els = $$('p, li', b);
    const bad = () => els.some(el => lines(el) > (el.tagName === 'LI' ? 1 : 3));
    if (!bad()) return;
    let lo = b.offsetWidth, hi = lo;
    while (bad() && hi < 12000) { lo = hi; hi = Math.round(hi * 1.6); b.style.width = `${hi}px`; }
    for (let i = 0; i < 14 && hi - lo > 3; i++) {
      const m = Math.round((lo + hi) / 2);
      b.style.width = `${m}px`;
      if (bad()) lo = m; else hi = m;
    }
    b.style.width = `${hi}px`;
  }

  // make each page fit its height on its own: widen its tallest text block first (up to a comfortable
  // line length), then lower that page's type scale; as a last resort the page scrolls inside
  function fitPage(pg) {
    pg.classList.remove('squeeze');
    pg.style.removeProperty('--k');
    const blks = $$('.blk', pg);
    blks.forEach(b => b.style.removeProperty('width'));
    const l3 = wide.matches && pg.classList.contains('l3');
    if (l3) blks.forEach(toThree);
    const over = () => {
      const r = pg.getBoundingClientRect(), bottom = r.bottom - parseFloat(getComputedStyle(pg).paddingBottom) + 1;
      return [...pg.children].some(c => c.getBoundingClientRect().bottom > bottom);
    };
    if (!over() || !blks.length) return;
    const pad = parseFloat(getComputedStyle(pg).paddingLeft);
    for (let guard = 0; !l3 && over() && guard < 80; guard++) {
      const tall = blks.reduce((a, b) => (b.offsetHeight > a.offsetHeight ? b : a));
      const maxW = Math.min(innerWidth - pad * 2, parseFloat(getComputedStyle(tall).fontSize) * 40);
      const w = tall.offsetWidth;
      if (w >= maxW - 1) break;
      tall.style.width = `${Math.min(maxW, w + 24)}px`;
    }
    let k = 1;
    while (over()) {
      if (k <= 0.72) { pg.classList.add('squeeze'); break; }
      k = Math.round((k - 0.04) * 100) / 100;
      pg.style.setProperty('--k', String(k));
    }
  }
  const fit = () => pages.forEach(fitPage);

  function layout() {
    fit();
    dist = Math.max(0, track.scrollWidth - track.clientWidth);
    flow.style.height = reduced ? '' : `${stage.offsetHeight + dist / speed}px`;
    top0 = flow.getBoundingClientRect().top + scrollY;
    fromPage();
  }

  // page scroll → track
  const fromPage = raf(() => {
    if (reduced) { sync(); return; }
    const x = clamp((scrollY - top0) * speed, 0, dist);
    if (Math.abs(track.scrollLeft - x) > 0.5) { setAt = performance.now(); track.scrollLeft = x; }
    sync();
  });
  // track (swipe / trackpad sideways) → page
  track.addEventListener('scroll', () => {
    if (performance.now() - setAt < 120) { sync(); return; }   // our own write
    if (!reduced) scrollTo(0, top0 + track.scrollLeft / speed);
    sync();
  }, { passive: true });

  function sync() {
    // the ruler comes up with the scroll: hidden on the intro, in place once half the intro has gone by
    const t = clamp(track.scrollLeft / Math.max(1, introEl.offsetWidth * 0.5), 0, 1);
    if (Math.abs(t - tk) > 0.001) { tk = t; stage.style.setProperty('--tk', t.toFixed(3)); stage.classList.toggle('intro-on', t < 0.05); }
    if (track.scrollLeft > 40) hint.classList.add('gone');

    // the page in view = the last one whose left edge has passed a quarter of the screen
    const x = track.scrollLeft + track.clientWidth * 0.25;
    let pg = null;
    for (const el of pages) if (xOf(el) <= x) pg = el;
    const id = pg && pg !== introEl ? pid(pg) : '';
    const p = partOf[id] || '';
    if (p !== part) { part = p; navLinks.forEach(a => a.classList.toggle('on', a.dataset.part === p)); }
    const k = id in cellOf ? cellOf[id] : -1;
    if (k === cur) return;
    if (cur >= 0) ticks[cur].classList.remove('on');
    cur = k;
    scrub.classList.toggle('on', k >= 0);
    if (k < 0) return;
    ticks[k].classList.add('on');
    scrub.style.left = `${((k + 0.5) / ticks.length) * 100}%`;
  }

  function goX(x, smooth = true) {
    x = clamp(x, 0, dist);
    if (reduced) { track.scrollTo({ left: x, behavior: 'auto' }); return; }
    scrollTo({ top: top0 + x / speed + (x > 0 ? 1 : 0), behavior: smooth ? 'smooth' : 'auto' });
  }
  function go(id, smooth = true) {
    const el = id === 'top' ? null : panel(id);
    goX(el ? xOf(el) : 0, smooth);
  }

  /* image, enlarged (images without a link) */
  const lb = $('#lb'), lbImg = $('#lbImg');
  let lbFrom = null, lbT = 0;
  function openLb(btn) {
    clearTimeout(lbT);
    lbFrom = btn;
    const img = $('img', btn);
    lbImg.src = btn.dataset.zoom;
    lbImg.alt = img ? img.alt : '';
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('on'));
    $('#lbClose').focus({ preventScroll: true });
  }
  function closeLb() {
    if (lb.hidden) return;
    lb.classList.remove('on');
    lbT = setTimeout(() => { lb.hidden = true; lbImg.removeAttribute('src'); }, 300);
    if (lbFrom) lbFrom.focus({ preventScroll: true });
  }
  lb.addEventListener('click', closeLb);
  lb.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  lb.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

  document.addEventListener('click', e => {
    const z = e.target.closest('[data-zoom]');
    if (z) { openLb(z); return; }
    const a = e.target.closest('[data-go]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(a.dataset.go);
    if (a.tagName === 'BUTTON') a.blur();
    history.replaceState(history.state, '', a.dataset.go === 'top' ? location.pathname : `#${a.dataset.go}`);
  });

  // ← → : one page at a time (a page wider than the screen also stops at its end)
  addEventListener('keydown', e => {
    if (!lb.hidden) { if (e.key === 'Escape') closeLb(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const x = track.scrollLeft, cw = track.clientWidth, xs = [];
    pages.forEach(el => { const l = xOf(el); xs.push(l); if (el.offsetWidth > cw + 8) xs.push(l + el.offsetWidth - cw); });
    const next = e.key === 'ArrowRight' ? xs.find(v => v > x + 4) : [...xs].reverse().find(v => v < x - 4);
    goX(next == null ? (e.key === 'ArrowRight' ? dist : 0) : next);
    e.preventDefault();
  });

  /* ---------------- language ---------------- */
  function setLang(l, keep = true) {
    // keep the reader on the same page when the text length changes
    let anchor = null;
    if (keep) {
      const x = track.scrollLeft;
      for (const el of pages) if (xOf(el) <= x + 1) anchor = el;
      if (anchor) anchor = { el: anchor, f: (x - xOf(anchor)) / Math.max(1, anchor.offsetWidth) };
    }
    root.dataset.lang = l;
    root.lang = l;
    try { localStorage.setItem('yang-lang', l); } catch (e) { /* storage blocked */ }
    $$('[data-set-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setLang === l)));
    layout();
    if (anchor) {
      const x = clamp(xOf(anchor.el) + anchor.f * anchor.el.offsetWidth, 0, dist);
      setAt = performance.now();
      track.scrollLeft = x;
      if (!reduced) scrollTo(0, top0 + x / speed);
      cur = -2; sync();
    }
  }
  $$('[data-set-lang]').forEach(b => b.addEventListener('click', () => {
    const l = b.dataset.setLang;
    setLang(l);
    // the other script's glyph subsets load on demand: fit again once they have arrived
    document.fonts.ready.then(() => { if (root.dataset.lang === l) setLang(l); });
  }));
  setLang(root.dataset.lang === 'ja' ? 'ja' : 'ko', false);

  // opened with #name: go there, and again once fonts have settled, until the reader scrolls
  let pending = decodeURIComponent(location.hash.slice(1));
  if (!pending || !panel(pending)) pending = '';
  const settle = () => { layout(); if (pending) go(pending, false); cur = -2; sync(); };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, () => { pending = ''; }, { passive: true, once: true }));

  addEventListener('scroll', fromPage, { passive: true });
  addEventListener('resize', raf(() => { layout(); cur = -2; sync(); }));
  addEventListener('load', settle);
  if (document.fonts) document.fonts.ready.then(settle);
})();
