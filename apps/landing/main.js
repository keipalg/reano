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


