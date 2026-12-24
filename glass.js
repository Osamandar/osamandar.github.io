(() => {
  const SELECTOR = '.status,.btn,.term,.chip,.card,.clink';
  document.addEventListener('pointermove', e => {
    const el = e.target.closest && e.target.closest(SELECTOR);
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
})();
