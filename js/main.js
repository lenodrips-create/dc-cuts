const bar = document.querySelector('.bar');
const shrink = () => bar.classList.toggle('small', window.scrollY > 36);
addEventListener('scroll', shrink, { passive: true });
shrink();

const menu = document.querySelector('.menu');
menu.addEventListener('click', (e) => { if (e.target.closest('nav a')) menu.open = false; });
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  menu.open = false;
  document.activeElement.blur();
});
/* Booking calendar */
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17]; // placeholder opening times
const $ = (id) => document.getElementById(id);
const form = document.querySelector('.booking');
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

let BOOKED = [];
let offset = 0, day = null, hour = null;

const long = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const clock = (h) => `${h % 12 || 12}:00 ${h < 12 ? 'AM' : 'PM'}`;

function button(text, pressed, disabled, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.disabled = disabled;
  b.setAttribute('aria-pressed', pressed);
  b.addEventListener('click', onClick);
  return b;
}

function draw() {
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  $('month').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  $('prev').disabled = offset === 0;
  $('next').disabled = offset === 3;

  const cells = Array.from({ length: first.getDay() }, () => document.createElement('span'));
  for (let n = 1; n <= length; n++) {
    const date = new Date(first.getFullYear(), first.getMonth(), n);
    const over = date < today || (+date === +today && now.getHours() >= HOURS.at(-1));
    const b = button(n, +date === +day, over, () => {
      day = date; hour = null; $('status').textContent = '';
      draw();
      $('days').querySelector('[aria-pressed="true"]').focus();
    });
    b.setAttribute('aria-label', long(date));
    if (BOOKED.includes(date.toLocaleDateString('en-CA'))) {
      b.disabled = true;
      b.className = 'booked';
      b.innerHTML = `${n}<small>Booked</small>`;
      b.setAttribute('aria-label', `${long(date)}, booked`);
    }
    cells.push(b);
  }
  $('days').replaceChildren(...cells);

  if (!day) {
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = 'Pick a date to see times.';
    $('times').replaceChildren(hint);
    return;
  }
  $('times').replaceChildren(...HOURS.map((h) =>
    button(clock(h), h === hour, +day === +today && h <= now.getHours(), () => {
      hour = h; $('status').textContent = '';
      draw();
      $('times').querySelector('[aria-pressed="true"]').focus();
    })));
}

$('prev').addEventListener('click', () => { offset--; draw(); });
$('next').addEventListener('click', () => { offset++; draw(); });
// Opens the customer's messaging app with the request filled in; they press send.
const PHONE = '+17173755052';
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!day || hour === null) {
    $('status').textContent = 'Pick a date and a time first.';
    return;
  }
  const message = `I would like a ${form.elements.service.value.toLowerCase()} on ${long(day)} at ${clock(hour)}, and my name is ${form.elements.name.value.trim()}.`;
  const link = document.createElement('a');
  const separator = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? '&' : '?';
  link.href = `sms:${PHONE}${separator}body=${encodeURIComponent(message)}`;
  link.textContent = 'Open the text again';
  link.style.textDecoration = 'underline';
  $('status').replaceChildren('Press send in your messaging app to finish. No app opened? Text 717-375-5052. ', link);
  link.click();
});
// Check for changes now, every 30 seconds, and when the page is reopened
async function loadBooked() {
  try {
    const res = await fetch(`${TABLE}?select=day`, { headers: { apikey: APIKEY }, cache: 'no-store' });
    if (!res.ok) return;
    const days = (await res.json()).map((row) => row.day).sort();
    if (String(days) === String(BOOKED)) return;
    BOOKED = days;
    if (day && BOOKED.includes(day.toLocaleDateString('en-CA'))) {
      day = null; hour = null;
      $('status').textContent = 'That day just got booked. Please pick another.';
    }
    draw();
  } catch {
    // Offline: keep showing the last list
  }
}
setInterval(loadBooked, 30000);
addEventListener('visibilitychange', () => { if (!document.hidden) loadBooked(); });
draw();
loadBooked();
