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

// Touch swipe
let touchStartX = 0;
track.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
track.addEventListener('touchend', e => {
  const diff = touchStartX - e.changedTouches[0].clientX;
  if (Math.abs(diff) > 50) { goTo(current + (diff > 0 ? 1 : -1)); resetAuto(); }
});

startAuto();
