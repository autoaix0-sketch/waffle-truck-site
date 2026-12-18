import { gsap, ScrollTrigger, reduced, isPhone, smoothScroll, split, reveals, counters, magnetic, img } from '../shared/motion.js'
import { fillInfo } from '../shared/render.js'
import { info, favoris, surUber } from '../shared/info.js'
import { formulas, sandwiches, ovnis, bubbleWaffle, desserts, glaces, boissonsChaudes, bubbleTea, boissonsFroides, biere, nouveautesTv } from '../shared/menu.js'

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
// No prices on this site (KOS, 26 Nov 2026): orders go through Uber Eats. Prices stay in shared/menu.js for the TVs.
// thumb (optional): a small photo at the end of the row (9 Dec 2026: beignets, menu enfant)
const row = (name, sub = '', best = '', thumb = '') =>
  `<li${thumb ? ' class="has-thumb"' : ''}><span>${name}${best ? `<span class="best">${best}</span>` : ''}${sub ? `<small>${sub}</small>` : ''}</span>${thumb}</li>`
const fbox = (list) => `<div class="fbox">${list.map((f) => `<div class="${f.star ? 'star' : ''}"><b>${f.name}</b>${f.detail}</div>`).join('')}</div>`
// 2 ways to order (17 Dec 2026): Uber Eats delivery + Heustach click & collect, named "à emporter" on the site
// (KOS wanted French words). The burgers have their own Ovni Food page.
// .lg = desktop label, .sm = short phone label (18 Dec 2026: 2 buttons side by side on phone)
const order = (ovni = false) => `<div class="panel-order"><a class="btn btn-uber btn-sm" data-uber target="_blank" rel="noopener"><span class="lg">Commander sur Uber Eats</span><span class="sm">Uber Eats</span></a><a class="btn btn-cc btn-sm" ${ovni ? 'data-cc-ovni' : 'data-cc'} target="_blank" rel="noopener">${ovni ? 'À emporter · Ovni Food' : '<span class="lg">Commander à emporter</span><span class="sm">À emporter</span>'}</a></div>`

/* ---------- open / closed (Paris time) ---------- */
function status() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(new Date()).map((x) => [x.type, x.value]))
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)
  const t = +p.hour * 60 + +p.minute
  // hours from shared/info.js (18 Dec 2026: 11h-22h Mon/Wed/Thu/Fri, 11h-18h30 Tue/Sat, closed Sunday)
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

/* ---------- carte panels ---------- */
const P = []
// PC cards (18 Dec 2026): every dish has its small photo. Hidden on phone, where the cards stay short.
const pcThumb = (src, alt, cls = '') => img(src, alt, `thumb pc-only ${cls}`)
const bowlPics = { 'Crousty Riz': 'photo/ue-crousty-riz.webp', 'Crousty Frites': 'photo/ue-crousty-frites.webp' }
const burgerPics = { 'Galaxie Kebab': 'cut/galaxie-kebab-hd.webp', 'Area 51': 'cut/area-51-hd.webp', 'Comète': 'cut/comete-hd.webp' }
P.push(`<article class="panel" data-p="sale"><div class="art">${img('photo/ue-crousty-frites.webp', 'Crousty frites : frites maison, poulet crousty, sauce cheddar et sauce blanche', 'art-photo')}</div><div>
  <h3>La pause qui croustille</h3><p class="sub">Bowls &amp; sandwichs</p>
  <ul class="mlist">${sandwiches.bowls.map((b) => row(b.name, b.note, '', bowlPics[b.name] ? pcThumb(bowlPics[b.name], '', 'thumb-photo') : '')).join('')}${row(nouveautesTv.saladeCaesar.name, nouveautesTv.saladeCaesar.desc, '', img(nouveautesTv.saladeCaesar.img, 'Salade Caesar : poulet croustillant, œuf, parmesan et croûtons', 'thumb'))}${sandwiches.items.filter((s) => s.name === 'Kebab').map((s) => row(s.name, s.desc, '', pcThumb('photo/ue-kebab.webp', '', 'thumb-photo'))).join('')}${row(nouveautesTv.areaExpress.name, nouveautesTv.areaExpress.desc, '', img(nouveautesTv.areaExpress.img, 'Area Express : un sandwich pressé au fromage et ses frites', 'thumb'))}${row(sandwiches.kids.name, `${sandwiches.kids.desc} · ${nouveautesTv.moinsDe10ans}`, '', img('cut/menu-enfant.webp', 'Menu enfant : nuggets, frites, ketchup et boisson', 'thumb'))}</ul>
  <h4>Kebab en formule</h4>${fbox(formulas.sandwich)}<p class="note">${formulas.dessertChoice}</p>${order()}</div></article>`)
// 17 Dec 2026 (KOS: "animate those elements"): burgers slide in, get "pressed", then steam; desserts on a floating stage;
// drinks as a deck of photo cards that turns by itself (see panelAnims() and drinkDeck() below)
const burger = (src, alt) => `<div class="burger">${img(src, alt)}<i class="steam" aria-hidden="true"></i></div>`
P.push(`<article class="panel" data-p="burgers"><div class="art"><div class="trio">${burger('cut/galaxie-kebab-hd.webp', 'Burger pressé Galaxie Kebab')}${burger('cut/area-51-hd.webp', 'Burger pressé Area 51, au fromage fondu')}${burger('cut/comete-hd.webp', 'Burger pressé Comète, au poulet croustillant')}</div></div><div>
  <h3>Burgers pressés</h3><p class="sub">Les burgers venus d'ailleurs · pain pressé</p>
  <ul class="mlist">${ovnis.map((o) => row(o.name, o.desc, '', burgerPics[o.name] ? pcThumb(burgerPics[o.name], '') : '')).join('')}</ul>${fbox(formulas.ovni)}${order(true)}</div></article>`)
P.push(`<article class="panel" data-p="desserts"><div class="art"><div class="stage">${img('cut/bw-nutella-bueno.webp', 'Bubble waffle Nutella Bueno Chantilly', 'st st-w1')}${img('cut/bw-nutella-banane.webp', 'Bubble waffle Nutella Banane', 'st st-w2')}${img('cut/churros-gobelet.webp', 'Churros au sucre dans un gobelet Waffle Truck, avec une sauce chocolat', 'st st-churros')}${img('cut/sticker/crepe-nutella.webp', 'Crêpe Nutella', 'st st-crepe')}</div></div><div>
  <h3>La pause ultra gourmande</h3><p class="sub">Waffles, churros, crêpes et beignets</p>
  <ul class="mlist">${row('Bubble Waffle', 'Base nature, chocolat ou matcha, à composer')}${nouveautesTv.waffles.map((w) => row(w.name)).join('')}${desserts.churros.map((c) => row(c.name)).join('')}${desserts.crepes.map((c) => row(c.name)).join('')}${row('Beignet', desserts.beignets.flavours.join(' · '), '', img('cut/beignets-v10.webp', 'Deux beignets, au Nutella et à l’abricot', 'thumb thumb-wide'))}${row('La Pause Café', desserts.pauseCafe.detail)}</ul>
  <p class="note">Suppléments au choix : Chantilly, Bueno, Banane</p>${order()}</div></article>`)
P.push(`<article class="panel" data-c="glaces"><div class="art">${img('cut/glaces-coupes.webp', 'Coupes glacées Dame Blanche, sauce chocolat, et Fraise Melba, coulis de fraise, avec chantilly et biscuit', 'glaces-art')}</div><div>
  <h3>Glaces</h3><p class="sub">${glaces.parfums.join(' · ')}</p>
  <ul class="mlist">${row('Boules de glace', '1, 2 ou 3 boules, les parfums de ton choix')}</ul>
  <h4>Coupes les plus vendues</h4><ul class="mlist cols">${glaces.coupes.map((c) => row(c.name, c.desc)).join('')}</ul><p class="note">${glaces.note}</p>${order()}</div></article>`)
P.push(`<article class="panel" data-c="cafes"><div class="art">${img('cut/cafes-frappe-chocolat.webp', 'Frappé Waffle Truck et chocolat chaud Nutella, avec chantilly et filet de chocolat', 'cafes-art')}</div><div>
  <h3>Cafés &amp; chocolats</h3><p class="sub">Pour la pause café, sur place ou à emporter</p>
  <ul class="mlist cols">${boissonsChaudes.cafes.map(([a, , t]) => row(a, '', t)).join('')}</ul>
  <h4>Chocolats chauds</h4><ul class="mlist">${boissonsChaudes.chocolats.map(([a, , t]) => row(a, '', t)).join('')}</ul>${order()}</div></article>`)
// drinks deck: one photo card per drink line (same order as the list), bubble tea first, the beer last
// (Leffe photo from KOS, 17 Dec 2026: shown whole on the card, the alcohol warning stays under the list)
const drinkCards = [{ name: 'Bubble tea', items: 'Fruitée ou lactée · perles au choix', img: 'cut/drink-bubble-tea.webp' },
  ...boissonsFroides.map((d) => ({ name: d.name, items: d.items, img: nouveautesTv.boissonsImg[d.name] })),
  { name: biere.name, items: `${biere.desc[0].toUpperCase()}${biere.desc.slice(1)} · ${biere.formats.map((f) => f.size).join(' / ')}`, img: 'cut/drink-biere-leffe.webp', fit: 'contain' }]
P.push(`<article class="panel" data-p="drinks"><div class="art"><div class="sdeck" data-sdeck>${drinkCards.map((c, i) => `
    <figure class="scard" data-i="${i}">${img(c.img, c.fit ? `Verre de ${c.name}` : `${c.name} Waffle Truck : ${c.items.replaceAll(' · ', ', ')}`, c.fit ? 'fit-contain' : '')}<figcaption><b>${c.name}</b><span>${c.items}</span></figcaption></figure>`).join('')}
  </div><div class="sdots" data-sdots>${drinkCards.map((c) => `<button type="button" aria-label="Voir la photo : ${c.name}"></button>`).join('')}</div></div><div>
  <h3>Bubble tea &amp; boissons fraîches</h3><p class="sub">Base fruitée ou lactée · ${bubbleTea.sirops.length} sirops · perles fruitées ou tapioca</p>
  <ul class="mlist mlist-drinks">${row('Bubble tea', bubbleTea.formats.map((f) => `${f.name} ${f.size}`).join(' · '))}
  ${boissonsFroides.map((d) => row(d.name, `${d.items}${d.prices.length > 1 ? ' · <span class="nw">35 cl / 75 cl</span>' : ''}`)).join('')}
  ${row(biere.name, `${biere.desc} · ${biere.formats.map((f) => f.size).join(' / ')}`)}</ul><p class="note note-alcool">${biere.mention}</p>${order()}</div></article>`)
$('[data-panels]').innerHTML = P.join('')

/* ---------- phone: short menu cards (18 Dec 2026, KOS: "the box is so long") ----------
   Each panel shows the start of its list; "Voir toute la catégorie" opens the rest. The order buttons stay visible.
   Category buttons above the swipe row jump to a panel and follow the swipe. Desktop is not changed (CSS hides both). */
let carteST = null            // the pinned sideways scroll on PC (set further down)
let carteFollow = () => {}   // lights the category button of the card in the middle
function phoneCarte() {
  const panels = $$('.panel'), track = $('.panels')
  const phone = matchMedia('(max-width: 900px)')
  panels.forEach((p, i) => {
    const txt = p.children[1], ord = $('.panel-order', txt)
    const body = document.createElement('div')
    body.className = 'pbody'
    body.id = `pbody-${i}`
    ;[...txt.children].filter((c) => c !== ord).forEach((c) => body.append(c))
    txt.prepend(body)
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'pmore'
    btn.setAttribute('aria-expanded', 'false')
    btn.setAttribute('aria-controls', body.id)
    btn.innerHTML = '<span>Voir toute la catégorie</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
    txt.insertBefore(btn, ord)
    btn.addEventListener('click', () => {
      const open = p.classList.toggle('open')
      btn.setAttribute('aria-expanded', String(open))
      btn.firstChild.textContent = open ? 'Réduire' : 'Voir toute la catégorie'
      if (!open && p.getBoundingClientRect().top < 0) window.scrollTo({ top: scrollY + p.getBoundingClientRect().top - 90 })
      ScrollTrigger.refresh()
    })
  })
  // no button when the whole list already fits
  const fit = () => panels.forEach((p) => {
    if (p.classList.contains('open')) return
    const b = $('.pbody', p)
    p.classList.toggle('short', phone.matches && b.scrollHeight <= b.clientHeight + 4)
  })
  fit()
  addEventListener('load', fit)
  phone.addEventListener('change', fit)

  // category buttons
  const tabs = $('[data-tabs]')
  const names = ['Salé', 'Burgers', 'Gourmand', 'Glaces', 'Cafés', 'Boissons']
  tabs.innerHTML = panels.map((p, i) => `<button type="button" aria-controls="${p.id = `panel-${i}`}">${names[i] || p.querySelector('h3').textContent}</button>`).join('')
  const btns = [...tabs.children]
  const mark = (k) => btns.forEach((b, i) => b.setAttribute('aria-current', String(i === k)))
  // moves only the button row. Never scrollIntoView() here: it cancels the smooth slide of the cards.
  const showTab = (k) => {
    const b = btns[k]
    tabs.scrollLeft = b.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2
  }
  let goal = -1, goalT = 0
  // PC: the cards move with the page scroll, so a button scrolls the page to the right place
  const stepX = (i) => panels[i].offsetLeft - panels[0].offsetLeft
  carteFollow = (x) => {
    let k = 0
    panels.forEach((_, i) => { if (Math.abs(stepX(i) - x) < Math.abs(stepX(k) - x)) k = i })
    if (goal >= 0) { if (k === goal) goal = -1; return }
    mark(k)
  }
  btns.forEach((b, i) => b.addEventListener('click', () => {
    const p = panels[i]
    goal = i // keep this button lit while the cards slide past the others
    clearTimeout(goalT)
    goalT = setTimeout(() => { goal = -1 }, 1200)
    mark(i)
    if (carteST) {
      const y = Math.min(carteST.end, carteST.start + stepX(i))
      if (lenis) lenis.scrollTo(y, { duration: 1 }); else window.scrollTo({ top: y })
      return
    }
    showTab(i)
    track.scrollTo({ left: p.offsetLeft - (track.clientWidth - p.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' })
  }))
  track.addEventListener('pointerdown', () => { goal = -1 }) // a swipe takes over
  let raf = 0
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      const mid = track.scrollLeft + track.clientWidth / 2
      let k = 0, best = Infinity
      panels.forEach((p, i) => { const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - mid); if (d < best) { best = d; k = i } })
      if (goal >= 0) { if (k === goal) goal = -1; return }
      mark(k)
      showTab(k)
    })
  }, { passive: true })
  mark(0)
}
phoneCarte()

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

/* ---------- drinks panel: a deck of photo cards (17 Dec 2026) ----------
   The top card flies to the back every 3.5 s while the deck is on screen; the matching list line lights up.
   Tap a line, a dot or the card to choose. Reduced motion: no auto-play, no fly-out. */
function drinkDeck() {
  const box = $('[data-sdeck]')
  if (!box) return
  const cards = $$('.scard', box), n = cards.length
  const dots = $$('[data-sdots] button'), lines = $$('.mlist-drinks li').slice(0, n)
  const tilt = [-3, 5, -6, 8, -9, 4, -5]
  let cur = 0, timer = 0, seen = false, hover = false
  function layout(anim = true) {
    cards.forEach((c, i) => {
      const d = (i - cur + n) % n
      c.classList.toggle('top', d === 0)
      c.setAttribute('aria-hidden', String(d !== 0))
      gsap.to(c, { x: d * 16, y: d * -12, rotate: tilt[d], scale: 1 - Math.min(d, 3) * 0.06, autoAlpha: d > 3 ? 0 : 1, zIndex: n - d,
        duration: anim && !reduced ? 0.6 : 0, ease: 'back.out(1.5)', overwrite: 'auto' })
    })
    mark(cur)
  }
  const mark = (k) => {
    dots.forEach((b, i) => b.setAttribute('aria-current', String(i === k)))
    lines.forEach((li, i) => li.classList.toggle('on', i === k))
  }
  function show(i) {
    if (i === cur) return
    mark(i) // the list line and the dot follow at once, the card follows after its fly-out
    const top = cards[cur]
    if (reduced) { cur = i; layout(false); return }
    gsap.to(top, { x: -150, y: 40, rotate: -18, duration: 0.3, ease: 'power2.in', overwrite: 'auto', onComplete: () => { cur = i; layout() } })
  }
  const run = () => {
    clearInterval(timer)
    if (!reduced && seen && !hover && !document.hidden) timer = setInterval(() => show((cur + 1) % n), 3500)
  }
  // a chosen drink stays a little longer before the deck turns again
  const pick = (i) => { show(i); clearInterval(timer); timer = setTimeout(run, 4000) }
  lines.forEach((li, i) => li.addEventListener('click', () => pick(i)))
  dots.forEach((b, i) => b.addEventListener('click', () => pick(i)))
  box.addEventListener('click', () => pick((cur + 1) % n))
  const art = box.parentElement
  art.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; run() } })
  art.addEventListener('pointerleave', () => { hover = false; run() })
  document.addEventListener('visibilitychange', run)
  new IntersectionObserver(([e]) => { seen = e.intersectionRatio >= 0.5; run() }, { threshold: [0, 0.5, 1] }).observe(box)
  layout(false)
}
drinkDeck()

/* ---------- menu pictures come alive when their panel slides in (17 Dec 2026) ----------
   Works for the pinned desktop scroll and the phone swipe row: an IntersectionObserver sees the real position. */
function panelAnims() {
  if (reduced) return
  const sale = (p) => gsap.timeline()
    .from($('.art-photo', p), innerWidth > 900 ? { scale: 1.18, autoAlpha: 0, duration: 1.1, ease: 'power3.out' } : { scale: 0.88, rotate: -4, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.6)' })
    .from($$('.thumb', p), { scale: 0, rotate: -25, duration: 0.6, stagger: 0.08, ease: 'back.out(2.2)' }, 0.25)
    .to($$('.thumb', p), { keyframes: { rotate: [0, -8, 6, -3, 0] }, duration: 0.7, stagger: 0.12, ease: 'none' })
  const burgers = (p) => {
    const b = $$('.burger', p)
    gsap.timeline()
      .from(b, { x: 160, autoAlpha: 0, rotate: 12, duration: 0.7, stagger: 0.16, ease: 'power3.out' })
      .to(b, { scaleY: 0.8, scaleX: 1.12, transformOrigin: '50% 100%', duration: 0.14, stagger: 0.12, ease: 'power2.in' }, '-=0.1')
      .to(b, { scaleY: 1, scaleX: 1, duration: 0.7, stagger: 0.12, ease: 'elastic.out(1, 0.4)' }, '>-0.2')
      .add(() => $('.trio', p).classList.add('hot'))
      .add(() => b.forEach((el, i) => gsap.to(el, { y: -7, duration: 1.6 + i * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1 })))
  }
  const desserts = (p) => {
    const st = $$('.st', p), [w1, w2] = st
    gsap.timeline()
      .from(st, { y: 60, scale: 0.4, autoAlpha: 0, rotate: (i) => (i % 2 ? 14 : -14), duration: 0.8, stagger: 0.14, ease: 'back.out(1.8)' })
      .add(() => {
        st.forEach((el, i) => gsap.to(el, { y: i < 2 ? -10 : -6, rotate: i % 2 ? 3 : -3, duration: 1.8 + i * 0.35, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
        // the two bubble waffles take turns in the spotlight
        let a = true
        const swap = () => {
          const [on, off] = a ? [w1, w2] : [w2, w1]
          on.classList.add('lit'); off.classList.remove('lit')
          gsap.to(on, { scale: 1.08, zIndex: 3, duration: 0.8, ease: 'power2.out' })
          gsap.to(off, { scale: 0.9, zIndex: 2, duration: 0.8, ease: 'power2.out' })
          a = !a
          gsap.delayedCall(3, swap)
        }
        swap()
      })
  }
  const plays = { sale, burgers, desserts }
  const pics = (p) => $$('.art-photo, .thumb, .burger, .st', p)
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return
    io.unobserve(e.target)
    // visible again first: the entrance tweens go "from" their start values to the current (visible) state
    gsap.set(pics(e.target), { autoAlpha: 1 })
    plays[e.target.dataset.p](e.target)
  }), { threshold: 0.35 })
  // hide the pictures until their panel comes in, so they do not show before their entrance
  $$('.panel[data-p]').forEach((p) => {
    if (!plays[p.dataset.p]) return
    gsap.set(pics(p), { autoAlpha: 0 })
    io.observe(p)
  })
}
panelAnims()

fillInfo()
$('[data-ue]').innerHTML = surUber.map(([n, src]) => `<figure>${img(src, n)}<figcaption>${n}</figcaption></figure>`).join('')
// reviews twice for a seamless loop
$('[data-reviews]').innerHTML += $('[data-reviews]').innerHTML
$('[data-reviews]').querySelectorAll('.quote').forEach((q, i) => i >= 4 && q.setAttribute('aria-hidden', 'true'))

/* ---------- motion ---------- */
const lenis = smoothScroll()

/* ---------- la carte du truck: the 4 flyer pages + a lightbox (17 Dec 2026) ---------- */
const flyerPages = [
  { t: 'La carte', alt: 'Couverture de la carte Waffle Truck : burgers pressés et crousty, au Grand Mail de Saint-Paul-lès-Dax' },
  { t: 'Le coin du salé', alt: 'Le coin du salé : burgers pressés (Area, Kebab, BBQ), kebab, crousty riz, crousty frites, menu enfant et salade César, avec les prix' },
  { t: 'Le coin du sucré', alt: 'Le coin du sucré : bubble waffle à composer, milkshakes, glaces, coupes glacées, churros, crêpes et beignet, avec les prix' },
  { t: 'Le coin des boissons', alt: 'Le coin des boissons : bubble tea, frappés, citronnades, thés glacés et boissons chaudes, avec les prix' },
]
function flyer() {
  const fan = $('[data-flyer]'), box = $('[data-flyer-box]')
  fan.innerHTML = flyerPages.map((p, i) => `<button type="button" class="fcard" data-i="${i}" aria-label="Agrandir : ${p.t}">
    <img src="/img/flyer/page-${i + 1}.webp" alt="" width="720" height="1018" loading="lazy" decoding="async"></button>`).join('')
  const pic = $('[data-fb-img]', box), cap = $('[data-fb-cap]', box)
  let cur = 0
  const set = (i) => {
    cur = (i + flyerPages.length) % flyerPages.length
    pic.src = `/img/flyer/page-${cur + 1}-xl.webp`
    pic.alt = flyerPages[cur].alt
    cap.textContent = `${flyerPages[cur].t} · ${cur + 1} / ${flyerPages.length}`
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
  let sx = null
  pic.addEventListener('pointerdown', (e) => { sx = e.clientX })
  pic.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 50) step(e.clientX < sx ? 1 : -1); sx = null })
  pic.addEventListener('dragstart', (e) => e.preventDefault())

  if (reduced) return
  // the pages fan out like flyers pinned on the truck
  const cards = $$('.fcard', fan)
  // (clearProps at the end: the CSS fan and its hover take over again)
  gsap.from(cards, { x: (i) => (innerWidth > 900 ? (1.5 - i) * 180 : 0), y: 80, rotate: 0, autoAlpha: 0, duration: 1, stagger: 0.1, ease: 'back.out(1.3)', clearProps: 'transform,opacity,visibility',
    scrollTrigger: { trigger: fan, start: 'top 80%', once: true } })
}
flyer()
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

  const mm = gsap.matchMedia()
  mm.add('(min-width: 901px)', () => {
    const track = $('.panels')
    const dist = () => track.scrollWidth - document.documentElement.clientWidth
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.carte', start: 'top top', end: () => '+=' + dist(), scrub: 0.6, pin: '.carte-pin', invalidateOnRefresh: true,
      onUpdate: (st) => carteFollow(st.progress * dist()) } })
      .to(track, { x: () => -dist(), ease: 'none' }, 0)
    carteST = tl.scrollTrigger
    // slow tilt with the scroll, only for the panels without their own animation (glaces, cafés)
    gsap.utils.toArray('.panel:not([data-p]) .art img').forEach((im) => gsap.fromTo(im, { rotate: -6, scale: 0.92 }, { rotate: 4, scale: 1.03, ease: 'none',
      scrollTrigger: { trigger: '.carte', start: 'top top', end: () => '+=' + (track.scrollWidth - innerWidth), scrub: true } }))
    return () => { carteST = null }
  })
  mm.add('(max-width: 900px)', () => {
    const track = $('.panels'), bar = $('.carte-progress span')
    const on = () => gsap.set(bar, { scaleX: track.scrollLeft / (track.scrollWidth - track.clientWidth || 1) })
    track.addEventListener('scroll', on, { passive: true })
    return () => track.removeEventListener('scroll', on)
  })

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
