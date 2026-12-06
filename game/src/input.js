export function createInput(canvas, onAction, onClick) {
  const keys = new Set();
  const prevented = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Escape'];
  window.addEventListener('keydown', e => { if (prevented.includes(e.code)) e.preventDefault(); keys.add(e.code); if (!e.repeat) onAction(e.code); });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); onAction('Blur'); });
  canvas.addEventListener('click', e => { canvas.focus(); onClick(e); });
  return { read: () => ({ left: keys.has('KeyA') || keys.has('ArrowLeft'), right: keys.has('KeyD') || keys.has('ArrowRight'), thrust: keys.has('KeyW') || keys.has('ArrowUp'), brake: keys.has('KeyS') || keys.has('ArrowDown'), scan: keys.has('KeyE'), boost: keys.has('ShiftLeft') || keys.has('ShiftRight') }) };
}
