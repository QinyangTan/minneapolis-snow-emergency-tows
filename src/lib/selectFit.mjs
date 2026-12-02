// A base-select <select> sizes to its *current* label (native selects use the widest option), so picking a longer
// value would shift the layout. Publish each select's widest-option width as --select-fit (a min-inline-size floor in
// app.css, so stretch and width:100% still work) and refresh it whenever selects mount or their options change.
export function fitSelects(doc = document) {
  const ctx = doc.createElement('canvas').getContext('2d');
  const fit = () => {
    for (const s of doc.querySelectorAll('select')) {
      const cs = getComputedStyle(s);
      if (cs.appearance !== 'base-select') continue; // native fallback already sizes itself
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const text = Math.max(0, ...[...s.options].map((o) => ctx.measureText(o.label).width));
      const chrome = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((sum, k) => sum + parseFloat(cs[k]), 0);
      s.style.setProperty('--select-fit', `${Math.ceil(text + chrome) + 2}px`); // +2: canvas vs layout rounding
    }
  };
  let frame = 0;
  const schedule = () => { frame ||= requestAnimationFrame(() => { frame = 0; fit(); }); };
  const touchesSelect = (r) =>
    (r.target.nodeType === 1 ? r.target : r.target.parentElement)?.closest('select') ||
    [...r.addedNodes].some((n) => n.nodeName === 'SELECT' || n.querySelector?.('select'));
  const observer = new MutationObserver((records) => { if (records.some(touchesSelect)) schedule(); });
  observer.observe(doc.body, { childList: true, subtree: true, characterData: true });
  doc.fonts?.ready.then(schedule);
  schedule();
  return () => { observer.disconnect(); cancelAnimationFrame(frame); };
}
