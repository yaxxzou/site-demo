// Sandra Grinschgl — design demo: shared behaviour for every page.

const isHome = document.body.classList.contains('home');

// Demo only: menu items whose pages don't exist yet (href="#") do nothing when clicked.
document.querySelectorAll('a[href="#"]').forEach(a => a.addEventListener('click', e => e.preventDefault()));

// ---------- Laptop dropdown ----------
// Opens on hover, stays open while the mouse is on the item or the panel,
// and waits a moment before closing so small mouse movements don't shut it.
// "Research Areas" itself is not a page: clicking it just opens/closes the dropdown.
document.querySelectorAll('.has-sub').forEach(li => {
  let timer;
  const open = () => { clearTimeout(timer); li.classList.add('open'); document.body.classList.add('menu-open'); };
  const close = () => { timer = setTimeout(() => { li.classList.remove('open'); document.body.classList.remove('menu-open'); }, 250); };
  li.addEventListener('mouseenter', open);
  li.addEventListener('mouseleave', close);
  li.addEventListener('focusin', open);
  li.addEventListener('focusout', close);
  li.querySelector('[data-parent]').addEventListener('click', e => {
    e.preventDefault();
    li.classList.contains('open') ? (li.classList.remove('open'), document.body.classList.remove('menu-open')) : open();
  });
});

// ---------- Phone menu ----------
const menuBtn = document.querySelector('.menu-btn');
function setMenu(open) {
  document.body.classList.toggle('mnav-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('mnav-open')));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
// Tapping the blurred page closes the menu (and doesn't follow a link hidden under the blur)
document.addEventListener('click', e => {
  if (!document.body.classList.contains('mnav-open')) return;
  if (e.target.closest('.mnav, .bar')) return;
  e.preventDefault();
  e.stopPropagation();
  setMenu(false);
}, true);
window.addEventListener('resize', () => { if (window.innerWidth > 1080) setMenu(false); });
// Choosing a page in the phone menu closes the menu
document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));

// Tapping anywhere on the "Research Areas" row (text or arrow) folds its sub-menu out / in
document.querySelectorAll('.row-btn').forEach(btn => btn.addEventListener('click', () => {
  const sub = document.getElementById(btn.getAttribute('aria-controls'));
  const open = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', String(open));
  sub.classList.toggle('open', open);
}));
// On a research page (e.g. Metacognition), the sub-menu starts open, showing the current page underlined
document.querySelectorAll('.row-btn').forEach(btn => {
  const sub = document.getElementById(btn.getAttribute('aria-controls'));
  if (sub && sub.querySelector('a.current')) { btn.setAttribute('aria-expanded', 'true'); sub.classList.add('open'); }
});

// ---------- Layout helpers ----------
// Line up the dropdown list under its menu item
function alignPanel() {
  document.querySelectorAll('.has-sub').forEach(li => {
    const ul = li.querySelector('.panel ul');
    const inner = li.querySelector('.panel-inner');
    const offset = li.querySelector('a').getBoundingClientRect().left - inner.getBoundingClientRect().left
                   - parseFloat(getComputedStyle(inner).paddingLeft);
    ul.style.marginLeft = Math.max(0, offset) + 'px';
  });
}

// HOME only: fit on one screen (laptop/desktop) by shrinking the body size step by step
function fitHome() {
  const root = document.documentElement;
  root.style.removeProperty('--fs');
  if (window.innerWidth <= 760) return;        // phones: normal scrolling
  // Start from the shared size rule (same as every other page), shrink only if Home doesn't fit
  let fs = parseFloat(getComputedStyle(document.querySelector('.prose')).fontSize);
  root.style.setProperty('--fs', fs + 'px');
  while (root.scrollHeight > window.innerHeight && fs > 14) {
    fs -= 0.25;
    root.style.setProperty('--fs', fs + 'px');
  }
}

// HOME only, phones: size the name so "PD Dr. Sandra Grinschgl" fits on one line (max 30px, min 18px)
function fitName() {
  const h1 = document.querySelector('h1'), name = h1.querySelector('.name');
  if (window.innerWidth > 760) { h1.style.removeProperty('--name-fs'); return; }
  let size = 30;
  h1.style.setProperty('--name-fs', size + 'px');
  while (name.getBoundingClientRect().width > h1.clientWidth && size > 18) {
    size -= 0.5;
    h1.style.setProperty('--name-fs', size + 'px');
  }
}

function layout() {
  if (isHome) { fitHome(); fitName(); }
  alignPanel();
}
window.addEventListener('resize', layout);
window.addEventListener('load', layout);
document.fonts.ready.then(layout);
layout();

// ---------- CV page: section index ----------
// Marks the section being read (laptop side list: red marker; phone capsule: brighter inner pill),
// and on phones shows the floating capsule only after scrolling past the page title.
const cvIndex = document.querySelector('.cv-index');
if (cvIndex) {
  const links = [...cvIndex.querySelectorAll('a')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href')));
  const title = document.querySelector('main h1');
  const strip = cvIndex.querySelector('ul');
  const isPhone = () => window.innerWidth <= 760;
  let current = -1, ticking = false;

  function update() {
    ticking = false;
    const barH = document.querySelector('.bar').offsetHeight;
    // Current section = the last one whose top has reached the upper third of the screen;
    // at the very bottom of the page, the last section
    const line = barH + window.innerHeight * 0.3;
    let idx = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) idx = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = sections.length - 1;
    if (idx !== current) {
      current = idx;
      links.forEach((a, i) => a.classList.toggle('active', i === idx));
      links.forEach((a, i) => i === idx ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
      // Phone: slide the capsule so the current name is in view (centred)
      if (isPhone()) {
        const a = links[idx];
        strip.scrollTo({ left: a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
      }
    }
    // Phone: capsule appears once the title has scrolled up under the top bar
    cvIndex.classList.toggle('show', isPhone() && title.getBoundingClientRect().bottom < barH);
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { current = -1; onScroll(); });
  update();
}

// ---------- Publications page: "copy citation" buttons ----------
// Copies the reference as plain text (no colours or formatting) and shows a ✓ for a moment.
function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(() => copyFallback(text));
  return copyFallback(text);
}
function copyFallback(text) {
  return new Promise((resolve, reject) => {      // fallback for older browsers / blocked clipboard
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
    ta.remove();
  });
}
document.querySelectorAll('.copy-cite').forEach(btn => btn.addEventListener('click', () => {
  const text = btn.parentElement.querySelector('.ref').textContent.replace(/\s+/g, ' ').trim();
  copyText(text).then(() => {
    btn.classList.add('done');
    btn.setAttribute('aria-label', 'Citation copied');
    setTimeout(() => { btn.classList.remove('done'); btn.setAttribute('aria-label', 'Copy citation'); }, 1600);
  }).catch(() => {});
}));


// ---------- Contact page: "Copy address" button ----------
// Copies the email address; the button turns green with a check and says "Copied" for a moment.
document.querySelectorAll('.copy-email').forEach(btn => btn.addEventListener('click', () => {
  const label = btn.querySelector('.lbl');
  copyText(btn.dataset.copy).then(() => {
    btn.classList.add('done'); label.textContent = 'Copied';
    setTimeout(() => { btn.classList.remove('done'); label.textContent = 'Copy address'; }, 1800);
  }).catch(() => {});
}));

// ---------- Teaching page: year filter ----------
// Builds "All · 2026 · 2025 · …" chips from the term pills. Choosing a year fades the courses not taught that
// year and outlines the matching terms in red. "Winter 2021/22" counts for both 2021 and 2022.
const yearFilter = document.querySelector('.year-filter');
if (yearFilter) {
  const yearsOf = text => {
    const m = text.match(/(\d{4})(?:\/(\d{2}))?/);
    if (!m) return [];
    return m[2] ? [m[1], m[1].slice(0, 2) + m[2]] : [m[1]];
  };
  const courses = [...document.querySelectorAll('.uni-card .cv-list > li')];
  const all = new Set();
  courses.forEach(li => li.querySelectorAll('.term').forEach(t => yearsOf(t.textContent).forEach(y => all.add(y))));
  const years = ['All', ...[...all].sort((a, b) => b - a)];
  yearFilter.innerHTML = years.map((y, i) =>
    `<button class="year-chip" type="button" data-year="${y}" aria-pressed="${i === 0}">${y}</button>`).join('');

  function show(year) {
    yearFilter.querySelectorAll('.year-chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.year === year)));
    courses.forEach(li => {
      let hit = false;
      li.querySelectorAll('.term').forEach(t => {
        const match = year !== 'All' && yearsOf(t.textContent).includes(year);
        t.classList.toggle('hit', match);
        if (match) hit = true;
      });
      li.classList.toggle('faded', year !== 'All' && !hit);
    });
    document.querySelectorAll('.uni-card').forEach(card => {
      const anyHit = [...card.querySelectorAll('.cv-list > li')].some(li => !li.classList.contains('faded'));
      card.classList.toggle('faded', !anyHit);
    });
  }
  yearFilter.addEventListener('click', e => { const b = e.target.closest('.year-chip'); if (b) show(b.dataset.year); });
}
