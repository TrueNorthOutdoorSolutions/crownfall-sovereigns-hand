// Loaded only by the paired private player. Leave Arena's renderer and storage alone.
const style = document.createElement('style');
style.textContent = `
  .sunrise > .hand-link, .rotate-gate > .hand-link {
    position:absolute; top:max(3.5%,env(safe-area-inset-top)); left:max(4%,env(safe-area-inset-left));
    padding:10px 16px; border:1px solid #b69a60; border-radius:5px; background:#081725ed;
    color:#ffe5aa; font:600 clamp(14px,1.1vw,19px)/1.35 Barlow,sans-serif;
    box-shadow:0 4px 16px #0004; text-decoration:none;
  }
  .hand-link::before { content:'‹'; margin-right:.55em; color:#89e6da }
  .reg-more .hand-link { color:#ffe5aa; text-decoration:none }
  .hand-link:is(:hover,:focus-visible) { outline:2px solid #91e8e2; outline-offset:2px }
`;
document.head.append(style);
function addLink(menu) {
  if (!menu || menu.querySelector(':scope > .hand-link')) return;
  const link = document.createElement('a');
  link.href = '/sovereigns-hand/';
  link.className = 'hand-link';
  link.textContent = 'Sovereign’s Hand';
  menu.append(link);
}
function connect() {
  addLink(document.querySelector('.sunrise .dnav')?.closest('.sunrise'));
  const court = document.querySelector('.royal-home .reg-more');
  addLink(court);
  const gate = document.querySelector('.rotate-gate');
  if (court) addLink(gate);
  else gate?.querySelector('.hand-link')?.remove();
}
new MutationObserver(connect).observe(document.body, {childList:true, subtree:true});
connect();
