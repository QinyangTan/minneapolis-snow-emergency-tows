/** One tab stop per chart: arrow keys walk the sibling marks (same parent, role="button") in DOM order. */
export function arrowNav(event) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!step) return;
  const marks = [...event.currentTarget.parentNode.querySelectorAll(':scope > [role="button"]')];
  event.preventDefault();
  marks[(marks.indexOf(event.currentTarget) + step + marks.length) % marks.length]?.focus();
}
