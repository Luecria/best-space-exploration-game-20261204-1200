export function createInput(canvas, onAction, onClick) {
  const held = new Set();
  window.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Escape'].includes(event.code)) event.preventDefault();
    held.add(event.code); if (!event.repeat) onAction(event.code);
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); onAction('blur'); });
  canvas.addEventListener('pointerdown', event => { canvas.focus(); onClick(event.clientX, event.clientY); });
  return { read: () => ({
    left: held.has('KeyA') || held.has('ArrowLeft'), right: held.has('KeyD') || held.has('ArrowRight'),
    thrust: held.has('KeyW') || held.has('ArrowUp'), brake: held.has('KeyS') || held.has('ArrowDown'), scan: held.has('KeyE'),
  }) };
}
