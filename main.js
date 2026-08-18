// Jitume — shared front-end behavior (nav, scroll reveal, stat counters, forms)

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initScrollReveal();
  initCounters();
  initForms();
  initPhotoStrip();
  setYear();
});

function initNav(){
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if(!toggle || !links) return;
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('nav-open', open);
  });
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
  }));
}

function initScrollReveal(){
  const items = document.querySelectorAll('[data-animate]');
  if(!items.length) return;
  if(!('IntersectionObserver' in window)){
    items.forEach(el => el.classList.add('in-view'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  items.forEach(el => io.observe(el));
}

function initCounters(){
  const counters = document.querySelectorAll('[data-count-to]');
  if(!counters.length) return;

  const run = (el) => {
    const target = parseFloat(el.dataset.countTo);
    const decimals = el.dataset.countDecimals ? parseInt(el.dataset.countDecimals, 10) : 0;
    const duration = 1400;
    const start = performance.now();
    const from = 0;
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = from + (target - from) * eased;
      el.textContent = value.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      if(p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if(!('IntersectionObserver' in window)){
    counters.forEach(el => { el.textContent = el.dataset.countTo; });
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        run(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  counters.forEach(el => io.observe(el));
}

function setYear(){
  document.querySelectorAll('[data-year]').forEach(el => {
    el.textContent = new Date().getFullYear();
  });
}

// Photo strip: auto-scrolls slowly (pauses on hover/touch/drag), and supports
// click-and-drag with a mouse — the content is duplicated once in the HTML so
// the loop wraps seamlessly at the halfway point.
function initPhotoStrip(){
  const strip = document.querySelector('.photo-strip');
  if(!strip) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let autoScroll = !reduceMotion;
  let isDown = false;
  let startX = 0;
  let startScrollLeft = 0;
  let resumeTimer = null;

  function step(){
    if(autoScroll && !isDown){
      const half = strip.scrollWidth / 2;
      strip.scrollLeft += 0.5;
      if(strip.scrollLeft >= half) strip.scrollLeft -= half;
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);

  function pause(){ autoScroll = false; clearTimeout(resumeTimer); }
  function resumeSoon(){ clearTimeout(resumeTimer); resumeTimer = setTimeout(() => { autoScroll = !reduceMotion; }, 1200); }

  strip.addEventListener('mouseenter', pause);
  strip.addEventListener('mouseleave', () => { isDown = false; strip.classList.remove('dragging'); resumeSoon(); });

  strip.addEventListener('mousedown', (e) => {
    isDown = true;
    strip.classList.add('dragging');
    startX = e.clientX;
    startScrollLeft = strip.scrollLeft;
  });
  window.addEventListener('mouseup', () => {
    if(!isDown) return;
    isDown = false;
    strip.classList.remove('dragging');
    resumeSoon();
  });
  strip.addEventListener('mousemove', (e) => {
    if(!isDown) return;
    e.preventDefault();
    strip.scrollLeft = startScrollLeft - (e.clientX - startX);
  });

  strip.addEventListener('touchstart', pause, { passive: true });
  strip.addEventListener('touchend', resumeSoon);
}

// Forms are frontend-only for now — validate, then show a confirmation panel.
// No network request is made; wiring to the real Jitume backend comes later.
function initForms(){
  document.querySelectorAll('form[data-frontend-only]').forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if(!form.checkValidity()){
        form.reportValidity();
        return;
      }
      const panel = form.parentElement.querySelector('[data-form-success]');
      const nameField = form.querySelector('[name="fullName"], [name="name"]');
      if(panel){
        const label = panel.querySelector('[data-success-name]');
        if(label && nameField && nameField.value) label.textContent = nameField.value.split(' ')[0];
        form.hidden = true;
        panel.hidden = false;
        panel.setAttribute('tabindex', '-1');
        panel.focus();
      }
    });
  });

  document.querySelectorAll('.role-option').forEach(opt => {
    const input = opt.querySelector('input');
    if(!input) return;
    input.addEventListener('change', () => {
      opt.closest('.role-picker').querySelectorAll('.role-option').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
    });
  });
}
