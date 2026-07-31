/**
 * Builds static HTML previews for docs screenshots (no chrome.* APIs).
 * Run: node scripts/build-doc-previews.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'docs', 'preview');
fs.mkdirSync(outDir, { recursive: true });

const OPTIONS_TAB_SCRIPT = `<script>
(function () {
  function showPanel(id) {
    document.querySelectorAll('.tab-panel').forEach(function (p) {
      p.classList.toggle('hidden', p.id !== id);
    });
    document.querySelectorAll('nav.tabs .tab[data-panel]').forEach(function (t) {
      var on = t.getAttribute('data-panel') === id;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  document.querySelectorAll('nav.tabs .tab[data-panel]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showPanel(btn.getAttribute('data-panel'));
    });
  });
  var params = new URLSearchParams(location.search);
  var panel = params.get('panel');
  if (panel) showPanel(panel);
  if (params.get('advanced') === '1') {
    var pd = document.getElementById('panel-display');
    if (pd) {
      pd.classList.add('panel-display--advanced');
      pd.classList.remove('panel-display--basic');
    }
    var advBtn = document.getElementById('display-config-advanced');
    var basBtn = document.getElementById('display-config-basic');
    if (advBtn) {
      advBtn.setAttribute('aria-pressed', 'true');
      advBtn.classList.add('active');
    }
    if (basBtn) {
      basBtn.setAttribute('aria-pressed', 'false');
      basBtn.classList.remove('active');
    }
  }
  var scrollId = params.get('scroll');
  if (scrollId) {
    setTimeout(function () {
      var el = document.getElementById(scrollId);
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    }, 150);
  }
})();
</script>`;

let optionsHtml = fs.readFileSync(path.join(root, 'options.html'), 'utf8');
optionsHtml = optionsHtml.replace('<head>', '<head>\n  <base href="/" />');
optionsHtml = optionsHtml.replace(
  /<script type="module" src="options.js"><\/script>/,
  OPTIONS_TAB_SCRIPT,
);
fs.writeFileSync(path.join(outDir, 'options-static.html'), optionsHtml);

const POPUP_FAKE_PROMPTS = `
<div class="prompt-card" role="listitem">
  <p class="card-title">Weekly status email</p>
  <div class="card-description-row">
    <p class="card-description">Template for team updates</p>
    <div class="card-tags"><span class="tag-pill" style="background:#1976d2;color:#fff">work</span></div>
  </div>
  <p class="card-preview">Write a concise weekly update covering {{focusArea}} and blockers…</p>
  <div class="card-actions">
    <button type="button" class="btn btn-icon btn-ghost btn-favourite" title="Favourite">★</button>
    <button type="button" class="btn btn-icon btn-primary btn-copy" title="Copy">⎘</button>
    <button type="button" class="btn btn-icon btn-ghost btn-edit" title="Edit">✎</button>
    <button type="button" class="btn btn-icon btn-ghost btn-delete" title="Remove">×</button>
  </div>
</div>
<div class="prompt-card" role="listitem">
  <p class="card-title">Code review checklist</p>
  <div class="card-description-row">
    <p class="card-description"></p>
    <div class="card-tags"></div>
  </div>
  <p class="card-preview">Review for security, tests, and naming…</p>
  <div class="card-actions">
    <button type="button" class="btn btn-icon btn-ghost btn-favourite is-favourite" title="Favourite">★</button>
    <button type="button" class="btn btn-icon btn-primary btn-copy" title="Copy">⎘</button>
    <button type="button" class="btn btn-icon btn-ghost btn-edit" title="Edit">✎</button>
    <button type="button" class="btn btn-icon btn-ghost btn-delete" title="Remove">×</button>
  </div>
</div>`;

const POPUP_FAKE_SKILLS = `
<div class="prompt-card" role="listitem">
  <p class="card-title">Brand voice</p>
  <div class="card-description-row">
    <p class="card-description">Short style guide</p>
    <div class="card-tags"><span class="tag-pill" style="background:#2e7d32;color:#fff">brand</span></div>
  </div>
  <p class="card-preview">Use clear, confident language. Avoid jargon unless…</p>
  <div class="card-actions">
    <button type="button" class="btn btn-icon btn-ghost btn-favourite" title="Favourite">★</button>
    <button type="button" class="btn btn-icon btn-primary btn-copy-skill" title="Copy">⎘</button>
    <button type="button" class="btn btn-icon btn-ghost btn-edit-skill" title="Edit">✎</button>
    <button type="button" class="btn btn-icon btn-ghost btn-delete-skill" title="Remove">×</button>
  </div>
</div>`;

const PROMPTS_JSON = JSON.stringify(POPUP_FAKE_PROMPTS.trim());
const SKILLS_JSON = JSON.stringify(POPUP_FAKE_SKILLS.trim());

const POPUP_SCRIPT = `<script>
(function () {
  var PROMPTS = ${PROMPTS_JSON};
  var SKILLS = ${SKILLS_JSON};
  var list = document.getElementById('list-container');
  var search = document.getElementById('search');
  var dotP = document.getElementById('view-dot-prompts');
  var dotS = document.getElementById('view-dot-skills');
  var ver = document.getElementById('popup-version');
  if (ver) ver.textContent = '0.2.0';
  function setView(skills) {
    list.innerHTML = skills ? SKILLS : PROMPTS;
    list.classList.toggle('view-card', true);
    list.classList.toggle('view-card-grid', false);
    list.classList.toggle('view-list', false);
    dotP.classList.toggle('is-active', !skills);
    dotS.classList.toggle('is-active', !!skills);
    dotP.setAttribute('aria-selected', skills ? 'false' : 'true');
    dotS.setAttribute('aria-selected', skills ? 'true' : 'false');
    if (search) {
      search.placeholder = skills ? 'Search skills…' : 'Search by title or content…';
      search.setAttribute('aria-label', skills ? 'Search skills' : 'Search prompts');
    }
  }
  var params = new URLSearchParams(location.search);
  setView(params.get('view') === 'skills');
  dotP.addEventListener('click', function () { setView(false); });
  dotS.addEventListener('click', function () { setView(true); });
})();
</script>`;

let popupHtml = fs.readFileSync(path.join(root, 'popup.html'), 'utf8');
popupHtml = popupHtml.replace('<head>', '<head>\n  <base href="/" />');
popupHtml = popupHtml.replace(/<script type="module" src="popup.js"><\/script>/, POPUP_SCRIPT);
fs.writeFileSync(path.join(outDir, 'popup-static.html'), popupHtml);

console.log('Wrote docs/preview/options-static.html and popup-static.html');
