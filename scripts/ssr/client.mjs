// Runs in the browser of check-ssr.mjs: takes over the HTML of the server, waits, then cleans up
import { cases, start } from './app.mjs';

window.hydrate = async (index, html) => {
  const { head, body } = new DOMParser().parseFromString(html, 'text/html');
  document.head.innerHTML = head.innerHTML;
  document.body.innerHTML = body.innerHTML;
  const app = await start(cases[index]);
  try {
    await Promise.race([
      app.whenStable(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Never stable')), 10_000)),
    ]);
  } finally {
    // After the effects of the first render
    setTimeout(() => app.destroy(), 20);
  }
};
