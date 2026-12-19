const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
const desktop = matchMedia('(min-width: 62rem)');

function setMenu(open) {
  menu.hidden = desktop.matches;
  menu.setAttribute('aria-expanded', String(open));
  nav.hidden = !desktop.matches && !open;
}

setMenu(false);
desktop.addEventListener('change', () => setMenu(false));
menu.addEventListener('click', () => setMenu(nav.hidden));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden && !nav.hidden) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setMenu(false);
});

// Highlight the section below the sticky header.
function highlightSection() {
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  // Short sections can share the last screen. Respect the selected anchor.
  const selected = links.findIndex(link => link.hash === location.hash);
  const visible = selected > 0 && sections[selected].getBoundingClientRect().top >= 70;
  const index = atEnd ? (visible ? selected : links.length - 1) :
    sections.findLastIndex(section => section.getBoundingClientRect().top <= 110);
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightSection, { passive: true });
window.addEventListener('resize', highlightSection);
window.addEventListener('hashchange', highlightSection);
highlightSection();


// Unavailable links also appear inside project templates.
document.addEventListener('click', event => {
  if (event.target.closest('a[aria-disabled="true"]')) event.preventDefault();
});

// Native dialogs handle focus containment, Escape and focus return.
const dialog = document.querySelector('dialog');
const heading = dialog.querySelector('h2');
const content = dialog.querySelector('.content');
const controls = dialog.querySelector('.controls');
let opener;
const gallery = [...document.querySelectorAll('#design figure')];
let current = 0;

dialog.querySelector('.close').onclick = () => dialog.close();
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  content.replaceChildren();
  // Restore focus only when the browser has not already moved it.
  if (document.activeElement === document.body) opener?.focus({ preventScroll: true });
});

document.querySelectorAll('#projects article').forEach(card => {
  card.querySelector('button').onclick = () => {
    opener = card.querySelector('button');
    controls.hidden = true;
    heading.textContent = card.querySelector('h3').textContent;
    const preview = card.firstElementChild.cloneNode(true);
    const summary = card.querySelector('p').cloneNode(true);
    const details = card.querySelector('template').content.cloneNode(true);
    content.replaceChildren(preview, summary, details);
    dialog.showModal();
    dialog.scrollTop = 0;
  };
});

// The lightbox uses the same images and captions as the gallery.
function showSlide(index) {
  const previous = current;
  current = (index + gallery.length) % gallery.length;
  const figure = gallery[current];
  const image = figure.querySelector('img').cloneNode(true);
  image.style.setProperty('--slide-from', !dialog.open ? '0px' : index < previous ? '-24px' : '24px');
  image.loading = 'eager';
  heading.textContent = figure.querySelector('h3').textContent;
  content.replaceChildren(image, figure.querySelector('p').cloneNode(true),
    figure.querySelector('strong').cloneNode(true));
  controls.hidden = false;
  const counter = controls.querySelector('span');
  const title = document.createElement('span');
  title.className = 'visually-hidden';
  title.textContent = heading.textContent + ' ';
  counter.replaceChildren(title, (current + 1) + ' / ' + gallery.length);
  dialog.scrollTop = 0;
}

gallery.forEach((figure, index) => {
  figure.querySelector('button').onclick = () => {
    opener = figure.querySelector('button');
    showSlide(index);
    dialog.showModal();
  };
});
document.querySelector('#previous').onclick = () => showSlide(current - 1);
document.querySelector('#next').onclick = () => showSlide(current + 1);
dialog.addEventListener('keydown', event => {
  if (controls.hidden) return;
  if (event.key === 'ArrowLeft') showSlide(current - 1);
  if (event.key === 'ArrowRight') showSlide(current + 1);
});

// Animate only on entry. Content stays visible without JavaScript.
if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('arrive');
        observer.unobserve(entry.target);
      }
    });
  });
  document.querySelectorAll('.band h2, article, figure, .timeline').forEach(item => observer.observe(item));
}

// Turn the photograph over with a tap, click, Enter or Space.
const portrait = document.querySelector('.portrait');
const flip = portrait.querySelector('.flip');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

function turnPhoto(open) {
  portrait.classList.toggle('is-open', open);
  flip.setAttribute('aria-expanded', String(open));
  portrait.querySelector('.front').setAttribute('aria-hidden', String(open));
  portrait.querySelector('.back').setAttribute('aria-hidden', String(!open));
}

flip.addEventListener('click', () => turnPhoto(!portrait.classList.contains('is-open')));
flip.addEventListener('keydown', event => {
  if (event.key === 'Escape') turnPhoto(false);
});
flip.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !motion.matches) return;
  const box = flip.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  portrait.style.setProperty('--pitch', -y * 10 + 'deg');
  portrait.style.setProperty('--yaw', x * 12 + 'deg');
});

// Horizontal swipes change slides. Vertical scrolling and pinch zoom stay native.
let start;
content.addEventListener('touchstart', event => {
  start = !controls.hidden && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
content.addEventListener('touchcancel', () => { start = null; });
content.addEventListener('touchend', event => {
  if (!start || controls.hidden) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    showSlide(current + (dx < 0 ? 1 : -1));
  }
});
