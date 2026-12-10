const socialIcons={youtube:'<path d="M23 7s-.2-1.6-.9-2.3c-.9-.9-1.9-.9-2.4-1C16.4 3.5 12 3.5 12 3.5s-4.4 0-7.7.2c-.5.1-1.5.1-2.4 1C1.2 5.4 1 7 1 7S.8 8.8.8 10.7v1.8C.8 14.4 1 16 1 16s.2 1.6.9 2.3c.9.9 2.1.9 2.6 1 1.9.2 7.5.2 7.5.2s4.4 0 7.7-.2c.5-.1 1.5-.1 2.4-1 .7-.7.9-2.3.9-2.3s.2-1.6.2-3.5v-1.8C23.2 8.8 23 7 23 7zM9.7 15.3V7.9l6.4 3.7-6.4 3.7z"/>',facebook:'<path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.7-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.2c-1.2 0-1.5.7-1.5 1.5V12h2.6l-.4 2.9h-2.2v7A10 10 0 0 0 22 12z"/>',instagram:'<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2"/>'};
const socialLinks=[['youtube','YouTube',yt],['facebook','Facebook',fb],['instagram','Instagram',ig]];
function socials(labelled=false){return `<div class="social-icons" aria-label="Church social media">${socialLinks.map(([key,name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Shooters Hill on ${name} (opens in a new tab)" title="${name}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${socialIcons[key]}</svg>${labelled?`<span>${name}</span>`:''}</a>`).join('')}</div>`}
const strip=document.createElement('div');strip.className='connect-strip';strip.innerHTML=`<span>We are not just a church; we are family!</span>${socials()}`;
const stripLinks=strip.querySelector('.social-icons');
stripLinks.setAttribute('aria-label','Church social media and staff email');
stripLinks.insertAdjacentHTML('beforeend','<a class="staff-email-shortcut" href="/staff-email/" aria-label="Staff email sign in" title="Staff Email"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3.5 6 8.5 6.5L20.5 6"/></svg></a>');
document.querySelector('header').before(strip);
document.querySelector('.footer-grid>div:first-child').insertAdjacentHTML('beforeend',socials());
const pagePath = location.pathname.replace(/index.html$/, '');
const gatherings = [
  {
    id: 'evening-of-information',
    eventDate: '2026-11-07',
    title: 'An Evening of Information',
    date: 'Saturday, 7 November 2026',
    time: '4:00 pm',
    caption: 'Bring your family and your questions to Shooters Hill. An attorney will explain wills and land titles, a Sagicor representative will discuss insurance and financial protection, and a funeral director from Golden Gates Mortuary Ltd will walk us through funeral arrangements. Join us for an evening of conversation about the decisions families face when planning ahead.',
    image: '/assets/evening-of-information-2026.jpg',
    calendar: '/evening-of-information.ics'
  },
  {
    id: 'uncommon-favor',
    eventDate: '2026-12-12',
    title: 'Uncommon Favor 2026',
    date: 'Saturday, 12 December 2026',
    time: '9:30 am',
    caption: 'Join our church family for the 11th staging of Uncommon Favor. This year’s theme is “From Limitations to Elevation.” Gather with us in Shooters Hill, Bull Bay, St. Andrew, or follow our official channels for livestream updates.',
    image: '/assets/uncommon-favor-2026.jpg',
    calendar: '/uncommon-favor-2026.ics'
  }
];


const portraitFlyers = [
  ['nicola', 'Nicola Cruickshank'],
  ['taysha', 'Taysha McLean'],
  ['miesha', 'Miesha Green-Codling'],
  ['tajae', 'Tajáe Walker'],
  ['ludisha', 'Ludisha Walker'],
  ['natty', 'Charlton Natty'],
  ['salome', 'Salome Gilburn-Lewis', 1086, 1448],
  ['ralique', 'Ralique Grant', 1086, 1448],
  ['odean', 'Pastor O’Dean Bailey', 1086, 1448]
];

function portraitCarousel(event) {
  if (event.id !== 'uncommon-favor') return '';
  return `<div class="portrait-carousel" role="region" aria-label="Uncommon Favor featured participants" aria-roledescription="carousel">
    <h3>Featuring</h3>
    <div class="portrait-track" id="uncommon-portraits" tabindex="0" aria-label="Portrait flyers. Swipe or use the arrow keys to browse.">
      ${portraitFlyers.map(([slug, name, width = 1199, height = 1312]) => `<a class="portrait-slide" href="/assets/uncommon-favor-${slug}.jpg" data-flyer="uncommon-favor" aria-label="View full ${name} flyer">
        <img src="/assets/uncommon-favor-${slug}.jpg" loading="lazy" alt="Uncommon Favor 2026 featuring ${name}" width="${width}" height="${height}">
      </a>`).join('')}
    </div>
    <div class="portrait-controls">
      <button type="button" data-portrait-step="-1" aria-label="Previous portrait flyer" aria-controls="uncommon-portraits">←</button>
      <span class="portrait-count" role="status">1 / ${portraitFlyers.length}</span>
      <button type="button" data-portrait-step="1" aria-label="Next portrait flyer" aria-controls="uncommon-portraits">→</button>
    </div>
  </div>`;
}

function mountPortraitCarousels() {
  document.querySelectorAll('.portrait-carousel').forEach(carousel => {
    const track = carousel.querySelector('.portrait-track');
    const slides = Array.from(track.children);
    const count = carousel.querySelector('.portrait-count');
    const currentIndex = () => Math.round(track.scrollLeft / track.clientWidth);
    const move = step => {
      const index = (currentIndex() + step + slides.length) % slides.length;
      track.scrollTo({left: index * track.clientWidth, behavior: 'instant'});
    };
    carousel.querySelectorAll('[data-portrait-step]').forEach(button => {
      button.onclick = () => move(Number(button.dataset.portraitStep));
    });
    track.addEventListener('scroll', () => {
      count.textContent = `${currentIndex() + 1} / ${slides.length}`;
    }, {passive: true});
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        move(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
  });
}

function eventCard(event) {
  const artwork = event.image
    ? `<a class="gathering-art" href="${event.image}" data-flyer="${event.id}" aria-label="View full ${event.title} flyer"><img loading="lazy" src="${event.image}" alt="${event.alt || event.title + ' flyer'}"></a>`
    : `<div class="gathering-type" aria-hidden="true"><img src="/assets/church-logo-updated.png" alt=""></div>`;
  return `<article class="gathering" id="${event.id}">${artwork}${portraitCarousel(event)}<div class="gathering-body">
    <p class="gathering-date">${event.date}${event.time ? ' · ' + event.time + ' Jamaica time' : ''}</p>
    <h2>${event.title}</h2><p>${event.caption}</p>
    <div class="actions"><a class="btn" href="${maps}" target="_blank" rel="noopener noreferrer">Get directions ↗</a>
    ${event.id === 'uncommon-favor' ? '<a class="btn" href="/events/uncommon-favor-2026/">View programme</a>' : ''}
    ${event.calendar ? `<a class="btn outline" href="${event.calendar}" download>Add to calendar ↓</a>` : ''}</div>
    <button type="button" class="share-event textlink" data-share="${event.id}">Share event ↗</button>
    <span class="share-status" role="status"></span></div></article>`;
}

const jamaicaCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Jamaica', year: 'numeric', month: '2-digit', day: '2-digit'
});

function upcomingGatherings(now = new Date()) {
  const date = calendarDayKey(now);
  return gatherings.filter(event => event.eventDate >= date);
}

function gatheringsSection() {
  const upcoming = upcomingGatherings();
  return `<section class="gatherings-section" ${upcoming.length ? '' : 'hidden'}><h2>Upcoming gatherings</h2><div class="gathering-grid">${upcoming.map(eventCard).join('')}</div></section>`;
}

function calendarDayKey(now = new Date()) {
  const parts = jamaicaCalendar.formatToParts(now);
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type).value).join('-');
}

function mountChurchCalendar() {
  const calendar = document.createElement('section');
  calendar.className = 'church-calendar';
  calendar.setAttribute('aria-labelledby', 'church-calendar-title');
  calendar.innerHTML = `
    <span class="eyebrow">Plan your visit</span>
    <h2 id="church-calendar-title">Church Calendar</h2>
    <p>Worship and upcoming gatherings in Shooters Hill. All times are Jamaica time.</p>
    <div class="calendar-layout">
      <div class="calendar-panel">
        <div class="calendar-toolbar">
          <button type="button" data-month="-1" aria-label="Previous month">‹</button>
          <h3 id="calendar-month" aria-live="polite"></h3>
          <button type="button" data-month="1" aria-label="Next month">›</button>
        </div>
        <div class="calendar-days" aria-label="Days of the month"></div>
        <button class="calendar-today textlink" type="button">Today</button>
      </div>
      <div class="calendar-agenda">
        <h3>This month’s gatherings</h3>
        <ul></ul>
        <p class="calendar-empty" hidden>No upcoming gatherings this month.</p>
        <a class="textlink" href="/events/">View Events ↗</a>
      </div>
    </div>`;
  document.querySelector('main>.visit').before(calendar);

  const monthLabel = calendar.querySelector('#calendar-month');
  const days = calendar.querySelector('.calendar-days');
  const agenda = calendar.querySelector('.calendar-agenda ul');
  const empty = calendar.querySelector('.calendar-empty');
  const monthFormat = new Intl.DateTimeFormat('en-JM', {month: 'long', year: 'numeric', timeZone: 'UTC'});
  const dayFormat = new Intl.DateTimeFormat('en-JM', {weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC'});
  const currentMonth = () => new Date(calendarDayKey().slice(0, 7) + '-01T00:00:00Z');
  let month = currentMonth();

  function render() {
    const today = calendarDayKey();
    const monthKey = month.toISOString().slice(0, 7);
    const lastDay = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
    const events = upcomingGatherings().filter(event => event.eventDate.startsWith(monthKey + '-'));
    monthLabel.textContent = monthFormat.format(month);
    days.innerHTML = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => `<span class="calendar-weekday">${day}</span>`).join('');
    days.innerHTML += '<span aria-hidden="true"></span>'.repeat(month.getUTCDay());
    agenda.replaceChildren();

    for (let day = 1; day <= lastDay; day++) {
      const key = monthKey + '-' + String(day).padStart(2, '0');
      const date = new Date(key + 'T00:00:00Z');
      const entries = events.filter(event => event.eventDate === key);
      if (key >= today && date.getUTCDay() === 6) {
        entries.unshift({title: 'Sabbath worship', time: '9:30 am–4:00 pm'});
      }
      const cell = document.createElement('time');
      cell.dateTime = key;
      cell.textContent = day;
      cell.classList.toggle('calendar-has-event', entries.length > 0);
      cell.setAttribute('aria-label', dayFormat.format(date) + (entries.length ? ', ' + entries.length + ' gatherings' : ''));
      if (key === today) cell.setAttribute('aria-current', 'date');
      days.append(cell);
      for (const entry of entries) {
        const item = document.createElement('li');
        const title = document.createElement('strong');
        const detail = document.createElement('span');
        const decoded = document.createElement('textarea');
        decoded.innerHTML = entry.title;
        title.textContent = decoded.value;
        detail.textContent = [dayFormat.format(date), entry.time].filter(Boolean).join(' · ');
        item.append(title, detail);
        agenda.append(item);
      }
    }
    empty.hidden = agenda.childElementCount > 0;
  }

  calendar.querySelectorAll('[data-month]').forEach(button => button.addEventListener('click', () => {
    month.setUTCMonth(month.getUTCMonth() + Number(button.dataset.month));
    render();
  }));
  calendar.querySelector('.calendar-today').addEventListener('click', () => {
    month = currentMonth();
    render();
  });
  render();
  return render;
}

let refreshChurchCalendar;

if (pagePath === '/updates/') {
  document.querySelector('main').innerHTML = `<div class="updates-head"><span class="eyebrow">Life at Shooters Hill</span><h1>Church Life<br><em>& Updates</em></h1><p>Gatherings, announcements and moments from our church family.</p></div>${gatheringsSection()}<section class="updates-connect"><div><h2>Follow our church</h2><p>Find service broadcasts and announcements on our official channels.</p></div>${socials(true)}</section>`;
}
if (pagePath === '/events/') {
  document.querySelector('.pagehead').insertAdjacentHTML('afterend', gatheringsSection());
  document.querySelectorAll('.notice').forEach(note => {
    if (note.textContent.includes('No upcoming special events')) note.remove();
  });
}
if (pagePath === '/') {
  document.querySelector('main>.visit').insertAdjacentHTML('beforebegin', gatheringsSection());
  refreshChurchCalendar = mountChurchCalendar();

}
async function loadChurchContent() {
  const query = `{
    "page": *[_type == "churchPage" && path == $path][0]{title, copy[]{original, text}},
    "posts": *[_type == "churchPost"] | order(date desc, _id asc){
      _id, title, kind, details, date, "posterUrl": poster.asset->url, "posterAlt": poster.alt
    }
  }`;
  const path = pagePath.endsWith('/') ? pagePath : pagePath + '/';
  const url = new URL('https://l7aiz2j9.api.sanity.io/v2025-02-19/data/query/production');
  url.search = new URLSearchParams({query, perspective: 'published', '$path': JSON.stringify(path)});
  const response = await fetch(url, {credentials: 'omit', signal: AbortSignal.timeout(5000)});
  if (!response.ok) throw new Error('Sanity query returned ' + response.status);
  return (await response.json()).result;
}

function applyPageCopy(page) {
  const main = document.querySelector('main');
  const replacements = new Map((page?.copy || [])
    .filter(({original, text}) => typeof original === 'string' && typeof text === 'string' && original !== text)
    .map(({original, text}) => [original.replace(/\s+/g, ' ').trim(), text]));
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const original = node.data.replace(/\s+/g, ' ').trim();
    if (replacements.has(original)) node.data = node.data.replace(node.data.trim(), () => replacements.get(original));
  }
}

function escapeChurchText(value) {
  const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function applyChurchPosts(posts) {
  const grid = document.querySelector('.gathering-grid');
  if (!grid) return;
  const dates = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });
  for (const post of posts.filter(post => post.kind === 'event' && post.title)) {
    const existing = gatherings.find(event => post._id.startsWith('event-' + event.id + '-'));
    const eventDate = post.date || existing?.eventDate;
    const date = new Date(eventDate);
    const event = {
      ...existing,
      eventDate,
      id: existing?.id || escapeChurchText(post._id),
      title: escapeChurchText(post.title),
      caption: escapeChurchText(post.details ?? existing?.caption),
      date: Number.isNaN(date.valueOf()) ? existing?.date || '' : dates.format(date),
      image: post.posterUrl?.startsWith('https://cdn.sanity.io/images/l7aiz2j9/production/')
        ? escapeChurchText(post.posterUrl) : existing?.image,
      alt: escapeChurchText(post.posterAlt)
    };
    if (existing) Object.assign(existing, event);
    else gatherings.push(event);
  }
  const upcoming = upcomingGatherings();
  grid.innerHTML = upcoming.map(eventCard).join('');
  grid.closest('.gatherings-section').hidden = upcoming.length === 0;

  const updates = document.querySelector('.updates-head');
  const announcements = posts.filter(post => post.kind !== 'event' && post.title);
  if (updates && announcements.length) {
    updates.insertAdjacentHTML('afterend', `<section><h2>Announcements</h2>${announcements.map(post =>
      `<article><h3>${escapeChurchText(post.title)}</h3><p>${escapeChurchText(post.details)}</p></article>`
    ).join('')}</section>`);
  }
}

async function connectChurchContent() {
  try {
    const {page, posts} = await loadChurchContent();
    applyChurchPosts(posts);
    refreshChurchCalendar?.();
    applyPageCopy(page);
  } catch (error) {
    console.warn('Using local church content because Sanity could not load.', error);
  }
  mountPortraitCarousels();
  document.querySelectorAll('[data-flyer]').forEach(link => {
    const flyerUrl = link.getAttribute("href");
    const flyerAlt = link.querySelector("img").alt;
    const dialog = document.createElement('dialog');
    dialog.className = 'flyer-dialog';
    dialog.setAttribute('aria-label', link.getAttribute('aria-label'));
    dialog.innerHTML = `<button class="close-flyer">Close ×</button><img src="${flyerUrl}" loading="lazy" alt="${flyerAlt}"><a href="${flyerUrl}" download>Download flyer ↓</a>`;
    document.body.append(dialog);
    link.onclick = e => { e.preventDefault(); dialog.showModal(); };
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  });
  document.querySelectorAll('[data-share]').forEach(button => {
    button.onclick = async () => {
      const event = gatherings.find(item => item.id === button.dataset.share);
      const url = location.origin + '/updates/#' + event.id;
      try {
        if (navigator.share) await navigator.share({title:event.title, text:[event.date, event.time].filter(Boolean).join(' · '), url});
        else { await navigator.clipboard.writeText(url); button.nextElementSibling.textContent = 'Event link copied.'; }
      } catch (error) {
        if (error.name !== 'AbortError') button.nextElementSibling.textContent = url;
      }
    };
  });
}

connectChurchContent();
