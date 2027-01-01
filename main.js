const $ = s => document.querySelector(s), all = s => document.querySelectorAll(s);
const menu = $('#menu'), links = $('#links');
menu.onclick = () => menu.setAttribute('aria-expanded', links.classList.toggle('open'));
links.onclick = () => links.classList.remove('open');

const moves = { about: 'Talk', skills: 'Talk', projects: 'Walk', contact: 'Wave' };
all('a[href^="#"]').forEach(a => a.addEventListener('click', () =>
  dispatchEvent(new CustomEvent('avatar', { detail: moves[a.hash.slice(1)] || 'Wave' }))));

const seen = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) e.target.style.width = Math.min(100, +e.target.dataset.level) + '%';
}));
all('[data-level]').forEach(i => seen.observe(i.parentElement && i));
all('.bar').forEach(b => new IntersectionObserver(([e]) => {
  if (e.isIntersecting) b.firstElementChild.style.width = b.firstElementChild.dataset.level + '%';
}).observe(b));

if (matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches)
  all('.tilt').forEach(c => {
    c.onpointermove = e => {
      const r = c.getBoundingClientRect();
      c.style.transform = `perspective(800px) rotateY(${((e.clientX - r.left) / r.width - .5) * 8}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 8}deg)`;
    };
    c.onpointerleave = () => c.style.transform = '';
  });

$('#form').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, status = $('#status'), button = f.querySelector('button');
  button.disabled = true; status.textContent = 'Sending…';
  try {
    const r = await fetch('/contact', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': f.dataset.csrf },
      body: JSON.stringify(Object.fromEntries(new FormData(f))) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Message not sent. Reload the page and try again.');
    f.reset(); status.textContent = 'Message sent.';
  } catch (err) { status.textContent = err.message; }
  button.disabled = false;
};
