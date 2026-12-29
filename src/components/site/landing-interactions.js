export function mountLanding(root) {
const timers = new Set();
const after = (callback, delay) => {
  const timer = window.setTimeout(() => { timers.delete(timer); callback(); }, delay);
  timers.add(timer);
};
const SKY = [[0.0, "6:40", "#0B1020", "#13203A", "#8FA6C9", "early"], [0.18, "9:00", "#102033", "#1C3350", "#A9C2DE", "morning"], [0.38, "12:10", "#15344A", "#1F5068", "#BCD8E4", "midday"], [0.58, "15:20", "#2A2F3C", "#4A3B36", "#E4C7A8", "afternoon"], [0.78, "17:45", "#2B1E22", "#6B3522", "#F0B089", "dusk"], [1.0, "20:10", "#0A0C14", "#161B2B", "#93A3C4", "night"]];
const SCENES = [{"t": "9:00", "m": "am", "title": "Take the pills with breakfast", "sub": null, "kind": "now", "a": "Mark taken", "b": "Not sure", "rows": [["2pm", "Physiotherapy", "Elm Street clinic", 0], ["2:50pm", "Pick up the prescription", "Boots on the high street", 0], ["4:30pm", "Collect the dry cleaning", null, 0], ["6:30pm", "Ring Ruth back", null, 0]]}, {"t": "12:10", "m": "pm", "title": "Nothing until the afternoon", "sub": "You are free until 1:25.", "kind": "quiet", "a": null, "b": null, "rows": [["2pm", "Physiotherapy", "Leave by 1:25pm", 0], ["2:50pm", "Pick up the prescription", "Boots on the high street", 0], ["4:30pm", "Collect the dry cleaning", null, 0], ["6:30pm", "Ring Ruth back", null, 0]]}, {"t": "1:25", "m": "pm", "title": "Time to leave for physiotherapy", "sub": "About 25 minutes by car.", "kind": "now", "a": "I am going", "b": "Not today", "rows": [["2:50pm", "Pick up the prescription", "Boots on the high street", 0], ["3:20pm", "Collect the dry cleaning", "Next to the chemist", 0], ["6:30pm", "Ring Ruth back", null, 0]]}, {"t": "3:20", "m": "pm", "title": "Collect the dry cleaning", "sub": "Bring the blue ticket.", "kind": "now", "a": "Mark done", "b": "Not today", "rows": [["9:06am", "Pills with breakfast", "Marked taken at 9:06am", 1], ["2pm", "Physiotherapy", "Marked done at 2:44pm", 1], ["2:50pm", "Pick up the prescription", "Marked done at 2:58pm", 1], ["6:30pm", "Ring Ruth back", null, 0]]}, {"t": "8:00", "m": "pm", "title": "Tell Context about your day", "sub": "It saves your recap.", "kind": "now", "a": "Write it", "b": "Say it", "rows": [["7:40am", "Morning walk", "Marked done", 1], ["9:06am", "Pills with breakfast", "Marked taken", 1], ["2pm", "Physiotherapy", "Marked done", 1], ["3:20pm", "Collect the dry cleaning", "Marked done", 1], ["6:30pm", "Ring Ruth back", "Marked done", 1]]}];

const ICONS = {
  today:'<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  add:'<path d="M12 5v14M5 12h14"/>',
  find:'<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/>',
  help:'<path d="M12 21s7-6.3 7-11.4A7 7 0 0 0 5 9.6C5 14.7 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/>'
};
const ic = k => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;

const esc = s => String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

function render(sc){
  const rows = sc.rows.map(r => `
    <div class="item${r[3]?' done':''}">
      <div class="tm">${esc(r[0])}</div><div class="ln"></div>
      <div><div class="tt">${esc(r[1])}</div>${r[2]?`<div class="mt">${esc(r[2])}</div>`:''}</div>
    </div>`).join('');
  const head = sc.kind === 'now'
    ? `<div class="nowcard">
         <div class="big">${esc(sc.t)}<span>${esc(sc.m)}</span></div>
         <h3>${esc(sc.title)}</h3>${sc.sub?`<p>${esc(sc.sub)}</p>`:''}
         <div class="acts"><div class="act">${esc(sc.a)}</div><div class="act g">${esc(sc.b)}</div></div>
       </div>`
    : `<div class="quiet">
         <div class="big">${esc(sc.t)}<span>${esc(sc.m)}</span></div>
         <h3>${esc(sc.title)}</h3>${sc.sub?`<p>${esc(sc.sub)}</p>`:''}
       </div>`;
  return `<div class="sbar">Tuesday 22 December <b>${esc(sc.t)}${esc(sc.m)}</b></div>
    ${head}<div class="list">${rows}</div>
    <div class="tabs">
      <div class="tab on">${ic('today')}Today</div><div class="tab">${ic('add')}Add</div>
      <div class="tab">${ic('find')}Find</div><div class="tab">${ic('help')}Help</div>
    </div>`;
}

const byId = id => root.querySelector('#' + id);
const s1 = byId('screen');
const s2 = byId('screen2');
s1.innerHTML = render(SCENES[0]);
s2.innerHTML = render(SCENES[0]);

/* The sky is interpolated between the sampled hours, so the light moves continuously
   rather than snapping between six states. */
const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
const mix = (a,b,t) => '#' + hex(a).map((v,i) => Math.round(v + (hex(b)[i]-v)*t)
  .toString(16).padStart(2,'0')).join('');

function sky(p){
  let i = 0;
  while (i < SKY.length-2 && p > SKY[i+1][0]) i++;
  const [p0,,a0,b0,t0] = SKY[i], [p1,,a1,b1,t1] = SKY[i+1];
  const t = Math.min(1, Math.max(0, (p-p0)/(p1-p0)));
  const r = document.documentElement.style;
  r.setProperty('--sky-a', mix(a0,a1,t));
  r.setProperty('--sky-b', mix(b0,b1,t));
  r.setProperty('--tint',  mix(t0,t1,t));
}

/* The sun rides the dotted arc. It is the clock for the whole page. */
const path = byId('arcpath');
const sun = byId('sun'), sun2 = byId('sun2');
function moveSun(p){
  const L = path.getTotalLength();
  if (!L) return;
  const pt = path.getPointAtLength(L * Math.min(1, Math.max(0, p)));
  [sun,sun2].forEach(c => { c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); });
  const fade = Math.max(0, 1 - p / 0.26);          // gone once the hero is behind you
  sun.setAttribute('opacity', (0.10 + 0.14 * Math.sin(Math.PI * p)) * fade);
  sun2.setAttribute('opacity', 0.55 * fade);
  path.setAttribute('stroke', 'rgba(255,255,255,' + (0.14 * fade).toFixed(3) + ')');
}

let cur = -1;
function setScene(i){
  if (i === cur) return;
  cur = i;
  const sc = SCENES[i];
  [s1,s2].forEach(s => {
    if (!s) return;
    s.style.transition = 'opacity .28s ease';
    s.style.opacity = '0';
    after(() => { s.innerHTML = render(sc); s.style.opacity = '1'; fitScreens(); }, 170);
  });
  byId('emline').textContent =
    ['Context keeps it.','Context keeps it.','Context keeps it.','Context keeps it.','Context kept it.'][i];
}
setScene(0);

const beats = [...root.querySelectorAll('.beat')];
beats.forEach(b => {
  const sc = SCENES[parseInt(b.dataset.scene, 10) || 0];
  const wrap = document.createElement('div');
  wrap.className = 'mob';
  wrap.innerHTML = '<div class="hand"><img src="/img/hand.webp" alt="" loading="lazy">' +
                   '<div class="hscreen"><div class="screen">' + render(sc) +
                   '</div></div></div>';
  b.querySelector('.in').appendChild(wrap);
});
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) {
    e.target.classList.add('vis');
    const i = parseInt(e.target.dataset.scene, 10);
    if (!isNaN(i)) setScene(i);
  }
}), {threshold:.55});
beats.forEach(b => io.observe(b));

function fitScreens(){
  root.querySelectorAll('.hscreen').forEach(h => {
    const s = h.querySelector('.screen');
    const k = h.clientWidth / 390;
    if (s) { s.style.transform = 'scale(' + k + ')';
             s.style.height = (h.clientHeight / k) + 'px'; }  // the photo's screen is a touch taller than 390x844
    h.style.borderRadius = (h.clientWidth * 0.0918) + 'px';   // fitted to the cutout's own corner curve
  });
}
fitScreens();
addEventListener('resize', fitScreens);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (root.isConnected) fitScreens(); });

let raf = 0;
function onScroll(){
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const max = document.body.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    sky(p); moveSun(p);
    const ph = root.querySelector('.hero .hand');
    if (ph) ph.style.transform =
      `translateY(${Math.min(54, scrollY*0.045)}px) rotate(${-Math.min(1.6, scrollY*0.0016)}deg)`;
  });
}
const navEl = root.querySelector('nav'), lightEl = root.querySelector('.light');
const invIO = new IntersectionObserver(
  es => es.forEach(e => navEl.classList.toggle('inv', e.isIntersecting)),
  {rootMargin: '-80px 0px -88% 0px'});
invIO.observe(lightEl);

/* Two categories, because somebody with no care partner should never be shown a
   care partner price. Onboarding asks which they are before this ever appears. */
const PLANS = {
  solo: [
    {n:'Free', p:'$0', per:'always', feat:0, cta:'Start free', yr:'',
     l:['Your whole day, with no limit on what goes in it',
        'Reminders on your phone, as many as you need',
        'Medicine times and the evening recap',
        ['2 text messages a day'], ['Speak something in 3 times a day'],
        ['Photograph a note 5 times a month'], ['One calendar, read only']]},
    {n:'Context Plus', p:'$4.99', per:'a month', feat:1, cta:'Try 30 days free',
     yr:'or $44 a year', save:'Save 27%',
     l:['Everything on free',
        'Speak and photograph as much as you like',
        'Five accounts, read and write',
        'Notebooks and reminder apps',
        'Places that open when you arrive',
        'A file you can take to your doctor']}
  ],
  dyad: [
    {n:'Free', p:'$0', per:'always', feat:0, cta:'Start free', yr:'',
     l:['Everything on the free plan for one person',
        'They can see what is on your day',
        ['They can send you 1 reminder a day'],
        ['They cannot add or change anything'],
        ['No private notes for them']]},
    {n:'Context Together', p:'$8.99', per:'a month', feat:1, cta:'Try 30 days free',
     yr:'or $79 a year', save:'Save 27%',
     l:['Everything on Context Plus',
        'They can add and change things, if you let them',
        'They can send 2 reminders a day',
        'They keep private notes you never see',
        'You decide each thing they can do, one at a time',
        'Either of you can pay, and either can stop it']}
  ]
};
function drawPlans(k){
  byId('plans').innerHTML = PLANS[k].map(pl => `
    <div class="plan${pl.feat?' feat':''}">
      ${pl.feat?'<div class="pill">30 days free</div>':''}
      <div class="pname">${pl.n}</div>
      <div class="price">${pl.p}<span>${pl.per}</span></div>
      ${pl.yr?`<div class="yr">${pl.yr}<span class="save">${pl.save}</span></div>`:''}
      <ul>${pl.l.map(x => Array.isArray(x)
        ? `<li class="lim">${x[0]}</li>` : `<li>${x}</li>`).join('')}</ul>
      <a class="cta dark" href="/auth/login" style="width:100%">${pl.cta}</a>
    </div>`).join('');
}
drawPlans('solo');
const events = new AbortController();
root.querySelectorAll('.seg').forEach(b => b.addEventListener('click', () => {
  root.querySelectorAll('.seg').forEach(x => x.classList.toggle('on', x === b));
  drawPlans(b.dataset.k);
}, {signal: events.signal}));

addEventListener('scroll', onScroll, {passive:true});
addEventListener('resize', onScroll);
onScroll();
return () => {
  events.abort();
  for (const property of ['--sky-a', '--sky-b', '--tint']) document.documentElement.style.removeProperty(property);
  io.disconnect();
  invIO.disconnect();
  removeEventListener('resize', fitScreens);
  removeEventListener('scroll', onScroll);
  removeEventListener('resize', onScroll);
  cancelAnimationFrame(raf);
  timers.forEach(timer => clearTimeout(timer));
  root.querySelectorAll('.beat .mob').forEach(mobile => mobile.remove());
};
}
