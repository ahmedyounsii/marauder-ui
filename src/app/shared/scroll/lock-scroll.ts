// Scroll of the page, blocked while at least one overlay (dialog, drawer...) asks for it
let locks = 0;
let restore = () => {};

// Blocks the scroll of the page. Returns the function that gives it back: call it once
export function lockScroll(document: Document): () => void {
  if (locks++ === 0) restore = block(document);
  return () => {
    if (--locks === 0) restore();
  };
}

function block(document: Document) {
  const { documentElement: html, body } = document;
  const window = document.defaultView!;
  // The overflow of body is the one of the page only when html has none. Otherwise (reset.css sets
  // one) it would make body a scroll container: the page still scrolls, and its sticky elements,
  // such as m-header-nav and m-sidebar, go back to the top
  const scroller = /auto|scroll/.test(window.getComputedStyle(html).overflowY) ? html : body;
  const { overflow } = scroller.style;
  const { scrollbarGutter } = html.style;
  // Keeps the room of the scrollbar, so that the page doesn't move
  if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable';
  scroller.style.overflow = 'hidden';
  return () => {
    scroller.style.overflow = overflow;
    html.style.scrollbarGutter = scrollbarGutter;
  };
}
