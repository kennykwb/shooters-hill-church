const yt='https://www.youtube.com/channel/UCgstM8XDMcfls60K7oP8wkw',fb='https://www.facebook.com/share/1hk3Rvx2Nk/?mibextid=wwXIfr',ig='https://www.instagram.com/cogjshootershill?dlrf=MWE4bXdoY24xaGhxZg%3D%3D&utm_source=qr',maps='https://maps.google.com/?q=17.950003,-76.700005';
const pages=['Home','About','Ministries','Events','Updates','Watch Live','Giving','Contact'];const paths=['/','/about/','/ministries/','/events/','/updates/','/watch/','/giving/','/contact/'];const current=location.pathname.replace(/index.html$/,'');const active=Math.max(0,paths.indexOf(current));
const brand=`<img class="church-logo" src="/assets/church-logo-updated.png" alt="Church of God (Seventh Day) emblem"><span>THE CHURCH OF GOD<br>(SEVENTH DAY)<br><small>SHOOTERS HILL</small></span>`;
const button=(label,url,style='')=>`<a class="btn ${style}" href="${url}">${label} <span aria-hidden="true">↗</span></a>`;
const heading=(tag,title,desc)=>`<div class="pagehead"><div class="eyebrow">${tag}</div><h1>${title}</h1><p>${desc}</p></div>`;
const visit=`<section class="visit"><div><span class="eyebrow">There’s a place for you</span><h2>Come worship<br><em>with us.</em></h2><p>Saturdays · 9:30 am–4:00 pm<br>Shooters Hill, Jamaica</p></div>${button('Plan your visit','/contact/')}</section>`;
const highlightSlides=[
  {
    "src": "https://cdn.sanity.io/images/l7aiz2j9/production/8b80a4a3d9f21083a1fbb451fd112715b751547c-1600x1200.webp",
    "title": "United in Faith",
    "caption": "A congregation gathered in expectation and fellowship.",
    "alt": "Congregation seated together during Uncommon Favor 2026"
  },
  {
    "src": "https://cdn.sanity.io/images/l7aiz2j9/production/5c07a2b0ffac7f11169d8c015b08a5d02b1f0599-1600x1200.webp",
    "title": "Hearts Lifted in Worship",
    "caption": "A powerful moment of praise and thanksgiving.",
    "alt": "Worshippers standing and raising their hands in praise"
  },
  {
    "src": "https://cdn.sanity.io/images/l7aiz2j9/production/6ea61bdaaa70a29a0c4db2fd6cdd67fceed55ecb-1600x1200.webp",
    "title": "Together in His Presence",
    "caption": "Sharing the joy of worship as one church family.",
    "alt": "Church members seated together in the sanctuary"
  },
  {
    "src": "https://cdn.sanity.io/images/l7aiz2j9/production/1e4ad5fa9f0f5950b372afc97dd8948b380116cf-1600x1200.webp",
    "title": "Serving Through Music",
    "caption": "Using our gifts and talents to glorify God.",
    "alt": "Church musicians playing keyboards and guitar"
  }
];
const highlightsMarkup=`<section class="home-highlights" aria-labelledby="highlights-title">
  <div class="highlights-heading"><span class="eyebrow">Church life · 12 December 2026 · Event highlights</span>
  <h1 id="highlights-title">Uncommon Favor <em>2026</em></h1>
  <p>Moments of faith, worship and fellowship. From Limitations to Elevation.</p></div>
  <div class="highlights-carousel" role="region" aria-label="Uncommon Favor photo highlights" aria-roledescription="carousel">
    ${highlightSlides.map((slide,index)=>`<figure class="highlight-slide" ${index ? 'hidden' : ''} aria-label="${index+1} of ${highlightSlides.length}">
      <picture><source media="(max-width: 700px)" srcset="${slide.src}?w=800&amp;q=85&amp;auto=format"><img src="${slide.src}" alt="${slide.alt}" width="1600" height="1200" ${index ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></picture>
      <figcaption><strong>${slide.title}</strong><span>${slide.caption}</span></figcaption></figure>`).join('')}
    <div class="highlight-controls"><button type="button" data-highlight-prev aria-label="Previous photo">‹</button>
      <span data-highlight-count aria-live="off">1 / ${highlightSlides.length}</span>
      <button type="button" data-highlight-next aria-label="Next photo">›</button>
      <button type="button" data-highlight-toggle>Pause slideshow</button>
    </div></div></section>`;
const home=`${highlightsMarkup}<div class="service-bar"><span><strong>Let’s spend Sabbath together.</strong></span><span>SATURDAYS &nbsp; 9:30 AM–4:00 PM</span><a href="${maps}" target="_blank" rel="noopener">SHOOTERS HILL, JAMAICA ↗</a></div><section class="daily-scripture" aria-labelledby="daily-scripture-title"><div class="daily-scripture-inner"><div class="daily-scripture-heading"><span class="eyebrow">Daily encouragement</span><h2 id="daily-scripture-title">Verse of the Day</h2><span class="daily-scripture-date" data-verse-date></span></div><div class="daily-scripture-content"><p class="daily-scripture-status" data-verse-status role="status">Loading today's Scripture…</p><blockquote data-verse-text hidden></blockquote><p class="daily-scripture-reference" data-verse-reference hidden></p><p class="daily-scripture-copyright" data-verse-copyright hidden></p><a class="textlink" data-verse-link href="https://www.bible.com/verse-of-the-day" target="_blank" rel="noopener noreferrer">Read on YouVersion ↗</a></div></div></section><section class="intro"><div class="eyebrow">Welcome to Shooters Hill</div><div><h2>Rooted in faith.<br><em>Growing together.</em></h2><p>We are the Shooters Hill branch of the wider Church of God (Seventh Day) Conference. Whether you’re visiting for the first time or returning to worship, you are welcome to join us.</p><a class="textlink" href="/about/">Get to know us ↗</a></div></section><section class="split"><img src="/assets/congregation.jpg" alt="Members of the Shooters Hill congregation gathered at church" loading="lazy"><div><span class="eyebrow">Life in community</span><h2>More than a place.<br><em>A people.</em></h2><p>Make time for worship, encouragement, and fellowship. There is something special about gathering together.</p><a class="textlink" href="/ministries/">Explore church life ↗</a></div></section><section><div class="section-heading"><div><span class="eyebrow">Your next step</span><h2>Connect with us.</h2></div><div class="home-next-links"><a class="textlink" href="/events/">View gatherings ↗</a><a class="textlink" href="/giving/">Giving ↗</a></div></div><div class="cards"><article class="card"><span class="number">01</span><h3>Join us this Sabbath</h3><p>Gather with us in Shooters Hill on Saturdays, from 9:30 am to 4:00 pm.</p><a class="textlink" href="/contact/">Find your way ↗</a></article><article class="card"><span class="number">02</span><h3>Worship from wherever</h3><p>Watch the Sabbath livestream here or catch up on a previous service.</p><a class="textlink" href="/watch/">Watch online ↗</a></article><article class="card"><span class="number">03</span><h3>Stay connected</h3><p>Follow our church on Facebook and Instagram for updates and encouragement.</p><a class="textlink" href="${fb}" target="_blank" rel="noopener">Church updates ↗</a></article></div></section>${visit}`;
const about=heading('Our church','A church.<br><em>A family.</em>','We are not just a church; we are family!')+`<section class="two-col"><div><span class="eyebrow">Shooters Hill · Jamaica</span><h2>A local church.<br><em>A wider family.</em></h2><p>Welcome to The Church of God (Seventh Day), Shooters Hill. We are a local branch of the Jamaica Conference, gathering on Saturdays for worship and fellowship.</p><p>Our shared faith centres on Jesus Christ, the teaching of the Bible, and the seventh-day Sabbath. Come and get to know our church family.</p>${button('Visit Shooters Hill','/contact/')}</div><img src="/assets/congregation.jpg" alt="Shooters Hill church congregation" style="width:100%;height:470px;object-fit:cover"></section><section class="dark"><span class="eyebrow">Our shared purpose</span><h2>Follow Jesus.<br><em>Serve together.</em></h2><p>As part of the Jamaica Conference, we share a mission to make disciples and equip people for service. We seek to express our faith through worship, compassion, sharing the gospel, fellowship, and discipleship.</p><a class="textlink" href="https://www.cog7dayjamaica.com/whatwedo" target="_blank" rel="noopener">Explore our Conference’s approach ↗</a></section><section><div class="section-heading"><div><span class="eyebrow">Our foundation</span><h2>What we believe.</h2></div><a class="textlink" href="https://www.cog7dayjamaica.com/doctrine" target="_blank" rel="noopener">Read the full statement of faith ↗</a></div><p>This introduction summarises the Jamaica Conference’s published beliefs.</p><div class="cards"><article class="card"><span class="number">01</span><h3>Jesus at the centre</h3><p>Jesus Christ is the head of the Church and the focus of our faith. Salvation comes by God’s grace through faith in Him.</p></article><article class="card"><span class="number">02</span><h3>Guided by Scripture</h3><p>The Old and New Testaments are God’s inspired Word and our authority for faith and daily life.</p></article><article class="card"><span class="number">03</span><h3>The Sabbath</h3><p>The seventh-day Sabbath is a gift for rest, worship, and doing good.</p></article></div><details><summary>Life in the Spirit</summary><p>We seek the Holy Spirit’s guidance and power for daily living and service, with faith, obedience, and love as evidence of His work.</p></details><details><summary>Baptism and the Lord’s Supper</summary><p>The Conference teaches baptism by immersion following faith and repentance, and an annual Lord’s Supper accompanied by footwashing.</p></details><details><summary>Our hope in Christ</summary><p>We look forward to Jesus Christ’s return and God’s eternal kingdom.</p></details><a class="textlink" href="https://www.cog7dayjamaica.com/whoweare" target="_blank" rel="noopener">Our identity as believers ↗</a></section><section class="history"><div class="eyebrow">Our wider church story</div><h2>Our roots in Jamaica.</h2><p>The following milestones describe the Jamaica Conference’s history, rather than the founding of the Shooters Hill branch.</p><div class="cards"><article class="card"><span class="number">1930</span><h3>A beginning in a home</h3><p>At Hannah Smith’s invitation, Elder James Murray came from Trinidad on June 14, 1930. Prayer meetings and Bible studies began at her home on Long Mountain Road, now Mountain View Avenue.</p></article><article class="card"><span class="number">1931–33</span><h3>A growing fellowship</h3><p>As the congregation grew, the church sought a site for a building. Elder Charles J. Ellis joined the work and supervised it under Elder Murray’s direction.</p></article><article class="card"><span class="number">1933</span><h3>Caribbean connections</h3><p>On November 4, 1933, Elder Ellis was appointed the British West Indies representative by the General Conference in Salem, West Virginia. He later became the recognised Caribbean leader after Elder Murray’s death.</p></article></div><a class="textlink" href="https://www.cog7dayjamaica.com/history" target="_blank" rel="noopener">Read the Conference history ↗</a></section>`+visit;
const ministries=heading('Church life','Many gifts.<br><em>One family.</em>','Growing in faith, encouraging one another, and serving together.')+`<section><div class="two-col"><div><span class="eyebrow">Serving together</span><h2>There is a place<br><em>to contribute.</em></h2></div><div><p>The Jamaica Conference describes its departments as ways for believers to use their gifts, strengthen the church, and serve others. Every contribution matters.</p><p>Ask us during your visit about activities and opportunities here at Shooters Hill.</p>${button('Plan a visit','/contact/')}</div></div><div class="section-heading" style="margin-top:60px"><div><span class="eyebrow">Our wider church family</span><h2>Conference ministries.</h2></div><a class="textlink" href="https://www.cog7dayjamaica.com/departments" target="_blank" rel="noopener">Explore the departments ↗</a></div><p>These ministries are listed by the Jamaica Conference. Contact Shooters Hill in person for local participation, leaders, and meeting times.</p><div class="cards"><article class="card"><span class="number">01</span><h3>Women’s Ministry</h3><p>Find the Conference’s information about its ministry for women.</p></article><article class="card"><span class="number">02</span><h3>Men’s Ministry</h3><p>Explore the wider church’s national men’s ministry.</p></article><article class="card"><span class="number">03</span><h3>Youth · F.Y.C.</h3><p>The Faithful Youth Challengers’ Department is part of the Conference’s ministry structure.</p></article></div><div class="notice">The Conference also lists an evangelism team, a Ministerial Council, and a wellness ministry. Its website provides the national information; local arrangements will be added as confirmed.</div></section><section class="dark"><span class="eyebrow">Shooters Hill online</span><h2>Faith, beyond<br><em>the church walls.</em></h2><p>Our technical team supports the church’s livestream production. Watch our services online or ask in person about helping the team.</p>${button('Watch online','/watch/','light')}</section>`+visit;
const events=heading('Gather with us','Life together.','Our regular gathering and where to find the latest church announcements.')+`<section class="two-col"><div><span class="eyebrow">Our weekly gathering</span><div class="schedule"><div class="calendar">EVERY<b>SAT</b></div><div><h3>Sabbath gathering</h3><p>9:30 am–4:00 pm<br>Shooters Hill, Jamaica</p><a class="textlink" href="${maps}" target="_blank" rel="noopener">Get directions ↗</a></div></div><a class="btn" href="/sabbath.ics" download>Add weekly gathering to calendar ↓</a></div><div><h2>Stay in the loop.</h2><p>Check our Facebook page for current flyers, special services, and church announcements.</p>${button('See church announcements',fb)}<p class="notice">Special event dates will appear here once confirmed. No upcoming special events have been added yet.</p></div></section>`+visit;
let pastStreams = [];
function replayCard([id, title]) {
  title = title.replace(/[&<>"\']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"\'":'&#39;'}[character]));
  return `<article class="replay-card">
    <iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${title}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
    <h3>${title}</h3>
    <a class="textlink" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>
  </article>`;
}
const watch = heading('Worship online', 'Watch live from Shooters Hill.', 'Join us for Sabbath worship on Saturdays, 9:30 am–4:00 pm, Jamaica time.') + `
<section aria-label="Church livestream" style="max-width:1240px;margin:auto;padding:clamp(18px,4vw,56px) clamp(12px,4vw,48px)">
  <iframe title="Shooters Hill live worship service" id="service-player" src="https://www.youtube.com/embed/live_stream?channel=UCgstM8XDMcfls60K7oP8wkw&amp;playsinline=1" style="display:block;width:100%;height:auto;aspect-ratio:16/9;border:0;background:#171411" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
  <p id="live-status" role="status">Checking for the current broadcast…</p>
  <div class="actions">${button('Past services', yt+'/streams')} ${button('Watch on YouTube', yt+'/live')}${button('Giving', '/giving/', 'light')}</div>
</section>
<section class="past-streams" aria-labelledby="past-streams-title">
  <span class="eyebrow">Service replays</span>
  <h2 id="past-streams-title">Past Streams</h2>
  <p>Watch our six most recent completed broadcasts.</p><p id="replay-status" role="status"></p>
  <div id="replay-player"><p>Loading recent broadcasts…</p></div>
  <div class="replay-nav" role="group" aria-label="Past stream navigation">
    <button type="button" class="btn outline" id="replay-previous" disabled aria-label="Previous replay">Previous</button>
    <span id="replay-position" role="status" aria-atomic="true">Loading…</span>
    <button type="button" class="btn outline" id="replay-next" disabled aria-label="Next replay">Next</button>
  </div>
  ${button('See all past streams on YouTube',yt+'/streams','outline')}
</section>` + visit;
const contact=heading('Visit & connect','We’d love to welcome you.','Find us in Shooters Hill, Jamaica, and stay connected online.')+`<section class="two-col"><div><span class="eyebrow">Plan your visit</span><h2>See you<br><em>this Sabbath.</em></h2><p><strong>Saturday gathering</strong><br>9:30 am–4:00 pm<br>Shooters Hill, Jamaica</p>${button('Get directions',maps)}<details><summary>When should I come?</summary><p>Our Saturday gathering begins at 9:30 am and continues until 4:00 pm.</p></details><details><summary>Can I watch online?</summary><p>Yes. Visit our <a class="textlink" href="/watch/">Watch Live page</a> to join the broadcast and find previous services.</p></details></div><div><iframe class="map" title="Map showing Shooters Hill church location" src="https://maps.google.com/maps?q=17.950003,-76.700005&z=16&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><p><a class="textlink" href="${maps}" target="_blank" rel="noopener">Open location in Google Maps ↗</a></p></div></section><section class="dark"><span class="eyebrow">Keep in touch</span><h2>One church.<br><em>More ways to connect.</em></h2><div class="actions">${button('Facebook',fb,'outline')}${button('Instagram',ig,'outline')}${button('YouTube',yt,'outline')}</div></section>`;
document.body.innerHTML=`<a class="skip" href="#main">Skip to content</a><header><a class="brand" href="/" aria-label="Shooters Hill church home">${brand}</a><button class="menu" aria-expanded="false" aria-controls="navigation">Menu ☰</button><nav id="navigation" aria-label="Main navigation">${pages.map((p,i)=>`<a href="${paths[i]}" ${p==='Giving'?'class="nav-giving"':''} ${active===i?'aria-current="page"':''}>${p}</a>`).join('')}</nav></header><main id="main">${[home,about,ministries,events,'',watch,'<div id="giving-root"><section><h1>Giving</h1><p>Online giving is not yet available. Please do not submit any payment details.</p></section></div>',contact][active]}</main><footer class="footer"><div class="footer-grid"><div><a class="brand" href="/">${brand}</a><p>We are not just a church; we are family!<br>Saturdays · 9:30 am–4:00 pm<br>Shooters Hill, Jamaica</p></div><div><span class="eyebrow">Explore</span><a href="/staff-email/">Staff Email ↗</a>${pages.slice(1).map((p,i)=>`<a href="${paths[i+1]}">${p} ↗</a>`).join('')}</div><div><span class="eyebrow">Stay connected</span><a href="${yt}">YouTube ↗</a><a href="${fb}">Facebook ↗</a><a href="${ig}">Instagram ↗</a><a href="${maps}">Directions ↗</a><a href="https://www.cog7dayjamaica.com/" target="_blank" rel="noopener">Jamaica Conference ↗</a></div></div><div class="copyright"><span>© ${new Date().getFullYear()} THE CHURCH OF GOD (SEVENTH DAY), SHOOTERS HILL</span><span>JAMAICA</span></div></footer>`;
const menuButton=document.querySelector('.menu'), navigation=document.querySelector('#navigation');
function setMenu(open){navigation.classList.toggle('open',open);menuButton.setAttribute('aria-expanded',String(open));menuButton.textContent=open?'Close ×':'Menu ☰';}
menuButton.onclick=()=>setMenu(!navigation.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navigation.classList.contains('open')){setMenu(false);menuButton.focus();}});
document.addEventListener('click',e=>{if(!e.target.closest('header'))setMenu(false);});
navigation.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false);});
matchMedia('(max-width:1000px)').addEventListener('change',()=>setMenu(false));
// External services must open outside the embedded Site preview.
document.querySelectorAll('a[href^="https://"]').forEach(link=>{link.target="_blank";link.rel="noopener noreferrer"});

const replayPlayer = document.querySelector('#replay-player');
if (replayPlayer) {
  const position = document.querySelector('#replay-position');
  const status = document.querySelector('#replay-status');
  const previous = document.querySelector('#replay-previous');
  const next = document.querySelector('#replay-next');
  let replayIndex = 0;
  let refreshing = false;

  function showReplay(step) {
    if (!pastStreams.length) return;
    replayIndex = (replayIndex + step + pastStreams.length) % pastStreams.length;
    replayPlayer.innerHTML = replayCard(pastStreams[replayIndex]);
    position.textContent = (replayIndex + 1) + ' of ' + pastStreams.length;
  }
  previous.addEventListener('click', () => showReplay(-1));
  next.addEventListener('click', () => showReplay(1));

  async function refreshReplays() {
    if (refreshing || document.hidden) return;
    refreshing = true;
    try {
      const response = await fetch('/api/past-streams/', { cache: 'no-cache', signal: AbortSignal.timeout(16000) });
      if (!response.ok) throw new Error('Replays unavailable');
      const data = await response.json();
      if (!Array.isArray(data.streams) || !data.streams.length ||
          data.streams.some(stream => !/^[A-Za-z0-9_-]{11}$/.test(stream.videoId) || typeof stream.title !== 'string')) {
        throw new Error('Invalid replay listing');
      }
      const selectedId = pastStreams[replayIndex]?.[0];
      pastStreams = data.streams.slice(0, 6).map(stream => [stream.videoId, stream.title]);
      const selectedIndex = pastStreams.findIndex(stream => stream[0] === selectedId);
      replayIndex = Math.max(0, selectedIndex);
      if (selectedIndex < 0) showReplay(0);
      else position.textContent = (replayIndex + 1) + ' of ' + pastStreams.length;
      previous.disabled = next.disabled = pastStreams.length < 2;
      status.textContent = '';
    } catch {
      status.textContent = 'Unable to refresh recent broadcasts. Retrying automatically. You can also view all past streams on YouTube.';
      if (!pastStreams.length) {
        replayPlayer.textContent = '';
        position.textContent = 'Waiting for broadcasts';
      }
    } finally {
      refreshing = false;
    }
  }
  refreshReplays();
  setInterval(refreshReplays, 60000);
  document.addEventListener('visibilitychange', refreshReplays);
  window.addEventListener('online', refreshReplays);
}

const servicePlayer = document.getElementById('service-player');
if (servicePlayer) {
  const liveStatus = document.getElementById('live-status');
  let checking = false;
  async function refreshLive() {
    if (checking || document.hidden) return;
    checking = true;
    try {
      const response = await fetch('/api/live/?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(16000) });
      if (!response.ok) throw new Error('Broadcast lookup unavailable');
      const data = await response.json();
      if (!/^[A-Za-z0-9_-]{11}$/.test(data.videoId || '')) throw new Error('No broadcast returned');
      const src = 'https://www.youtube-nocookie.com/embed/' + data.videoId + '?playsinline=1';
      if (servicePlayer.src !== src) servicePlayer.src = src;
      liveStatus.textContent = data.isLive ? 'Live now' + (data.title ? ' — ' + data.title : '') : 'Latest service. This page checks automatically for new broadcasts.';
    } catch {
      liveStatus.textContent = 'Checking again shortly. You can also use Watch on YouTube to open our live channel.';
    } finally {
      checking = false;
    }
  }
  refreshLive();
  setInterval(refreshLive, 30000);
  document.addEventListener('visibilitychange', refreshLive);
  window.addEventListener('online', refreshLive);
}


/* Photo memories are separate from upcoming events and never use event promotion markup. */
(function mountHomeHighlights(){
  const root=document.querySelector('.highlights-carousel');
  if(!root)return;
  const slides=Array.from(root.querySelectorAll('.highlight-slide'));
  const count=root.querySelector('[data-highlight-count]');
  const toggle=root.querySelector('[data-highlight-toggle]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let index=0, playing=!motion.matches, timer;
  function show(step){
    index=(index+step+slides.length)%slides.length;
    slides.forEach((slide,i)=>{slide.hidden=i!==index;});
    count.textContent=(index+1)+' / '+slides.length;
  }
  function schedule(){
    clearInterval(timer);
    if(playing&&!document.hidden&&!root.matches(':hover')&&!root.contains(document.activeElement))timer=setInterval(()=>show(1),10000);
  }
  function setPlaying(value){
    playing=value;toggle.textContent=playing?'Pause slideshow':'Play slideshow';
    schedule();
  }
  root.querySelector('[data-highlight-prev]').addEventListener('click',()=>{show(-1);schedule();});
  root.querySelector('[data-highlight-next]').addEventListener('click',()=>{show(1);schedule();});
  toggle.addEventListener('click',()=>setPlaying(!playing));
  root.addEventListener('mouseenter',schedule);root.addEventListener('mouseleave',schedule);
  root.addEventListener('focusin',schedule);root.addEventListener('focusout',()=>setTimeout(schedule,0));
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',e=>{if(e.matches)setPlaying(false);});
  setPlaying(playing);
})();

/* Daily scripture in KJV, with a clearly attributed local selection when needed. */
(function mountDailyScripture(){
  const root=document.querySelector('.daily-scripture');
  if(!root)return;
  const dateLabel=root.querySelector('[data-verse-date]'), status=root.querySelector('[data-verse-status]'),
    verse=root.querySelector('[data-verse-text]'), reference=root.querySelector('[data-verse-reference]'),
    copyright=root.querySelector('[data-verse-copyright]'), link=root.querySelector('[data-verse-link]');
  const timezone='America/Jamaica';
  const dayKey=()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(type=>parts.find(p=>p.type===type).value).join('-');};
  let loadedDay='', lastAttempt=0, busy=false, shownDay='';
  function fallback(loading=false){
    verse.hidden=reference.hidden=copyright.hidden=true;
    status.hidden=false;status.textContent=loading?"Loading today's Scripture…":"Today's Scripture could not be loaded. Please try again shortly.";
    link.href='https://www.bible.com/verse-of-the-day';link.textContent="Read on YouVersion ↗";
  }
  async function refresh(force=false){
    if(document.hidden||busy)return;
    const today=dayKey();
    if(shownDay!==today){fallback(true);shownDay=today;lastAttempt=0;}
    dateLabel.textContent=new Intl.DateTimeFormat('en-JM',{timeZone:timezone,dateStyle:'long'}).format(new Date());
    if(loadedDay===today||(!force&&Date.now()-lastAttempt<300000))return;
    busy=true;lastAttempt=Date.now();
    try{
      const response=await fetch('/api/verse-of-day/',{signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw Error('Verse unavailable');
      const data=await response.json();
      if(dayKey()!==today||data.date!==today||data.version!=='KJV'||!['youversion','church'].includes(data.source)||typeof data.text!=='string'||!data.text.trim()||typeof data.reference!=='string'||!data.reference.trim()||typeof data.copyright!=='string'||!data.copyright.trim()||!/^https:\/\/www\.bible\.com\/bible\/1\//.test(data.url))throw Error('Invalid daily verse');
      verse.textContent=data.text;reference.textContent=data.reference+' (KJV)';copyright.textContent=data.copyright;
      link.href=data.url;link.textContent='Read in the Bible App ↗';
      verse.hidden=reference.hidden=copyright.hidden=false;status.hidden=true;loadedDay=data.source==='youversion'?today:'';
    }catch{if(verse.hidden)fallback();}finally{busy=false;}
  }
  refresh(true);setInterval(()=>refresh(),30000);
  document.addEventListener('visibilitychange',()=>refresh());
  window.addEventListener('online',()=>refresh(true));
})();
