const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
const desktop = matchMedia('(min-width: 70rem)');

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
  const distance = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  document.documentElement.style.setProperty("--progress", Math.min(1, Math.max(0, scrollY / distance)));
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
const dialog = document.querySelector('dialog[aria-labelledby="dialog-title"]');
const heading = dialog.querySelector('h2');
const content = dialog.querySelector('.content');
let opener;
dialog.querySelector('.close').onclick = () => dialog.close();
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  content.replaceChildren();
  // Restore focus only when the browser has not already moved it.
  if (document.activeElement === document.body) opener?.focus({ preventScroll: true });
});

document.querySelectorAll('#projects article').forEach(card => {
  card.querySelector('.details').onclick = () => {
    opener = card.querySelector('.details');
    heading.textContent = card.querySelector('h3').textContent;
    const preview = card.firstElementChild.cloneNode(true);
    const details = card.querySelector('template').content.cloneNode(true);
    content.replaceChildren(preview, details);
    dialog.showModal();
    dialog.scrollTop = 0;
  };
});

const copyEmail = document.querySelector('.copy-email');
const originalLabel = copyEmail.textContent;
let resetLabel;
copyEmail.onclick = async () => {
  const email = document.querySelector('a[href^="mailto:"]');
  try {
    await navigator.clipboard.writeText(email.textContent);
    copyEmail.textContent = copyEmail.dataset.done;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    copyEmail.textContent = copyEmail.dataset.fallback;
  }
  clearTimeout(resetLabel);
  resetLabel = setTimeout(() => copyEmail.textContent = originalLabel, 2400);
};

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
  document.querySelectorAll('.band h2, article, .roles details, .credential, .timeline, .school, .stamp, #experience .bouquet').forEach(item => observer.observe(item));
}

// Turn the photograph over with a tap, click, Enter or Space.
const portrait = document.querySelector('.portrait');
const flip = portrait.querySelector('.flip');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

// Each visit to the back of the photo shows the next handwritten note.
const notes = [...portrait.querySelectorAll('.back p')];
const printCard = portrait.querySelector('.print');
let noteIndex = -1;
let startX = null;
let drag = 0;
let turns = 0;
let ignoreClick = false;

function turnPhoto(open, direction = 1) {
  if (open === portrait.classList.contains('is-open')) return;
  turns += direction;
  printCard.style.setProperty('--turn', turns * 180 + 'deg');
  if (open) {
    noteIndex = (noteIndex + 1) % notes.length;
    notes.forEach((note, i) => note.hidden = i !== noteIndex);
  }
  portrait.classList.toggle('is-open', open);
  flip.setAttribute('aria-expanded', String(open));
  flip.setAttribute('aria-label', open ? flip.dataset.close : flip.dataset.open);
  portrait.querySelector('.front').setAttribute('aria-hidden', String(open));
  portrait.querySelector('.back').setAttribute('aria-hidden', String(!open));
}

flip.addEventListener('click', event => {
  if (ignoreClick && event.detail) {
    event.stopPropagation();
    return;
  }
  turnPhoto(!portrait.classList.contains('is-open'));
});
flip.addEventListener('keydown', event => {
  if (event.key === 'Escape') turnPhoto(false);
});

// Follow horizontal drags while leaving vertical scrolling to the browser.
flip.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  ignoreClick = false;
  drag = 0;
  startX = event.clientX;
  flip.setPointerCapture(event.pointerId);
});

flip.addEventListener('pointermove', event => {
  if (!event.isPrimary) return;
  if (startX !== null) {
    const delta = event.clientX - startX;
    if (Math.abs(delta) < 8 && !ignoreClick) return;
    ignoreClick = true;
    drag = Math.max(-1, Math.min(1, delta / flip.offsetWidth));
    if (motion.matches) {
      const angle = turns * 180;
      printCard.classList.add('dragging');
      printCard.style.transform = 'rotateY(' + (angle + drag * 165) + 'deg)';
    }
    return;
  }
  if (event.pointerType !== 'mouse' || !motion.matches) return;
  const box = flip.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  portrait.style.setProperty('--pitch', -y * 10 + 'deg');
  portrait.style.setProperty('--yaw', x * 12 + 'deg');
});

function endDrag(event) {
  if (!event.isPrimary || startX === null) return;
  startX = null;
  const changeSide = event.type === 'pointerup' && Math.abs(drag) > .16;
  if (changeSide) {
    turnPhoto(!portrait.classList.contains('is-open'), Math.sign(drag));
    celebrate(flip);
  }
  printCard.style.removeProperty('transform');
  printCard.classList.remove('dragging');
}
flip.addEventListener('pointerup', endDrag);
flip.addEventListener('pointercancel', endDrag);
flip.addEventListener('lostpointercapture', endDrag);


// Small hearts and stars scatter from a tap or keyboard activation.
function celebrate(target) {
  if (!motion.matches) return;
  const box = target.getBoundingClientRect();
  const x = box.right - Math.min(22, box.width / 4);
  const y = box.top + Math.min(20, box.height / 2);
  for (let i = 0; i < 7; i++) {
    const spark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const icon = document.createElementNS(spark.namespaceURI, 'use');
    icon.setAttribute('href', i % 3 ? '#star' : '#heart');
    spark.append(icon);
    spark.classList.add('spark');
    spark.setAttribute('aria-hidden', 'true');
    spark.style.left = x + 'px';
    spark.style.top = y + 'px';
    const angle = Math.PI * (1.08 + i * .14);
    const distance = i % 2 ? 76 : 55;
    spark.style.setProperty('--dx', Math.cos(angle) * distance + 'px');
    spark.style.setProperty('--dy', Math.sin(angle) * distance + 'px');
    document.body.append(spark);
    setTimeout(() => spark.remove(), 750);
  }
}

document.addEventListener('click', event => {
  const target = event.target.closest('.flip, .filters button, .copy-email, summary');
  if (target) celebrate(target);
});

document.querySelectorAll('.timeline li').forEach((item, i) => {
  item.style.setProperty('--lag', i * 42 + 'ms');
});

const slideIntervalMs = 8000;

function setupPlayback(gallery, list, viewer, count, step) {
  const arrows = gallery.querySelector('.slide-arrows');
  arrows.hidden = count < 2;
  arrows.querySelectorAll('button').forEach(button => {
    button.onclick = () => step(Number(button.dataset.step));
  });
  // Only the preview carousel rotates. A manual pause survives other interactions.
  const counter = gallery.querySelector('.cert-actions span');
  let timer;
  let inView = false;
  let hovered = false;
  let touching = false;
  let paused = !motion.matches;

  function scheduleSlide() {
    clearTimeout(timer);
    const reading = gallery.querySelector(':focus-visible');
    const play = count > 1 && inView && !document.hidden && !viewer.open &&
      !paused && !hovered && !touching && !reading;
    counter?.setAttribute('aria-live', play ? 'off' : 'polite');
    if (play) timer = setTimeout(() => step(1), slideIntervalMs);
  }

  function setPaused(value) {
    paused = value;
    scheduleSlide();
  }
  list.addEventListener('keydown', event => {
    if (event.key !== ' ' || event.target.closest('button')) return;
    event.preventDefault();
    if (!event.repeat) setPaused(!paused);
  });
  motion.addEventListener('change', () => {
    if (!motion.matches) setPaused(true);
  });
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    scheduleSlide();
  });
  visibility.observe(list);
  document.addEventListener('visibilitychange', scheduleSlide);
  gallery.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') hovered = true;
    scheduleSlide();
  });
  gallery.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') hovered = false;
    scheduleSlide();
  });
  gallery.addEventListener('touchstart', () => {
    touching = true;
    scheduleSlide();
  }, { passive: true });
  function releaseTouch(event) {
    touching = event.touches.length > 0;
    scheduleSlide();
  }
  gallery.addEventListener('touchend', releaseTouch);
  gallery.addEventListener('touchcancel', releaseTouch);
  gallery.addEventListener('focusin', scheduleSlide);
  gallery.addEventListener('focusout', () => queueMicrotask(scheduleSlide));
  setPaused(paused);

  return scheduleSlide;
}

function setupSwipe(stage, step) {
  let touch;
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  stage.addEventListener('touchcancel', () => touch = null);
  stage.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });
}

function setupEdgeHover(gallery, viewer, step) {
  // Move once per edge entry. Ignore brief crossings, touch and the open viewer.
  let edge = 0;
  let dwell;
  function resetEdge() {
    clearTimeout(dwell);
    edge = 0;
    delete gallery.dataset.edge;
  }
  gallery.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || viewer.open || event.buttons) return;
    if (event.target.closest('.sticker-swap, .slide-arrows')) return resetEdge();
    const bounds = gallery.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const zone = Math.min(115, bounds.width * .16);
    const next = x < zone ? -1 : x > bounds.width - zone ? 1 : 0;
    if (edge === next) return;
    resetEdge();
    if (!next) return;
    edge = next;
    gallery.dataset.edge = edge < 0 ? 'left' : 'right';
    dwell = setTimeout(() => {
      if (!viewer.open && !document.hidden && gallery.matches(':hover')) step(edge);
    }, 320);
  });
  gallery.addEventListener('pointerleave', resetEdge);
  gallery.addEventListener('pointerdown', resetEdge);
  window.addEventListener('blur', resetEdge);
  return resetEdge;
}

// The same timer rules apply to projects and certificates.
// Keep the outgoing and incoming cards on one moving strip, including at wraparound.
function createSlideTransition(cards, gap = 0) {
  const moving = new Map();
  let current;

  function stop() {
    moving.forEach(animation => animation.cancel());
    moving.clear();
  }
  motion.addEventListener('change', stop);

  return (next, direction = 0) => {
    if (current === next && direction) return;
    const previous = current;
    current = next;
    const slide = previous && previous !== next && direction && motion.matches;
    const starts = new Map();
    if (slide) {
      // Pick up in-flight slides at their actual positions on quick swipes or reversals.
      for (const item of moving.keys()) {
        const transform = getComputedStyle(item).transform;
        if (transform !== 'none') starts.set(item, new DOMMatrixReadOnly(transform).m41);
      }
    }
    stop();
    cards.forEach(card => { card.inert = card !== next; });
    if (!slide) return;

    const stride = next.getBoundingClientRect().width + gap;
    const start = starts.get(previous) || 0;
    const distance = start + direction * stride;
    starts.set(previous, start);
    starts.set(next, distance);
    const frame = x => ({ transform: 'translate3d(' + x + 'px,0,0)', visibility: 'visible' });
    for (const [item, x] of starts) {
      const animation = item.animate([frame(x), frame(x - distance)], {
        duration: 560, easing: 'cubic-bezier(.42, 0, .18, 1)'
      });
      moving.set(item, animation);
      animation.onfinish = () => {
        if (moving.get(item) === animation) moving.delete(item);
      };
    }
  };
}


function setupProjects() {
  const area = document.querySelector('#projects .wrap');
  const track = area.querySelector('.grid');
  const cards = [...track.querySelectorAll('article')];
  const transition = createSlideTransition(cards, 26);
  const filters = area.querySelectorAll('[data-filter]');
  const resetEdge = setupEdgeHover(track, dialog, step);
  let visible = cards;
  let index = 0;

  track.setAttribute('role', 'group');
  track.setAttribute('aria-label', 'Projects. Hover near an edge, swipe, or use arrow keys to browse.');
  track.classList.add('sliding');
  const schedule = setupPlayback(area, track, dialog, cards.length, step);

  function show(next, direction = 0) {
    index = (next + visible.length) % visible.length;
    transition(visible[index], direction);
    schedule();
  }

  function step(direction) {
    if (dialog.open) return;
    show(index + direction, direction);
  }

  filters.forEach(button => {
    button.onclick = () => {
      resetEdge();
      filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      visible = cards.filter(card => button.dataset.filter === 'all' ||
        card.dataset.kind === button.dataset.filter);
      show(0, 1);
    };
  });
  area.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    resetEdge();
    const moveFocus = track.contains(document.activeElement);
    step(event.key === 'ArrowLeft' ? -1 : 1);
    if (moveFocus) visible[index].querySelector('.details').focus({ preventScroll: true });
  });
  dialog.addEventListener('close', schedule);
  setupSwipe(track, step);
  show(0);
}

setupProjects();

// Certificate previews and full-screen slideshow.
const gallery = document.querySelector('.certificate-gallery');
const certificates = [...gallery.querySelectorAll('.certificate-list a')];
if (certificates.length) setupCertificates();

function setupCertificates() {
  const list = gallery.querySelector('.certificate-list');
  const viewer = document.querySelector('#certificate-viewer');
  const stage = viewer.querySelector('.cert-stage');
  const title = viewer.querySelector('h2');
  const original = viewer.querySelector('a');
  const count = certificates.length;
  const previewSlide = createSlideTransition(certificates, 38);
  const images = certificates.map(card => {
    const image = card.querySelector('img').cloneNode();
    image.alt = card.querySelector('span').textContent + '. ' + image.alt;
    return image;
  });
  const fullSlide = createSlideTransition(images);
  let selected = 0;

  gallery.hidden = false;
  list.classList.add('enhanced');
  list.setAttribute('aria-label', 'Certificates. Hover near an edge, swipe, or use arrow keys to browse. Press Space to pause or resume.');
  const scheduleSlide = setupPlayback(gallery, list, viewer, count, step);

  const resetEdge = setupEdgeHover(gallery, viewer, step);
  gallery.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    resetEdge();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });


  function select(index, direction = 0) {
    scheduleSlide();
    selected = (index + count) % count;
    const card = certificates[selected];
    const label = card.querySelector('strong').textContent;
    const focusCard = list.contains(document.activeElement);
    previewSlide(card, viewer.open ? 0 : direction);
    if (focusCard && !viewer.open) card.focus({ preventScroll: true });
    if (!viewer.open) return;
    title.textContent = label;
    original.href = card.href;
    viewer.querySelector('.cert-actions span').textContent = (selected + 1) + ' / ' + count;
    fullSlide(images[selected], direction);
  }

  certificates.forEach((card, i) => {
    card.setAttribute('aria-haspopup', 'dialog');
    card.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();

      resetEdge();
      if (!stage.childElementCount) stage.append(...images);
      viewer.showModal();
      select(i);
    });
  });
  viewer.querySelector('.close').onclick = () => viewer.close();
  viewer.addEventListener('close', () => {
    certificates[selected].focus({ preventScroll: true });
    select(selected);
  });

  function step(delta) {
    if (count > 1) select(selected + delta, delta);
  }
  viewer.querySelectorAll('[data-step]').forEach(button => {
    button.onclick = () => step(Number(button.dataset.step));
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  });

  setupSwipe(list, step);
  setupSwipe(stage, step);
  select(0);
}

document.querySelectorAll('.sticker-swap').forEach(button => {
  const designs = [...button.querySelectorAll('svg')];
  let index = 0;
  function showSticker() {
    designs.forEach((svg, i) => svg.toggleAttribute('hidden', i !== index));
    const next = designs[(index + 1) % designs.length].dataset.name;
    button.title = 'Switch to the ' + next + ' sticker';
    button.setAttribute('aria-label', designs[index].dataset.name + ' sticker. ' + button.title);
  }
  showSticker();
  button.addEventListener('click', () => {
    index = (index + 1) % designs.length;
    showSticker();
    if (motion.matches) {
      designs[index].animate([
        { transform: 'scale(.7) rotate(-16deg)' },
        { transform: 'scale(1.12) rotate(6deg)' },
        { transform: 'none' }
      ], { duration: 360, easing: 'ease-out' });
    }
  });
});

// Reuse the project filters so the coding example stays in sync with the slideshow.
document.querySelectorAll('[data-show-kind]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    document.querySelector('#projects [data-filter="' + link.dataset.showKind + '"]').click();
  });
});
