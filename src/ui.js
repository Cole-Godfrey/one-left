// the few bits of the game that are plain html
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const ICON = {
  on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z"/><path d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.800a7.500 7.500 0 0 1 0 10.400"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z"/><path d="m16 9.500 5 5m0-5-5 5"/></svg>',
};

export function howLong(since) {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(since)) / 60000));
  const days = Math.floor(mins / 1440), hours = Math.floor((mins % 1440) / 60);
  const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
  if (days) return hours ? `${n(days, 'day')} and ${n(hours, 'hour')}` : n(days, 'day');
  return hours ? n(hours, 'hour') : n(Math.max(1, mins), 'minute');
}

export const niceDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).toLowerCase();

export const shortDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).toLowerCase();

export function createUi() {
  const caption = $('#caption'), big = caption.querySelector('span'), small = caption.querySelector('small');
  const slot = $('#slot'), intro = $('#intro'), about = $('#about'), mute = $('#mute');
  let later;
  const ui = {
    say(text, more = '') {
      clearTimeout(later);
      const put = () => { big.textContent = text; small.textContent = more; caption.classList.toggle('on', !!text); };
      if (caption.classList.contains('on') && text !== big.textContent) {
        caption.classList.remove('on');
        if (text) later = setTimeout(put, 380);
      } else put();
    },
    intro, slot, about,
    mute() {},
    showMute(off) { mute.innerHTML = off ? ICON.off : ICON.on; mute.setAttribute('aria-label', off ? 'turn sound on' : 'turn sound off'); },
    panel(...kids) {
      slot.replaceChildren(...kids);
      slot.hidden = false;
      slot.classList.add('gone');
      requestAnimationFrame(() => requestAnimationFrame(() => slot.classList.remove('gone')));
    },
    closePanel() { slot.classList.add('gone'); setTimeout(() => { if (slot.classList.contains('gone')) slot.hidden = true; }, 500); },
    el,
  };
  mute.addEventListener('click', () => ui.mute());
  $('#about-open').addEventListener('click', () => { about.showModal(); about.firstChild.scrollTop = 0; about.focus(); });
  about.addEventListener('close', () => document.activeElement?.blur());
  about.addEventListener('click', (e) => { if (e.target === about || e.target.closest('[data-close]')) about.close(); });
  return ui;
}

export function fillAbout(ui, door) {
  const q = (title, text) => [el('h2', { textContent: title }), el('p', { textContent: text })];
  const page = el('div', { tabIndex: 0 },
    ...q('how do i play?', 'turn the windows so the light from its lamp gets to the room it wants to see. light goes through where two openings meet.'),
    el('p', { textContent: 'click or tap a window for a quarter turn. drag its ring to turn it the other way.' }),
    el('p', { textContent: 'a window without handles is stuck. a chain turns the next window too, but only the way its arrows point. later on one window is broken, and if its cold air reaches the lamp, the lamp goes out.' }),
    ...q('what is this?', 'a short puzzle game about the last animal in a coin-operated pet shop. it’s free and takes about six minutes.'),
    ...(door.open ? q('what did the dollar do?', `it opened the last window, and that could only happen once. on ${niceDate(door.on)} somebody paid ${door.price} for it, a dollar plus card fees. they named the animal and picked the ending everyone sees now.`) : [
      ...q('what does the dollar do?', 'it opens the last window. that can only happen once. whoever does it names the animal and decides if it goes home with them or goes free. after that, everyone who plays sees that ending.'),
      ...q('what do i get?', 'you choose the ending, and your name goes on the tag if you want. rude names won’t be shown. if it goes home with you, you get a page where it lives. you can save it as a file, and it works offline.'),
      ...q(`why ${door.price}?`, `card fees take about ${door.fee}, which leaves a dollar.`),
      ...q('what if two people pay at once?', 'the payment page closes after one sale. if a second payment still gets through, it’s refunded in full.'),
    ]),
    ...q('does it track me?', 'no. there are no cookies, ads or analytics. your progress is kept in your own browser.'),
    el('p', {}, 'the code is on ', el('a', { href: 'https://github.com/Cole-Godfrey/one-left', target: '_blank', textContent: 'github' }), '.'),
  );
  const close = el('button', { className: 'plain', textContent: 'close' });
  close.dataset.close = '1';
  ui.about.replaceChildren(page, close);
}
