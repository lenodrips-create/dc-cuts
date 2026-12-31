let booked = new Set();
let password = ''; // the database checks this on every change
const $ = (id) => document.getElementById(id);
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
let offset = 0;

function draw() {
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  $('month').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  $('prev').disabled = offset === 0;
  $('next').disabled = offset === 3;

  const cells = Array.from({ length: first.getDay() }, () => document.createElement('span'));
  for (let n = 1; n <= length; n++) {
    const date = new Date(first.getFullYear(), first.getMonth(), n);
    const key = date.toLocaleDateString('en-CA');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = booked.has(key) ? `${n}<small>Booked</small>` : n;
    b.disabled = date < today;
    b.setAttribute('aria-pressed', booked.has(key));
    b.setAttribute('aria-label', date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }));
    b.addEventListener('click', () => toggle(key, n));
    cells.push(b);
  }
  $('days').replaceChildren(...cells);
}

const say = (text) => { $('status').textContent = text; };

async function request(url, options = {}) {
  const res = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: { apikey: APIKEY, 'Content-Type': 'application/json', ...options.headers },
  });
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

const call = (name, body) => request(`${API}/rest/v1/rpc/${name}`, { method: 'POST', body: JSON.stringify(body) });

async function load() {
  booked = new Set((await request(`${TABLE}?select=day`)).map((row) => row.day));
  draw();
}

async function toggle(key, n) {
  say('Saving…');
  try {
    const ok = await call('dccuts_set_day', { p_password: password, p_day: key, p_booked: !booked.has(key) });
    if (!ok) return say('Wrong password. Reload the page and try again.');
    await load();
    say('Saved. Everyone can see it.');
    $('days').querySelectorAll('button')[n - 1].focus();
  } catch {
    say('That did not save. Try again.');
  }
}

$('unlock').addEventListener('submit', async (e) => {
  e.preventDefault();
  const entered = e.target.elements.password.value;
  say('Checking…');
  try {
    if (!await call('dccuts_check_password', { p_password: entered })) return say('Wrong password.');
    password = entered;
    await load();
    $('unlock').hidden = true;
    $('panel').hidden = false;
    say('');
  } catch {
    say('Could not connect. Check your internet.');
  }
});

$('prev').addEventListener('click', () => { offset--; draw(); });
$('next').addEventListener('click', () => { offset++; draw(); });
draw();
