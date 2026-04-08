/* Reano LP — nav scroll state, mobile menu, feature carousel */

const nav    = document.querySelector('.nav');
const burger = document.querySelector('.nav__burger');
const close  = document.querySelector('.nav__close');
const links  = document.querySelector('.nav__links');

// Scroll: add .scrolled class after 80px
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 80);
}, { passive: true });

// Open menu
burger.addEventListener('click', () => {
  links.classList.add('open');
  document.body.classList.add('menu-open');
});

// Close menu
function closeMenu() {
  links.classList.remove('open');
  document.body.classList.remove('menu-open');
}

close.addEventListener('click', closeMenu);

// Close menu on link click
links.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', closeMenu);
});


/* ─── PROMO VIDEO MUTE TOGGLE ──────────────────────────────── */
const promoVideo   = document.getElementById('promoVideo');
const promoMuteBtn = document.getElementById('promoMuteBtn');

promoMuteBtn.addEventListener('change', () => {
  promoVideo.muted = !promoMuteBtn.checked;
});


/* ─── FEATURE CAROUSEL SLIDER ──────────────────────────────── */
const track     = document.getElementById('carouselTrack');
const slides    = track.querySelectorAll('.carousel__slide');
const dotsWrap  = document.getElementById('carouselDots');
const dots      = dotsWrap.querySelectorAll('.carousel__dot');
const AUTO_MS   = 5000;

let current = 0;
let autoTimer = null;

function goTo(index) {
  dots[current].classList.remove('carousel__dot--active');
  current = (index + slides.length) % slides.length;
  const slideWidth = track.parentElement.offsetWidth;
  track.style.transform = `translateX(-${current * slideWidth}px)`;
  dots[current].classList.add('carousel__dot--active');
}

// Recalculate position on resize so slides stay aligned
window.addEventListener('resize', () => {
  track.style.transition = 'none';
  track.style.transform = `translateX(-${current * track.parentElement.offsetWidth}px)`;
  requestAnimationFrame(() => { track.style.transition = ''; });
}, { passive: true });

function startAuto() {
  autoTimer = setInterval(() => goTo(current + 1), AUTO_MS);
}

function resetAuto() {
  clearInterval(autoTimer);
  startAuto();
}

// Dot click
dots.forEach((dot, i) => dot.addEventListener('click', () => { goTo(i); resetAuto(); }));

// Pause on hover
track.parentElement.addEventListener('mouseenter', () => clearInterval(autoTimer));
track.parentElement.addEventListener('mouseleave', startAuto);

// Drag / swipe (touch + mouse)
let dragStartX = 0;
let dragDelta  = 0;
let isDragging = false;

function dragStart(x) {
  dragStartX = x;
  dragDelta  = 0;
  isDragging = true;
  track.style.transition = 'none';
  clearInterval(autoTimer);
}

function dragMove(x) {
  if (!isDragging) return;
  dragDelta = x - dragStartX;
  const base = -(current * track.parentElement.offsetWidth);
  track.style.transform = `translateX(${base + dragDelta}px)`;
}

function dragEnd() {
  if (!isDragging) return;
  isDragging = false;
  track.style.transition = '';
  if (Math.abs(dragDelta) > 50) {
    goTo(current + (dragDelta < 0 ? 1 : -1));
  } else {
    track.style.transform = `translateX(-${current * track.parentElement.offsetWidth}px)`;
  }
  resetAuto();
}

// Touch
track.addEventListener('touchstart', e => dragStart(e.touches[0].clientX), { passive: true });
track.addEventListener('touchmove',  e => dragMove(e.touches[0].clientX),  { passive: true });
track.addEventListener('touchend',   () => dragEnd());

// Mouse
track.addEventListener('mousedown', e => { dragStart(e.clientX); track.style.cursor = 'grabbing'; });
window.addEventListener('mousemove', e => dragMove(e.clientX));
window.addEventListener('mouseup',   () => { if (isDragging) { dragEnd(); track.style.cursor = ''; } });

startAuto();
