/* Local SVG character rig. Pointer coordinates are used only for the drawing, never stored or sent. */
(function (root) {
  'use strict';
  const portrait = root.document?.querySelector('.santa-portrait');
  const menu = root.document?.getElementById('atlas-utility-menu');
  if (!portrait || !menu) return;
  const motion = root.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let pointer = null;
  const properties = ['--santa-eye-x', '--santa-eye-y', '--santa-face-x', '--santa-face-y', '--santa-head-tilt'];
  function reset() {
    root.cancelAnimationFrame(frame); frame = 0; pointer = null;
    properties.forEach(property => portrait.style.removeProperty(property));
  }
  function look() {
    frame = 0;
    if (!menu.open || motion.matches || !pointer || root.document.hidden) return;
    const box = portrait.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const clamp = value => Math.max(-1, Math.min(1, value));
    const x = clamp((pointer.x - box.left - box.width / 2) / Math.max(120, root.innerWidth * .35));
    const y = clamp((pointer.y - box.top - box.height / 2) / Math.max(120, root.innerHeight * .35));
    portrait.style.setProperty('--santa-eye-x', `${(x * 2.4).toFixed(2)}px`);
    portrait.style.setProperty('--santa-eye-y', `${(y * 1.4).toFixed(2)}px`);
    portrait.style.setProperty('--santa-face-x', `${(x * 1.6).toFixed(2)}px`);
    portrait.style.setProperty('--santa-face-y', `${(y * .7).toFixed(2)}px`);
    portrait.style.setProperty('--santa-head-tilt', `${(x * 5).toFixed(2)}deg`);
  }
  root.document.addEventListener('pointermove', event => {
    if (!menu.open || motion.matches || event.pointerType !== 'mouse') return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!frame) frame = root.requestAnimationFrame(look);
  }, { passive: true });
  menu.addEventListener('toggle', reset);
  motion.addEventListener('change', reset);
  root.addEventListener('blur', reset);
  root.document.addEventListener('pointerleave', reset);
  root.document.addEventListener('visibilitychange', () => {
    portrait.classList.toggle('is-resting', root.document.hidden);
    reset();
  });
})(window);
