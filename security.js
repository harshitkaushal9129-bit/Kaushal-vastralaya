/* Kaushal Vastralaya - browser shortcut deterrence.
   This only discourages common inspection shortcuts inside this app.
   It cannot secure client-side code or prevent DevTools opened externally. */
(() => {
  'use strict';

  const blockedCombos = new Set([
    'CTRL+SHIFT+I', 'CTRL+SHIFT+J', 'CTRL+SHIFT+C',
    'CTRL+SHIFT+K', 'CTRL+U', 'CTRL+S'
  ]);

  const isEditable = (el) => {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return el.isContentEditable || tag === 'input' || tag === 'textarea' ||
           tag === 'select';
  };

  document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  }, true);

  document.addEventListener('keydown', (event) => {
    const key = (event.key || '').toUpperCase();
    const parts = [];
    if (event.ctrlKey || event.metaKey) parts.push('CTRL');
    if (event.shiftKey) parts.push('SHIFT');
    if (event.altKey) parts.push('ALT');
    parts.push(key);
    const combo = parts.join('+');

    // F12 and common DevTools / View Source shortcuts.
    const devtoolsKey = key === 'F12' ||
      blockedCombos.has(combo) ||
      ((event.ctrlKey || event.metaKey) && event.shiftKey &&
       ['I', 'J', 'C', 'K'].includes(key)) ||
      ((event.ctrlKey || event.metaKey) && key === 'U');

    if (devtoolsKey) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      return false;
    }

    // Block browser refresh while inside the app; preserve normal form editing.
    if ((event.ctrlKey || event.metaKey) && key === 'R' && !isEditable(event.target)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  // Reduce accidental image/text dragging from the app shell.
  document.addEventListener('dragstart', (event) => {
    if (!isEditable(event.target)) event.preventDefault();
  }, true);
})();
