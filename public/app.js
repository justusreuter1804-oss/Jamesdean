const form = document.getElementById('pass-form');
const typeSelect = document.getElementById('type');
const passesEl = document.getElementById('passes');
const emptyEl = document.getElementById('empty');
const countEl = document.getElementById('count');
const errorEl = document.getElementById('form-error');
const fieldRows = document.getElementById('field-rows');
const addFieldBtn = document.getElementById('add-field');

let passTypes = {};

async function api(path, options) {
  const res = await fetch(path, options);
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function escapeHtml(str) {
  return String(str).replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c]
  );
}

function formatDate(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function addFieldRow(key = '', value = '') {
  const row = document.createElement('div');
  row.className = 'field-row';
  row.innerHTML = `
    <input placeholder="Label (e.g. Seat)" value="${escapeHtml(key)}" />
    <input placeholder="Value (e.g. 12A)" value="${escapeHtml(value)}" />
    <button type="button" class="icon" title="Remove">✕</button>
  `;
  row.querySelector('button').addEventListener('click', () => row.remove());
  fieldRows.appendChild(row);
}

function collectFields() {
  const fields = {};
  for (const row of fieldRows.querySelectorAll('.field-row')) {
    const [k, v] = row.querySelectorAll('input');
    if (k.value.trim() && v.value.trim()) fields[k.value.trim()] = v.value.trim();
  }
  return fields;
}

function passCard(pass) {
  const meta = passTypes[pass.type] || { label: pass.type, color: '#64748b' };
  const extra = Object.entries(pass.fields || {})
    .map(([k, v]) => `<span><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</span>`)
    .join('');
  const expiry = formatDate(pass.expiresAt);
  const badge = pass.expired
    ? '<span class="badge expired">Expired</span>'
    : '<span class="badge valid">Valid</span>';

  const card = document.createElement('article');
  card.className = 'pass-card';
  card.innerHTML = `
    <div class="accent" style="background:${meta.color}"></div>
    <div class="body">
      <div class="type">${escapeHtml(meta.label)}</div>
      <h3 class="title">${escapeHtml(pass.title)}</h3>
      <div class="holder">${escapeHtml(pass.holderName)}</div>
      ${pass.description ? `<div class="holder">${escapeHtml(pass.description)}</div>` : ''}
      ${extra ? `<div class="extra">${extra}</div>` : ''}
      <img class="qr" alt="QR code" src="/api/passes/${pass.id}/qrcode" />
      <div class="footer">
        <span>${expiry ? `Expires ${escapeHtml(expiry)}` : 'No expiry'}</span>
        ${badge}
      </div>
      <button type="button" class="icon" data-id="${pass.id}">Delete</button>
    </div>
  `;
  card.querySelector('[data-id]').addEventListener('click', () => remove(pass.id));
  return card;
}

async function remove(id) {
  if (!confirm('Delete this pass?')) return;
  await api(`/api/passes/${id}`, { method: 'DELETE' });
  await refresh();
}

async function refresh() {
  const passes = await api('/api/passes');
  passesEl.innerHTML = '';
  passes.forEach((p) => passesEl.appendChild(passCard(p)));
  countEl.textContent = passes.length ? `(${passes.length})` : '';
  emptyEl.style.display = passes.length ? 'none' : 'block';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorEl.textContent = '';
  const data = Object.fromEntries(new FormData(form).entries());
  data.fields = collectFields();
  if (!data.expiresAt) delete data.expiresAt;
  try {
    await api('/api/passes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    form.reset();
    fieldRows.innerHTML = '';
    await refresh();
  } catch (err) {
    errorEl.textContent = err.message;
  }
});

addFieldBtn.addEventListener('click', () => addFieldRow());

async function init() {
  passTypes = await api('/api/pass-types');
  typeSelect.innerHTML = Object.entries(passTypes)
    .map(([value, meta]) => `<option value="${value}">${meta.label}</option>`)
    .join('');
  await refresh();
}

init().catch((err) => {
  errorEl.textContent = err.message;
});
