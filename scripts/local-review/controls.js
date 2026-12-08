const form = document.getElementById('review-controls');
const preview = document.getElementById('game-preview');
const status = document.getElementById('status');
const byId = id => document.getElementById(id);
let session;
let resetTimer;
let loadTimer;

function resize() {
  const [width, height] = byId('screen').value.split('x').map(Number);
  preview.style.width = width + 'px'; preview.style.height = height + 'px';
  const viewport = byId('viewport');
  const scale = Math.max(.1, Math.min(1, (viewport.clientWidth - 48) / width, (viewport.clientHeight - 24) / height));
  preview.style.transform = 'scale(' + scale + ')';
  byId('preview-size').style.width = width * scale + 'px';
  byId('preview-size').style.height = height * scale + 'px';
}
function reset() {
  clearTimeout(resetTimer);
  clearTimeout(loadTimer);
  session = crypto.randomUUID();
  const query = new URLSearchParams({ scenario: byId('scenario').value, game: byId('game').value, language: byId('language').value, session });
  status.textContent = 'Loading local sample…';
  byId('sync-error').checked = byId('scenario').value === 'sync-error';
  preview.src = '/play.html?' + query;
  byId('open-sample').href = preview.src;
  loadTimer = setTimeout(() => { status.textContent = 'The sample is taking too long to load. Reset the sample and retry.'; }, 30000);
}
function queueReset() {
  clearTimeout(resetTimer);
  status.textContent = 'Loading local sample…';
  resetTimer = setTimeout(reset, 100);
}
form.addEventListener('submit', event => { event.preventDefault(); reset(); });
for (const id of ['scenario', 'game', 'language']) byId(id).addEventListener('change', queueReset);
byId('screen').addEventListener('change', resize);
byId('sync-error').addEventListener('change', () => {
  preview.contentWindow.postMessage({ source: 'earthling-review-controls', type: 'sync-error', enabled: byId('sync-error').checked }, location.origin);
});
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== preview.contentWindow || event.data?.source !== 'earthling-local-review' || event.data.session !== session) return;
  if (event.data.type === 'ready') {
    clearTimeout(loadTimer);
    status.textContent = 'Ready · ' + (event.data.claimed ? 'Sample account signed in' : 'Guest') + ' · Sample data only';
    byId('language').value = event.data.language;
  } else if (['loading', 'error'].includes(event.data.type)) {
    if (event.data.type === 'error') clearTimeout(loadTimer);
    status.textContent = event.data.message;
  }
});
new ResizeObserver(resize).observe(byId('viewport'));
resize(); reset();
