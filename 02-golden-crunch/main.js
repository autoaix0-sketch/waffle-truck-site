import { gsap, ScrollTrigger, reduced, isPhone, smoothScroll, split, reveals, counters, magnetic, img } from '../shared/motion.js'
import { fillInfo } from '../shared/render.js'
import { info, favoris, surUber } from '../shared/info.js'
import { formulas, bubbleWaffle, boissonsChaudes, boissonsFroides, biere, nouveautesTv } from '../shared/menu.js'

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
// No prices on this site (KOS, 26 Nov 2026): orders go through Uber Eats. Prices stay in shared/menu.js for the TVs.

/* ---------- open / closed (Paris time) ---------- */
function status() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(new Date()).map((x) => [x.type, x.value]))
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)
  const t = +p.hour * 60 + +p.minute
  // hours from shared/info.js (18 Dec 2026: 11h-22h, but 11h-18h30 on Tue/Sat; Sunday 11h-22h since 19 Dec 2026)
  const hm = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`
  const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
  const today = info.schedule[day]
  const open = !!today && t >= today[0] && t < today[1]
  let txt = open ? `Ouvert · jusqu’à ${hm(today[1])}` : ''
  if (!open && today && t < today[0]) txt = `Fermé · ouvre à ${hm(today[0])}`
  else if (!open) {
    let k = 1
    while (!info.schedule[(day + k) % 7]) k++
    txt = `Fermé · ouvre ${k === 1 ? 'demain' : days[(day + k) % 7]} à ${hm(info.schedule[(day + k) % 7][0])}`
  }
  const el = $('[data-status]')
  el.classList.toggle('open', open); el.classList.toggle('closed', !open)
  $('[data-status-txt]').textContent = txt
}
status(); setInterval(status, 60000)

/* ---------- nos bubble cups: swipe coverflow (26 Nov 2026) ----------
   The 6 kraft cups, no prices. Drag / swipe / arrows / dots / keys. The active cup is big and upright,
   the others tilt back. A toppings cloud floats around the active cup. Reduced motion: a plain swipe list. */
const steps = bubbleWaffle.steps
function cups() {
  const stage = $('[data-cups-stage]'), track = $('[data-cups]'), dotsBox = $('[data-cups-dots]'), chipsBox = $('[data-cups-chips]')
  const nameEl = $('[data-cups-name]'), recEl = $('[data-cups-recipe]')
  const list = bubbleWaffle.idees, n = list.length
  const lbl = ['Base', 'Coulis', 'Glace', '', 'Fruits', '']
  // "Base nature", "Coulis chocolat", "Glace vanille", "Oreo", "Banane", "Chantilly" (no price, ever)
  const parts = (d) => d.pick.map((c, i) => (c ? (lbl[i] ? `${lbl[i]} ${c.toLowerCase()}` : c) : null)).filter(Boolean)

  track.innerHTML = list.map((d, i) => `
    <figure class="cup" data-i="${i}">${img(d.img.replace('cut/', 'cut/sticker/'), `Bubble waffle ${d.name}`, 'cup-img', true)}
      <figcaption><b>${d.name}</b><span>${parts(d).join(' · ')}</span></figcaption></figure>`).join('')
  const figs = [...track.children]

  if (reduced) {
    stage.classList.add('list')
    $('.cups-info').hidden = true
    $('.cups-info').nextElementSibling.hidden = true
    return
  }

  dotsBox.innerHTML = list.map((d) => `<button type="button" class="dot-b" aria-label="${d.name}"><i></i></button>`).join('')
  const dots = [...dotsBox.children]
  const mod = (k) => ((k % n) + n) % n
  const S = { pos: 0 }
  let active = -1, sp = 240, touchedByUser = false, moved = false, nudge = null
  // any user action cancels the first-view swipe hint, so it can never fight with the user
  const userTouch = () => { touchedByUser = true; if (nudge) { nudge.kill(); nudge = null } }

  const measure = () => { sp = Math.max(120, Math.min(300, stage.clientWidth * (innerWidth <= 900 ? 0.5 : 0.26))) }
  function render(p = S.pos) {
    figs.forEach((f, i) => {
      let off = i - p
      off = ((off + n / 2) % n + n) % n - n / 2           // shortest way round the loop
      const a = Math.abs(off)
      gsap.set(f, {
        xPercent: -50, yPercent: -50, x: off * sp, z: -a * 150, scale: 1 - Math.min(a, 2.2) * 0.2, rotateY: Math.max(-65, Math.min(65, -off * 38)),
        opacity: Math.max(0, Math.min(1, 1.3 - a * 0.48)), zIndex: Math.round(100 - a * 10), filter: `brightness(${(1 - Math.min(a, 2) * 0.12).toFixed(2)})`,
      })
    })
    const k = mod(Math.round(p))
    if (k !== active) setActive(k)
  }

  function setActive(k) {
    active = k
    const d = list[k]
    figs.forEach((f, i) => { f.setAttribute('aria-hidden', String(i !== k)); f.classList.toggle('on', i === k) })
    dots.forEach((b, i) => b.classList.toggle('on', i === k))
    nameEl.textContent = d.name
    recEl.textContent = parts(d).join(' · ')
    gsap.fromTo([nameEl, recEl], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out', overwrite: true })
    // topping cloud: one bubble per ingredient, popping around the cup
    gsap.killTweensOf(chipsBox.children)
    chipsBox.innerHTML = parts(d).slice(1).map((t) => `<span class="cchip">${t}</span>`).join('')
    const cs = [...chipsBox.children]
    gsap.from(cs, { scale: 0, y: 30, rotate: () => gsap.utils.random(-25, 25), opacity: 0, duration: 0.7, stagger: 0.07, ease: 'back.out(2.2)', delay: 0.1 })
    cs.forEach((c, i) => gsap.to(c, { y: i % 2 ? -8 : 8, duration: 2 + i * 0.3, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 0.9 }))
    gsap.fromTo(figs[k].querySelector('img'), { rotate: -6 }, { rotate: 0, duration: 0.8, ease: 'elastic.out(1,.45)' })
  }

  function snap(target, dur = 0.7) {
    gsap.to(S, { pos: target, duration: dur, ease: 'power3.out', overwrite: true, onUpdate: () => render() })
  }
  // shortest way from the cup in front to cup i
  const toward = (i) => { const k = mod(Math.round(S.pos)); let d = i - k; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return Math.round(S.pos) + d }
  const go = (dir) => { userTouch(); snap(Math.round(S.pos) + dir) }
  $('[data-cups-next]').addEventListener('click', () => go(1))
  $('[data-cups-prev]').addEventListener('click', () => go(-1))
  dots.forEach((b, i) => b.addEventListener('click', () => { userTouch(); snap(toward(i)) }))
  figs.forEach((f, i) => f.addEventListener('click', () => { if (moved) return; userTouch(); snap(toward(i)) }))
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
  })

  // drag: the cups follow the finger, then settle on the nearest one (a flick goes one further)
  let sx = 0, sy = 0, p0 = 0, drag = false, lastX = 0, lastT = 0, vel = 0, axis = ''
  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return
    userTouch(); drag = true; moved = false; axis = ''; sx = lastX = e.clientX; sy = e.clientY; p0 = S.pos; vel = 0; lastT = performance.now()
    gsap.killTweensOf(S)
  })
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return
    const dx = e.clientX - sx, dy = e.clientY - sy
    if (!axis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
    if (axis === 'y') { drag = false; snap(Math.round(S.pos)); return }   // the page scrolls: let go
    if (axis !== 'x') return
    if (!moved) { moved = true; stage.setPointerCapture(e.pointerId) }
    const now = performance.now()
    vel = (e.clientX - lastX) / Math.max(1, now - lastT); lastX = e.clientX; lastT = now
    S.pos = p0 - dx / sp
    render()
  })
  const end = () => {
    if (!drag) return
    drag = false
    if (!moved) return
    const flick = Math.abs(vel) > 0.5 ? -Math.sign(vel) * 0.5 : 0
    snap(Math.round(S.pos + flick))
    setTimeout(() => (moved = false), 50)
  }
  stage.addEventListener('pointerup', end)
  stage.addEventListener('pointercancel', end)

  // a small nudge the first time the cups come into view, so people see they can swipe
  ScrollTrigger.create({ trigger: stage, start: 'top 70%', once: true, onEnter: () => {
    if (touchedByUser) return
    nudge = gsap.timeline({ onComplete: () => (nudge = null) }).to(S, { pos: 0.3, duration: 0.55, ease: 'power2.inOut', onUpdate: () => render() })
      .to(S, { pos: 0, duration: 0.8, ease: 'elastic.out(1,.5)', onUpdate: () => render() })
  } })

  measure(); render(0)
  addEventListener('resize', () => { measure(); render() })
}
cups()

/* ---------- les chouchous : swipe deck ---------- */
function deck() {
  const box = $('[data-deck]'), dots = $('[data-deck-dots]'), n = favoris.length
  box.innerHTML = favoris.map((f, i) => `
    <article class="dcard" data-i="${i}" aria-roledescription="carte" aria-label="${f.rank} : ${f.name}">
      <span class="dc-rank">${f.rank} le plus aimé</span>
      <div class="dc-art photo"><img src="/img/${f.photo}" alt="${f.name}" width="960" height="640" decoding="async"></div>
      <h3 class="dc-name">${f.name}</h3>
      <p class="dc-text">${f.text}</p>
      <div class="dc-foot"><a class="dc-order" href="${info.uberEats}" target="_blank" rel="noopener">Commander</a><a class="dc-link" href="#carte">Voir la carte</a></div>
    </article>`).join('')
  const cards = [...box.children]
  if (reduced) { box.classList.add('list'); return }
  dots.innerHTML = cards.map(() => '<i></i>').join('')
  let cur = 0, busy = false
  const depth = (i) => (i - cur + n) % n
  function layout(anim = true) {
    cards.forEach((c, i) => {
      const d = depth(i)
      c.classList.toggle('top', d === 0)
      c.setAttribute('aria-hidden', String(d !== 0))
      c.querySelectorAll('a').forEach((a) => (a.tabIndex = d === 0 ? 0 : -1))
      gsap.to(c, { x: 0, y: d * 16, scale: 1 - d * 0.06, rotate: d === 0 ? 0 : d % 2 ? 4 : -4, zIndex: n - d, duration: anim ? 0.5 : 0, ease: 'back.out(1.4)' })
    })
    ;[...dots.children].forEach((dot, i) => dot.classList.toggle('on', i === cur))
  }
  // the top card flies out left or right (dir = -1 / 1), then goes to the back: always the next item
  function go(dir) {
    if (busy) return
    busy = true
    const top = cards[cur]
    gsap.to(top, { x: dir * innerWidth * 0.9, rotate: dir * 18, duration: 0.35, ease: 'power2.in', onComplete: () => {
      cur = (cur + 1) % n
      gsap.set(top, { x: 0, rotate: 0 })
      layout(); busy = false
    } })
  }
  const next = () => go(1), prev = () => { if (busy) return; cur = (cur - 1 + n) % n; layout() }
  $('[data-deck-next]').addEventListener('click', next)
  $('[data-deck-prev]').addEventListener('click', prev)
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev() })

  // drag the top card with the finger (vertical scroll still works: touch-action pan-y)
  let sx = 0, sy = 0, dx = 0, drag = false, card = null
  box.addEventListener('pointerdown', (e) => {
    card = e.target.closest('.dcard.top')
    if (!card || busy || e.target.closest('a')) return
    sx = e.clientX; sy = e.clientY; dx = 0; drag = true
    card.setPointerCapture(e.pointerId)
  })
  box.addEventListener('pointermove', (e) => {
    if (!drag) return
    dx = e.clientX - sx
    if (Math.abs(e.clientY - sy) > Math.abs(dx) && Math.abs(dx) < 10) return
    gsap.set(card, { x: dx, rotate: dx / 18 })
  })
  const end = () => {
    if (!drag) return
    drag = false
    if (Math.abs(dx) > 80) go(Math.sign(dx))
    else gsap.to(card, { x: 0, rotate: 0, duration: 0.45, ease: 'back.out(2)' })
  }
  box.addEventListener('pointerup', end)
  box.addEventListener('pointercancel', end)
  layout(false)
}
deck()

fillInfo()
$('[data-ue]').innerHTML = surUber.map(([n, src]) => `<figure>${img(src, n)}<figcaption>${n}</figcaption></figure>`).join('')
// reviews twice for a seamless loop
$('[data-reviews]').innerHTML += $('[data-reviews]').innerHTML
$('[data-reviews]').querySelectorAll('.quote').forEach((q, i) => i >= 4 && q.setAttribute('aria-hidden', 'true'))

/* ---------- motion ---------- */
const lenis = smoothScroll()

/* ---------- la carte: the 4 printed flyers + a lightbox (17 Dec 2026; in place of the menu cards since 18 Dec 2026) ---------- */
const flyerPages = [
  { tab: 'La carte', t: 'La carte', alt: 'Couverture de la carte Waffle Truck : burgers pressés et crousty, au Grand Mail de Saint-Paul-lès-Dax' },
  { tab: 'Salé', t: 'Le coin du salé', alt: 'Le coin du salé, avec les prix du kiosque : burgers pressés (Area, Kebab, BBQ), kebab, crousty riz (Original, Mexicain, Curry, Mayo sriracha), crousty frites, menu enfant et salade César' },
  { tab: 'Sucré', t: 'Le coin du sucré', alt: 'Le coin du sucré, avec les prix du kiosque : bubble waffle à composer, milkshakes Bueno, Nutella vanille et Oreo, glaces, coupes glacées, churros, crêpes et beignet' },
  { tab: 'Boissons', t: 'Le coin des boissons', alt: 'Le coin des boissons, avec les prix du kiosque : bubble tea, frappés, citronnades, thés glacés, cafés et chocolats chauds' },
]
// what the kiosk sells but the flyers do not show (names from shared/menu.js, no prices)
function cartePlus() {
  const onFlyer = ['Expresso', 'Cappuccino', 'Café latte', 'Macchiato Caramel', 'Chocolat chaud', 'Nutella', 'Bueno']
  const low = (t) => t[0].toLowerCase() + t.slice(1)
  const rest = (list) => list.map(([n]) => n).filter((n) => !onFlyer.includes(n)).map((n) => low(n).replace('café ', '')).join(', ')
  const gourmand = formulas.sandwich.find((f) => f.star)
  const list = [nouveautesTv.areaExpress.name, `${gourmand.name} (${low(gourmand.detail)})`,
    low(boissonsFroides.find((d) => d.name.includes('classiques')).name), 'La Pause Café',
    `cafés (${rest(boissonsChaudes.cafes)})`, `chocolats chauds (${rest(boissonsChaudes.chocolats)})`, low(biere.name)]
  $('[data-carte-plus]').innerHTML = `<b>Aussi au kiosque :</b> ${list.join(' · ')}. <em>${biere.mention}</em>`
}
cartePlus()

function flyer() {
  const fan = $('[data-flyer]'), box = $('[data-flyer-box]')
  fan.innerHTML = flyerPages.map((p, i) => `<button type="button" class="fcard" data-i="${i}" title="Agrandir : ${p.t}">
    <img src="/img/flyer/page-${i + 1}.webp" srcset="/img/flyer/page-${i + 1}.webp 720w, /img/flyer/page-${i + 1}-xl.webp 1500w" sizes="(max-width: 900px) 84vw, (max-width: 1100px) 42vw, 22vw" alt="${p.alt}" width="720" height="1018" loading="lazy" decoding="async"></button>`).join('')
  const pic = $('[data-fb-img]', box), cap = $('[data-fb-cap]', box), fig = pic.parentElement
  let cur = 0
  const set = (i) => {
    box.classList.remove('zoom')
    cur = (i + flyerPages.length) % flyerPages.length
    pic.src = `/img/flyer/page-${cur + 1}-xl.webp`
    pic.alt = flyerPages[cur].alt
    cap.innerHTML = `${flyerPages[cur].t} · ${cur + 1} / ${flyerPages.length}<span aria-hidden="true"> · touche pour zoomer</span>`
  }
  const open = (i) => {
    set(i)
    box.showModal()
    lenis?.stop()
    if (!reduced) gsap.fromTo(pic, { scale: 0.86, autoAlpha: 0, rotate: -3 }, { scale: 1, autoAlpha: 1, rotate: 0, duration: 0.45, ease: 'back.out(1.6)' })
  }
  const step = (d) => {
    if (reduced) return set(cur + d)
    gsap.to(pic, { x: -d * 60, autoAlpha: 0, duration: 0.16, ease: 'power2.in', onComplete: () => {
      set(cur + d)
      gsap.fromTo(pic, { x: d * 60 }, { x: 0, autoAlpha: 1, duration: 0.3, ease: 'power3.out' })
    } })
  }
  fan.addEventListener('click', (e) => { const c = e.target.closest('.fcard'); if (c) open(+c.dataset.i) })
  $('[data-fb-close]', box).addEventListener('click', () => box.close())
  $('[data-fb-prev]', box).addEventListener('click', () => step(-1))
  $('[data-fb-next]', box).addEventListener('click', () => step(1))
  box.addEventListener('close', () => lenis?.start())
  box.addEventListener('click', (e) => { if (e.target === box) box.close() }) // click outside the page
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) })
  let sx = null, moved = false
  const zoomed = () => box.classList.contains('zoom')
  pic.addEventListener('pointerdown', (e) => { sx = e.clientX; moved = false })
  pic.addEventListener('pointercancel', () => { sx = null })
  pic.addEventListener('pointerup', (e) => {
    const dx = sx === null ? 0 : e.clientX - sx
    sx = null
    moved = Math.abs(dx) > 10
    if (!zoomed() && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1)
  })
  // a tap zooms on the tapped dish; a second tap goes back (18 Dec 2026)
  pic.addEventListener('click', (e) => {
    if (moved) { moved = false; return }
    const r = pic.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height
    if (!box.classList.toggle('zoom')) return
    fig.scrollTo(pic.offsetWidth * fx - fig.clientWidth / 2, pic.offsetHeight * fy - fig.clientHeight / 2)
  })
  pic.addEventListener('dragstart', (e) => e.preventDefault())

  if (reduced) return
  // the flyers rise one after the other
  // (clearProps at the end: the CSS hover takes over again)
  gsap.from($$('.fcard', fan), { y: 70, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', clearProps: 'transform,opacity,visibility',
    scrollTrigger: { trigger: fan, start: 'top 82%', once: true } })
}
flyer()

// phone: one flyer at a time, the buttons above follow the swipe
function flyerTabs() {
  const track = $('[data-flyer]'), tabs = $('[data-tabs]'), cards = $$('.fcard', track)
  tabs.innerHTML = flyerPages.map((p) => `<button type="button">${p.tab}</button>`).join('')
  const btns = [...tabs.children]
  // moves only the button row. Never scrollIntoView() here: it cancels the smooth slide of the flyers.
  const mark = (k) => {
    btns.forEach((b, i) => b.setAttribute('aria-current', String(i === k)))
    tabs.scrollLeft = btns[k].offsetLeft - tabs.offsetLeft - (tabs.clientWidth - btns[k].offsetWidth) / 2
  }
  const centre = (c) => c.offsetLeft - track.offsetLeft + c.offsetWidth / 2
  let goal = -1, goalT = 0, raf = 0
  btns.forEach((b, i) => b.addEventListener('click', () => {
    goal = i // keep this button lit while the flyers slide past the others
    clearTimeout(goalT)
    goalT = setTimeout(() => { goal = -1 }, 1200)
    mark(i)
    track.scrollTo({ left: centre(cards[i]) - track.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' })
  }))
  track.addEventListener('pointerdown', () => { goal = -1 }) // a swipe takes over
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      const mid = track.scrollLeft + track.clientWidth / 2
      const k = cards.reduce((best, c, i) => (Math.abs(centre(c) - mid) < Math.abs(centre(cards[best]) - mid) ? i : best), 0)
      if (goal >= 0) { if (k === goal) goal = -1; return }
      mark(k)
    })
  }, { passive: true })
  mark(0)
}
flyerTabs()

document.querySelectorAll('[data-words]').forEach((el) => {
  const html = el.innerHTML
  split(el)
  // keep the <em> styling on "croustille"
  if (html.includes('<em>')) el.querySelectorAll('.wi').forEach((w) => { if (/croustille/.test(w.textContent)) w.innerHTML = `<em>${w.textContent}</em>` })
})
reveals(); counters(); magnetic()

const nav = $('.nav')
ScrollTrigger.create({ start: 40, onToggle: (st) => nav.classList.toggle('solid', st.isActive) })

// phone order bar: slides up once the hero (and its scroll camera) is behind us
const bar = $('.order-bar')
ScrollTrigger.create({ trigger: '#compose', start: 'top 85%', onToggle: (st) => bar.classList.toggle('show', st.isActive || st.progress > 0), end: 'max' })

if (!reduced) {
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('.hero-txt > :not(h1)', { y: 24, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.15)
  heroCamera(heroTitle())

  gsap.utils.toArray('.reveal-img').forEach((f) => {
    gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 90%', end: 'top 30%', scrub: 0.6 } })
      .fromTo(f, { clipPath: 'inset(18% 22% 18% 22% round 26px)' }, { clipPath: 'inset(0% 0% 0% 0% round 26px)', ease: 'none' }, 0)
      .fromTo(f.querySelector('img'), { scale: 1.35 }, { scale: 1, ease: 'none' }, 0)
  })
  gsap.utils.toArray('.lieu [data-words] .wi').length && gsap.from('.lieu [data-words] .wi', {
    yPercent: 110, stagger: 0.04, duration: 0.9, ease: 'power4.out', scrollTrigger: { trigger: '.lieu', start: 'top 75%', once: true },
  })

  gsap.to('.avis-track', { xPercent: -50, duration: 40, ease: 'none', repeat: -1 })

  // round sign badge next to "Le kiosque": rolls in and turns a little with the scroll
  gsap.fromTo('.badge-lieu', { rotate: -60, scale: 0.6, x: 60 }, { rotate: 6, scale: 1, x: 0, ease: 'none',
    scrollTrigger: { trigger: '.lieu', start: 'top 90%', end: 'top 35%', scrub: 0.6 } })

  // new photo sections: soft fade-up
  gsap.utils.toArray('.tcard').forEach((el) => gsap.from(el, {
    y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true },
  }))
}

if (reduced) document.documentElement.classList.add('no-camera')

/* ---------- hero scroll camera ----------
   The real photo zooms into the round Waffle Truck sign, then the sign "opens" on the bubble waffle scene.
   Sign position measured in each photo (natural pixels): x, y, radius. */
/* ---------- hero title "WAFFLE TRUCK" (KOS chose "Aspiré", 23 Nov 2026) ----------
   On load the letters bounce in. With the scroll camera, they spin and get pulled one by one
   into the round sign (cx, cy = where the sign is on screen at that moment). */
function heroTitle() {
  const h1 = $('#h1'), text = h1.textContent.trim()
  h1.setAttribute('aria-label', text)
  h1.innerHTML = text.split(' ').map((w) => `<span class="tw" aria-hidden="true">${[...w].map((c) => `<span class="tl">${c}</span>`).join('')}</span>`).join(' ')
  const L = [...h1.querySelectorAll('.tl')]
  const clamp = gsap.utils.clamp(0, 1), inE = gsap.parseEase('power2.in')
  const BASE = { x: 0, y: 0, yPercent: 0, scale: 1, scaleY: 1, rotate: 0, opacity: 1 }

  const intro = gsap.from(L, { yPercent: 120, scaleY: 1.7, rotate: (i) => (i % 2 ? 14 : -14), opacity: 0, transformOrigin: '50% 100%',
    duration: 1.2, ease: 'elastic.out(1, .5)', stagger: 0.05, delay: 0.25 })

  let live = false, pos = null
  const where = () => { // letter centres on screen with no transform (offsets ignore transforms)
    const box = $('.hero-txt').getBoundingClientRect()
    pos = L.map((el) => [box.left + el.offsetLeft + el.offsetWidth / 2, box.top + el.offsetTop + el.offsetHeight / 2])
  }
  addEventListener('resize', () => (pos = null))
  return function titleFrame(p, cx, cy) {
    if (p <= 0.002) { if (live) { gsap.set(L, BASE); live = false } return }
    if (!live) { intro.progress(1).kill(); gsap.set(L, BASE); live = true }
    if (!pos) where() // also after a resize mid-scroll (phone address bar, rotation)
    L.forEach((el, i) => {
      const k = clamp((p - i * 0.012) / 0.2), e = inE(k)
      gsap.set(el, { x: (cx - pos[i][0]) * e, y: (cy - pos[i][1]) * e, scale: 1 - 0.92 * e, rotate: (i % 2 ? 1 : -1) * 240 * e, opacity: 1 - clamp((k - 0.75) / 0.25) })
    })
  }
}

function heroCamera(titleFrame) {
  const SIGNS = { terrasse: [655, 276, 53], 'kiosque-grand-mail': [455.5, 359.5, 60] }
  const hero = $('.hero'), photo = $('.hero-photo img'), portal = $('.portal'), hint = $('.scroll-hint')
  const txt = $$('.hero-txt > :not(h1)'), waffle = $('.portal-waffle'), line = $('.portal-line'), tagsBox = $('.portal-tags')
  tagsBox.innerHTML = steps.map((st, i) => `<span class="ptag">${['Base', 'Coulis', 'Glace', 'Topping', 'Fruits frais', 'La touche'][i]} <b>${st.choices.slice(0, 2).join(' · ')}</b></span>`).join('')
  const tags = [...tagsBox.children]
  const clamp = gsap.utils.clamp(0, 1), inE = gsap.parseEase('power2.in'), ioE = gsap.parseEase('power2.inOut'), outE = gsap.parseEase('power3.out')
  const seg = (p, a, b) => clamp((p - a) / (b - a))
  let geo = null, last = 0

  function measure() {
    const key = Object.keys(SIGNS).find((k) => (photo.currentSrc || photo.src).includes(k))
    if (!key || !photo.naturalWidth) return (geo = null)
    const [X, Y, R] = SIGNS[key]
    const W = hero.clientWidth, H = hero.clientHeight, nw = photo.naturalWidth, nh = photo.naturalHeight
    const cs = Math.max(W / nw, H / nh)                     // object-fit: cover
    const ox = (W - nw * cs) * 0.5, oy = (H - nh * cs) * 0.45 // object-position: 50% 45%
    const sx = ox + X * cs, sy = oy + Y * cs, sr = R * cs
    const rOpen = 0.3 * Math.min(W, H)                      // sign radius on screen when the zoom ends
    geo = { W, H, sx, sy, sr, sMax: rOpen / sr, rCover: Math.hypot(W, H) / 2 + 10 }
  }

  function frame(p) {
    last = p
    if (!geo) return
    const { W, H, sx, sy, sr, sMax, rCover } = geo
    const z = inE(seg(p, 0, 0.55))              // fly to the sign
    const o = ioE(seg(p, 0.5, 0.78))            // the sign opens
    const S = (1 + (sMax - 1) * z) * (1 + 1.6 * o)
    const tx = (W / 2 - sx) * z, ty = (H / 2 - sy) * z
    gsap.set(photo, { transformOrigin: `${sx}px ${sy}px`, x: tx, y: ty, scale: S, filter: !isPhone() && S > 2.5 ? `blur(${Math.min(6, (S - 2.5) * 0.5).toFixed(1)}px)` : 'none' })
    const t = seg(p, 0, 0.14)
    gsap.set(txt, { opacity: 1 - t, y: -50 * t })
    hero.style.setProperty('--shade', String(1 - seg(p, 0, 0.3)))
    gsap.set(hint, { opacity: 1 - seg(p, 0, 0.06) })
    // portal = the white face of the sign, inside its rim
    const cx = sx + tx, cy = sy + ty, rFace = sr * S * 0.84
    titleFrame(p, cx, cy)
    const r = rFace + (rCover - rFace) * o
    const fade = seg(p, 0.32, 0.5)
    portal.style.visibility = fade > 0 ? 'visible' : 'hidden'
    portal.style.opacity = String(fade)
    portal.style.clipPath = `circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`
    const w = outE(seg(p, 0.58, 0.82))
    gsap.set(waffle, { scale: 0.55 + 0.45 * w, rotate: -14 * (1 - w), y: 60 * (1 - w) })
    tags.forEach((el, i) => { const k = outE(seg(p, 0.7 + i * 0.045, 0.78 + i * 0.045)); gsap.set(el, { opacity: k, y: 18 * (1 - k), scale: 0.9 + 0.1 * k }) })
    const l = outE(seg(p, 0.9, 1))
    gsap.set(line, { opacity: l, y: 20 * (1 - l) })
  }

  const st = ScrollTrigger.create({
    trigger: hero, start: 'top top', end: () => '+=' + Math.round(innerHeight * 2.2), pin: true, anticipatePin: 1, refreshPriority: 10,
    onUpdate: (self) => frame(self.progress),
    onRefresh: (self) => { measure(); frame(self.progress) },
  })
  const ready = () => { measure(); frame(st.progress) }
  photo.complete ? ready() : photo.addEventListener('load', ready, { once: true })
  addEventListener('resize', () => { measure(); frame(last) })
}

addEventListener('load', () => ScrollTrigger.refresh())
