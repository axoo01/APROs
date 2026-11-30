/**
 * Places a top-layer `popover` (styled with `glass-menu`) next to its trigger via CSS variables, so the
 * phone bottom-sheet layout (which ignores them) still wins below `sm`. Call from the popover's `beforetoggle`.
 * `side: 'above'` suits triggers near the bottom of the screen (e.g. a rail footer).
 */
export function placePopover(
  trigger: HTMLElement,
  menu: HTMLElement,
  { align = 'start', side = 'below' }: { align?: 'start' | 'end'; side?: 'below' | 'above' } = {},
): void {
  const r = trigger.getBoundingClientRect();
  menu.style.setProperty('--menu-min', `${Math.round(r.width)}px`);
  menu.style.setProperty('--menu-y', `${Math.round(r.bottom + 6)}px`);
  menu.style.setProperty('--menu-x', `${Math.round(align === 'start' ? r.left : r.right - r.width)}px`);
  // Size isn't known until it renders; measure on the next frame and clamp inside the viewport.
  requestAnimationFrame(() => {
    const w = menu.offsetWidth;
    const ideal = align === 'start' ? r.left : r.right - w;
    menu.style.setProperty('--menu-x', `${Math.round(Math.min(Math.max(8, ideal), window.innerWidth - w - 8))}px`);
    if (side === 'above') menu.style.setProperty('--menu-y', `${Math.round(Math.max(8, r.top - menu.offsetHeight - 6))}px`);
  });
}
