/* =========================================================
   PAMEVASION · interactions & motion design
   GSAP + ScrollTrigger + Lenis · site statique, sans back-end
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mqDesktop = matchMedia('(min-width: 901px)');
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const PHONE = '+33607612642';
  const EMAIL = 'stephane.gassert79@gmail.com';

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* -------------------------------------------------------
     Split text (mots + lettres masqués), accessible
     ------------------------------------------------------- */
  function split(el) {
    if (el.dataset.splitDone) return $$('.sc', el);
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const inner = document.createElement('span');
    inner.setAttribute('aria-hidden', 'true');
    const walk = (node, parent) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { parent.appendChild(document.createTextNode(' ')); return; }
            const mask = document.createElement('span'); mask.className = 'sl';
            const word = document.createElement('span'); word.className = 'sw';
            [...p].forEach((ch) => {
              const c = document.createElement('span'); c.className = 'sc'; c.textContent = ch; word.appendChild(c);
            });
            mask.appendChild(word); parent.appendChild(mask);
          });
        } else if (n.nodeType === 1) {
          const clone = n.cloneNode(false); parent.appendChild(clone); walk(n, clone);
        }
      });
    };
    walk(el, inner);
    el.textContent = '';
    el.appendChild(inner);
    if (!el.closest('h1')) el.setAttribute('aria-label', label);
    el.dataset.splitDone = '1';
    return $$('.sc', el);
  }

  /* -------------------------------------------------------
     Smooth scroll (Lenis)
     ------------------------------------------------------- */
  let lenis = null;
  if (hasGSAP && !reduced && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, offset: 0, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else if (target === 0) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };

  /* -------------------------------------------------------
     Menu mobile
     ------------------------------------------------------- */
  const nav = $('[data-nav]');
  const burger = $('.nav__burger');
  const menu = $('#menu');
  let menuOpen = false;
  function setMenu(open) {
    menuOpen = open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    menu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
    nav.classList.remove('is-hidden');
    if (open) { menu.classList.add('is-open'); lenis && lenis.stop(); }
    else { lenis && lenis.start(); }
    if (hasGSAP) {
      gsap.killTweensOf(['.menu__bg', '.menu__links a', '.menu__foot']);
      if (open) {
        gsap.to('.menu__bg', { clipPath: 'circle(150% at calc(100% - 46px) 38px)', duration: reduced ? 0 : 0.9, ease: 'power3.inOut' });
        gsap.to('.menu__links a', { opacity: 1, y: 0, duration: reduced ? 0 : 0.8, stagger: 0.06, delay: reduced ? 0 : 0.3, ease: 'expo.out' });
        gsap.to('.menu__foot', { opacity: 1, duration: 0.6, delay: reduced ? 0 : 0.6 });
      } else {
        gsap.to('.menu__links a, .menu__foot', { opacity: 0, y: 20, duration: 0.3 });
        gsap.to('.menu__bg', { clipPath: 'circle(0% at calc(100% - 46px) 38px)', duration: reduced ? 0 : 0.7, ease: 'power3.inOut', delay: 0.15, onComplete: () => menu.classList.remove('is-open') });
      }
    } else {
      $('.menu__bg').style.clipPath = open ? 'circle(150% at 50% 0)' : '';
      $$('.menu__links a, .menu__foot').forEach((a) => { a.style.opacity = open ? 1 : 0; a.style.transform = 'none'; });
      if (!open) menu.classList.remove('is-open');
    }
  }
  burger.addEventListener('click', () => setMenu(!menuOpen));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) setMenu(false); });

  /* Liens d'ancre */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = id === '#top' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (a.dataset.pick) pickFormule(a.dataset.pick);
    if (menuOpen) setMenu(false);
    scrollToTarget(target);
  });
  $('[data-top]').addEventListener('click', () => scrollToTarget(0));

  /* -------------------------------------------------------
     Vidéos : hero (pause hors écran) + CTA (chargement différé)
     ------------------------------------------------------- */
  const heroVideo = $('.hero__video');
  if (reduced) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
  const ctaVideo = $('.cta__video');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting) {
          if (v === ctaVideo && !v.dataset.loaded) {
            $$('source', v).forEach((s) => { s.src = s.dataset.src; });
            v.load(); v.dataset.loaded = '1';
          }
          if (!reduced) v.play().catch(() => {});
        } else { v.pause(); }
      });
    }, { rootMargin: '200px 0px' }).observe(heroVideo);
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting) {
          if (!v.dataset.loaded) { $$('source', v).forEach((s) => { s.src = s.dataset.src; }); v.load(); v.dataset.loaded = '1'; }
          if (!reduced) v.play().catch(() => {});
        } else { v.pause(); }
      });
    }, { rootMargin: '300px 0px' }).observe(ctaVideo);
  }

  /* -------------------------------------------------------
     Horaires (heure de Paris)
     ------------------------------------------------------- */
  (function hours() {
    try {
      const now = new Date();
      const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', weekday: 'short' }).format(now);
      const idx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);
      const hm = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hour12: false }).format(now).split(':').map(Number);
      const mins = hm[0] * 60 + hm[1];
      const li = $(`[data-hours] li[data-day="${idx}"]`);
      if (li) li.classList.add('is-today');
      const st = $('[data-status]');
      const open = mins >= 540 && mins < 1200;
      st.classList.add(open ? 'is-open' : 'is-closed');
      st.textContent = open ? 'Ouvert en ce moment · jusqu’à 20 h' : (mins < 540 ? 'Fermé · ouvre aujourd’hui à 9 h' : 'Fermé · ouvre demain à 9 h');
    } catch (e) { /* noop */ }
  })();

  /* -------------------------------------------------------
     FAQ : une seule réponse ouverte à la fois
     ------------------------------------------------------- */
  $$('.qa').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) $$('.qa').forEach((o) => { if (o !== d) o.open = false; });
    hasGSAP && setTimeout(() => ScrollTrigger.refresh(), 50);
  }));

  /* -------------------------------------------------------
     Lightbox galerie
     ------------------------------------------------------- */
  const lb = $('.lightbox');
  const galItems = $$('.gal__item');
  let lbIndex = 0; let lbReturn = null;
  function lbShow(i) {
    lbIndex = (i + galItems.length) % galItems.length;
    const img = $('img', galItems[lbIndex]);
    const lbImg = $('.lightbox__fig img', lb);
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
    $('.lightbox__fig figcaption', lb).textContent = $('figcaption', galItems[lbIndex]).textContent;
    if (hasGSAP && !reduced) gsap.fromTo(lbImg, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'expo.out' });
  }
  function lbOpen(i) { lbReturn = document.activeElement; lb.hidden = false; lenis && lenis.stop(); lbShow(i); $('.lightbox__close', lb).focus(); }
  function lbClose() { lb.hidden = true; lenis && lenis.start(); lbReturn && lbReturn.focus(); }
  galItems.forEach((it, i) => {
    it.tabIndex = 0; it.setAttribute('role', 'button'); it.setAttribute('aria-label', 'Agrandir : ' + $('figcaption', it).textContent);
    it.dataset.cursor = 'Voir';
    it.addEventListener('click', () => lbOpen(i));
    it.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbOpen(i); } });
  });
  $('.lightbox__close', lb).addEventListener('click', lbClose);
  $('.lightbox__prev', lb).addEventListener('click', () => lbShow(lbIndex - 1));
  $('.lightbox__next', lb).addEventListener('click', () => lbShow(lbIndex + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) lbClose(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose();
    if (e.key === 'ArrowLeft') lbShow(lbIndex - 1);
    if (e.key === 'ArrowRight') lbShow(lbIndex + 1);
    if (e.key === 'Tab') { // piège de focus simple
      const f = $$('button', lb); const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* -------------------------------------------------------
     RÉSERVATION : carte d'embarquement → SMS / e-mail / .ics
     ------------------------------------------------------- */
  const form = $('[data-booking]');
  const ticket = $('[data-ticket]');
  const T = (k) => $(`[data-t="${k}"]`, ticket);
  const OFFERS = {
    'sans-permis': { label: 'Location sans permis', short: 'Sans permis', unit: 80, note: 'Essence comprise. Tarif indicatif, confirmé par Stéphane.', max: 10 },
    'avec-permis': { label: 'Location avec permis (journée)', short: 'Avec permis', price: 200, note: 'Hors frais d’essence. Permis bateau obligatoire.', max: 10 },
    promenade: { label: 'Promenade privatisée', short: 'Promenade', price: 120, note: 'Pour 5 personnes, sans prestation.', max: 5 },
    apero: { label: 'Promenade apéro', short: 'Promenade apéro', price: 160, note: 'Pour 5 personnes, apéro compris.', max: 5 },
    'sur-mesure': { label: 'Balade sur mesure', short: 'Sur mesure', price: null, note: 'Sur devis : Stéphane vous propose un tarif adapté.', max: 10 }
  };
  const elDate = $('#b-date'), elTime = $('#b-time'), elDur = $('#b-duree'), elPers = $('#b-pers'), elNom = $('#b-nom'), elTel = $('#b-tel'), elType = $('#b-type'), elOcc = $('#b-occasion'), elMsg = $('#b-msg'), elPermis = $('#b-permis');
  const errBox = $('.bform__error', form);

  // date minimale = aujourd'hui (heure locale)
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  elDate.min = iso(today);
  // créneaux 9:00 → 19:30
  for (let m = 540; m <= 1170; m += 30) {
    const o = document.createElement('option');
    const v = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    o.value = v; o.textContent = v.replace(':', ' h ').replace(' h 00', ' h'); elTime.appendChild(o);
  }
  elTime.value = '17:00';

  /* ---------- Sélecteurs sur mesure (remplacent les listes natives) ---------- */
  const SUN = '<svg class="nsel__sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';
  const MARK = '<svg class="nsel__mark" aria-hidden="true"><use href="#i-anchor"/></svg>';
  const nsels = [];
  let nselUid = 0;
  function enhanceSelect(sel, { grid = 0, groups = null } = {}) {
    const field = sel.closest('.field');
    const label = field && field.querySelector('label');
    const id = 'nsel' + (++nselUid);
    const wrap = document.createElement('div');
    wrap.className = 'nsel' + (grid ? ' nsel--grid' : '');
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
    sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true'); sel.classList.add('nsel__native');

    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'nsel__btn'; btn.id = id + '-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="nsel__val"></span><svg class="nsel__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const panel = document.createElement('div');
    panel.className = 'nsel__panel'; panel.id = id + '-list'; panel.tabIndex = -1;
    panel.setAttribute('role', 'listbox'); panel.setAttribute('data-lenis-prevent', '');
    if (label) {
      label.id = label.id || id + '-lbl'; label.htmlFor = btn.id;
      btn.setAttribute('aria-labelledby', label.id + ' ' + btn.id);
      panel.setAttribute('aria-labelledby', label.id);
    }
    btn.setAttribute('aria-controls', panel.id);
    wrap.append(btn, panel);

    const opts = [];
    let box = null, lastGroup = null;
    [...sel.options].forEach((o, i) => {
      const g = groups ? groups(o) : null;
      if (g && g.name !== lastGroup) {
        lastGroup = g.name;
        const sect = document.createElement('div');
        sect.className = 'nsel__sect' + (g.gold ? ' nsel__sect--gold' : '');
        sect.setAttribute('role', 'group');
        const h = document.createElement('div');
        h.className = 'nsel__group'; h.id = `${id}-g${i}`;
        h.innerHTML = (g.gold ? SUN : '') + '<span>' + g.name + '</span>' + (g.hint ? '<em>' + g.hint + '</em>' : '');
        sect.setAttribute('aria-labelledby', h.id);
        box = document.createElement('div');
        box.className = grid ? 'nsel__grid' : 'nsel__list';
        sect.append(h, box); panel.appendChild(sect);
      }
      if (!box) { box = document.createElement('div'); box.className = grid ? 'nsel__grid' : 'nsel__list'; panel.appendChild(box); }
      if (grid) box.style.setProperty('--cols', grid);
      const el = document.createElement('div');
      el.className = 'nsel__opt'; el.id = `${id}-o${i}`; el.setAttribute('role', 'option');
      el.innerHTML = (grid ? '' : MARK) + '<span>' + o.textContent + '</span>';
      el.addEventListener('click', () => { if (!o.disabled) { choose(i); close(true); } });
      el.addEventListener('pointermove', () => { if (active !== i) setActive(i, false); });
      box.appendChild(el); opts.push(el);
    });

    let active = -1, isOpen = false;
    const cols = grid || 1;
    function setActive(i, scroll = true) {
      if (i < 0 || i >= opts.length) return;
      if (active >= 0) opts[active].classList.remove('is-active');
      active = i; opts[i].classList.add('is-active');
      panel.setAttribute('aria-activedescendant', opts[i].id);
      if (scroll) {
        const e = opts[i], top = e.offsetTop, bot = top + e.offsetHeight;
        if (top < panel.scrollTop + 10) panel.scrollTop = top - 10;
        else if (bot > panel.scrollTop + panel.clientHeight - 10) panel.scrollTop = bot - panel.clientHeight + 10;
      }
    }
    function choose(i) {
      if (sel.selectedIndex === i) { sync(); return; }
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function sync() {
      const i = sel.selectedIndex;
      $('.nsel__val', btn).textContent = i >= 0 ? sel.options[i].textContent : '';
      opts.forEach((e, k) => {
        const dis = sel.options[k].disabled;
        e.setAttribute('aria-selected', String(k === i));
        e.classList.toggle('is-disabled', dis);
        e.setAttribute('aria-disabled', String(dis));
      });
    }
    function step(from, delta) {
      let i = from;
      do { i += delta; } while (i >= 0 && i < opts.length && sel.options[i].disabled);
      return i >= 0 && i < opts.length ? i : from;
    }
    function open() {
      if (isOpen) return;
      nsels.forEach((n) => { if (n !== api) n.close(false); });
      isOpen = true; wrap.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true');
      const grp = wrap.closest('fieldset'); if (grp) grp.classList.add('has-open');
      const r = btn.getBoundingClientRect(), below = innerHeight - r.bottom;
      wrap.classList.toggle('is-up', below < Math.min(380, panel.scrollHeight + 24) && r.top > below);
      setActive(sel.selectedIndex >= 0 ? sel.selectedIndex : 0, false);
      const cur = opts[active];
      panel.scrollTop = cur ? cur.offsetTop - panel.clientHeight / 2 + cur.offsetHeight / 2 : 0;
      panel.focus({ preventScroll: true });
      if (hasGSAP && !reduced) gsap.fromTo(opts, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: { amount: 0.22 }, clearProps: 'opacity,transform' });
    }
    function close(focusBtn) {
      if (!isOpen) return;
      isOpen = false; wrap.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false');
      const grp = wrap.closest('fieldset'); if (grp) grp.classList.remove('has-open');
      if (focusBtn) btn.focus({ preventScroll: true });
    }
    btn.addEventListener('click', () => (isOpen ? close(true) : open()));
    btn.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
    });
    panel.addEventListener('keydown', (e) => {
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); close(true); }
      else if (k === 'Tab') close(false);
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (active >= 0 && !sel.options[active].disabled) choose(active); close(true); }
      else if (k === 'ArrowDown') { e.preventDefault(); setActive(step(active, cols)); }
      else if (k === 'ArrowUp') { e.preventDefault(); setActive(step(active, -cols)); }
      else if (k === 'ArrowRight' && grid) { e.preventDefault(); setActive(step(active, 1)); }
      else if (k === 'ArrowLeft' && grid) { e.preventDefault(); setActive(step(active, -1)); }
      else if (k === 'Home') { e.preventDefault(); setActive(step(-1, 1)); }
      else if (k === 'End') { e.preventDefault(); setActive(step(opts.length, -1)); }
    });
    document.addEventListener('pointerdown', (e) => { if (isOpen && !wrap.contains(e.target)) close(false); });
    const api = { sel, btn, sync, close };
    sel._nsel = api; nsels.push(api); sync();
    return api;
  }
  enhanceSelect(elTime, {
    grid: 4,
    groups: (o) => {
      const h = parseInt(o.value, 10);
      if (h < 12) return { name: 'Matin' };
      if (h < 17) return { name: 'Après-midi' };
      return { name: 'Heure dorée', gold: true, hint: 'l’apéro au coucher du soleil' };
    }
  });
  [elDur, elType, elOcc].forEach((s) => enhanceSelect(s));

  const getFormule =() => (form.querySelector('input[name="formule"]:checked') || {}).value || 'sans-permis';
  function pickFormule(v) {
    const r = form.querySelector(`input[name="formule"][value="${v}"]`);
    if (r) { r.checked = true; updateBooking(); }
  }
  function fmtDate(v) {
    if (!v) return '';
    const [y, mo, d] = v.split('-').map(Number);
    const dt = new Date(y, mo - 1, d);
    return dt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function shortDate(v) {
    if (!v) return '—';
    const [y, mo, d] = v.split('-').map(Number);
    return new Date(y, mo - 1, d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function priceOf(f) {
    const o = OFFERS[f];
    if (o.unit) return o.unit * Number(elDur.value || 1);
    return o.price;
  }
  function durationLabel(f) {
    if (f === 'sans-permis') return `${elDur.value} h`;
    if (f === 'avec-permis') return 'Journée';
    if (f === 'sur-mesure') return 'À définir';
    return 'Balade';
  }
  function code() {
    const s = [getFormule(), elDate.value, elTime.value, elNom.value].join('|');
    let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 9973;
    return String(h).padStart(4, '0');
  }
  function setT(key, val) {
    const el = T(key); if (!el || el.textContent === String(val)) return;
    el.textContent = val;
    if (hasGSAP && !reduced) gsap.fromTo(el, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out' });
  }
  function updateBooking() {
    const f = getFormule(); const o = OFFERS[f];
    $$('[data-show]', form).forEach((el) => { el.hidden = el.dataset.show !== f; });
    elPers.max = o.max;
    if (Number(elPers.value) > o.max) elPers.value = o.max;
    // créneaux possibles : retour avant 20 h (sans permis), départ le matin (journée avec permis)
    const durMin = f === 'sans-permis' ? Number(elDur.value) * 60 : 0;
    [...elTime.options].forEach((opt) => {
      const [hh, mm] = opt.value.split(':').map(Number); const t = hh * 60 + mm;
      opt.disabled = (f === 'sans-permis' && t + durMin > 1200) || (f === 'avec-permis' && t > 720);
    });
    if (elTime.selectedOptions[0] && elTime.selectedOptions[0].disabled) {
      const ok = [...elTime.options].filter((opt) => !opt.disabled);
      if (ok.length) elTime.value = (f === 'avec-permis' ? ok[0] : ok[ok.length - 1]).value;
    }
    nsels.forEach((n) => n.sync());
    setT('formule', o.short);
    setT('nom', elNom.value.trim() || '—');
    setT('date', shortDate(elDate.value));
    setT('heure', elTime.value ? elTime.value.replace(':', ' h ').replace(' h 00', ' h') : '—');
    setT('personnes', elPers.value || '—');
    setT('duree', durationLabel(f));
    const p = priceOf(f);
    setT('prix', p ? `${p} €` : 'Sur devis');
    setT('note', o.note);
    setT('code', code());
  }
  form.addEventListener('input', updateBooking);
  form.addEventListener('change', updateBooking);
  $$('[data-step]', form).forEach((b) => b.addEventListener('click', () => {
    const max = Number(elPers.max) || 10;
    elPers.value = Math.max(1, Math.min(max, (Number(elPers.value) || 1) + Number(b.dataset.step)));
    updateBooking();
  }));
  updateBooking();

  function validate() {
    $$('.is-error', form).forEach((e) => e.classList.remove('is-error'));
    const f = getFormule();
    const errs = [];
    const mark = (el, msg) => { (el.closest('.field') || el.closest('.check') || el).classList.add('is-error'); errs.push({ el, msg }); };
    if (!elDate.value) mark(elDate, 'Choisissez une date.');
    else if (elDate.value < elDate.min) mark(elDate, 'Cette date est déjà passée.');
    if (f === 'sans-permis') {
      const [h, m] = elTime.value.split(':').map(Number);
      if (h * 60 + m + Number(elDur.value) * 60 > 1200) mark(elDur, 'Le retour doit se faire avant 20 h : raccourcissez la durée ou avancez l’heure.');
    }
    if (f === 'avec-permis' && !elPermis.checked) mark(elPermis, 'La location à la journée demande le permis bateau.');
    if (elNom.value.trim().length < 2) mark(elNom, 'Indiquez votre nom.');
    if (elTel.value.replace(/\D/g, '').length < 10) mark(elTel, 'Indiquez un numéro de téléphone valide.');
    errBox.textContent = errs.length ? errs[0].msg : '';
    if (errs.length) {
      (errs[0].el._nsel ? errs[0].el._nsel.btn : errs[0].el).focus({ preventScroll: true });
      scrollToTarget(errs[0].el.closest('fieldset'));
      if (hasGSAP && !reduced) gsap.fromTo(ticket, { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1,.3)' });
    }
    return errs.length === 0;
  }
  function message() {
    const f = getFormule(); const o = OFFERS[f]; const p = priceOf(f);
    const lines = [
      'Bonjour Stéphane, je souhaite réserver une sortie Pamevasion :',
      `• Formule : ${o.label}${f === 'sans-permis' ? ` (${elDur.value} h)` : ''}${f === 'sur-mesure' ? ` – ${elType.value}` : ''}`,
      `• Date : ${fmtDate(elDate.value)} à ${elTime.value.replace(':', ' h ')}`,
      `• Personnes à bord : ${elPers.value}`,
      p ? `• Estimation : ${p} € (${o.note.replace(/\.$/, '')})` : '• Tarif : sur devis',
      elOcc.value ? `• Occasion : ${elOcc.value}` : '',
      f === 'avec-permis' ? '• Je suis titulaire du permis bateau' : '',
      `• Nom : ${elNom.value.trim()} – ${elTel.value.trim()}`,
      elMsg.value.trim() ? `Message : ${elMsg.value.trim()}` : '',
      'Merci de me confirmer la disponibilité !'
    ];
    return lines.filter(Boolean).join('\n');
  }
  function afterSend(kind) {
    ticket.classList.remove('is-torn'); void ticket.offsetWidth; ticket.classList.add('is-torn');
    const done = $('[data-done]');
    done.hidden = false;
    done.textContent = kind === 'sms'
      ? 'Votre messagerie s’ouvre avec la demande pré-remplie : il ne reste qu’à appuyer sur « Envoyer ». Sur ordinateur, si rien ne s’ouvre, utilisez « Par e-mail » ou appelez le 06 07 61 26 42.'
      : 'Votre logiciel d’e-mail s’ouvre avec la demande pré-remplie : il ne reste qu’à l’envoyer. Stéphane vous répond pour confirmer.';
    $('[data-ics]').hidden = false;
  }
  $$('[data-send]').forEach((b) => b.addEventListener('click', () => {
    if (!validate()) return;
    const kind = b.dataset.send; const msg = message();
    const f = getFormule();
    const href = kind === 'sms'
      ? `sms:${PHONE}?&body=${encodeURIComponent(msg)}`
      : `mailto:${EMAIL}?subject=${encodeURIComponent(`Demande de réservation – ${OFFERS[f].short} – ${shortDate(elDate.value)}`)}&body=${encodeURIComponent(msg)}`;
    afterSend(kind);
    setTimeout(() => { window.location.href = href; }, reduced ? 0 : 450);
  }));
  $('[data-ics]').addEventListener('click', () => {
    const f = getFormule();
    const [y, mo, d] = elDate.value.split('-').map(Number);
    let [h, m] = elTime.value.split(':').map(Number);
    const start = new Date(y, mo - 1, d, h, m);
    const durH = f === 'sans-permis' ? Number(elDur.value) : f === 'avec-permis' ? Math.max(1, 20 - h) : 1;
    const end = new Date(start.getTime() + durH * 3600000);
    const p = (n) => String(n).padStart(2, '0');
    const fmt = (dt) => `${dt.getFullYear()}${p(dt.getMonth() + 1)}${p(dt.getDate())}T${p(dt.getHours())}${p(dt.getMinutes())}00`;
    const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pamevasion//Reservation//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      `UID:pam-${Date.now()}@pamevasion`, `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
      `SUMMARY:${esc(`Sortie Pamevasion · ${OFFERS[f].short} (à confirmer)`)}`,
      `LOCATION:${esc('Port de plaisance, 2 allée de l’Espace Saint-Martin, 54700 Pont-à-Mousson')}`,
      `DESCRIPTION:${esc(message() + '\nContact : 06 07 61 26 42')}`,
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Sortie Pamevasion', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'sortie-pamevasion.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  /* -------------------------------------------------------
     Sans GSAP : on s'arrête ici (le site reste utilisable)
     ------------------------------------------------------- */
  if (!hasGSAP) {
    document.body.classList.remove('is-loading');
    const l = $('.loader'); l && l.remove();
    $$('[data-odo]').forEach((el) => { el.textContent = el.dataset.odo; });
    $('.carousel__viewport').style.overflowX = 'auto';
    return;
  }

  /* =======================================================
     À partir d'ici : motion design (GSAP)
     ======================================================= */

  /* ---------- Curseur ---------- */
  if (finePointer && !reduced) {
    document.documentElement.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring'), lab = $('.cursor__label');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    $('.carousel__viewport').dataset.cursor = 'Glisser';
    document.addEventListener('pointerover', (e) => {
      const lbl = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, label.choice, summary, select, input');
      cur.classList.toggle('is-label', !!lbl);
      cur.classList.toggle('is-link', !lbl && !!link);
      lab.textContent = lbl ? lbl.dataset.cursor : '';
    });
    document.documentElement.addEventListener('mouseleave', () => gsap.to(cur, { opacity: 0, duration: 0.3 }));
    document.documentElement.addEventListener('mouseenter', () => gsap.to(cur, { opacity: 1, duration: 0.3 }));
  }

  /* ---------- Boutons magnétiques + ondes au clic ---------- */
  if (finePointer && !reduced) {
    $$('.magnetic').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1,.4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1,.4)' });
      const label = $('.btn__label', el);
      const lx = label ? gsap.quickTo(label, 'x', { duration: 0.6, ease: 'power3' }) : null;
      const ly = label ? gsap.quickTo(label, 'y', { duration: 0.6, ease: 'power3' }) : null;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const mx = e.clientX - (r.left + r.width / 2), my = e.clientY - (r.top + r.height / 2);
        xTo(mx * 0.28); yTo(my * 0.38); lx && lx(mx * 0.12); ly && ly(my * 0.12);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); lx && lx(0); ly && ly(0); });
    });
  }
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .cta__phone, .fab a');
    if (!b || reduced) return;
    const r = b.getBoundingClientRect(); const s = Math.max(r.width, r.height);
    const rp = document.createElement('span'); rp.className = 'ripple';
    rp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(rp); setTimeout(() => rp.remove(), 900);
  });

  /* ---------- Cartes 3D (tilt + reflet) ---------- */
  function tilt(el, power = 1) {
    if (!finePointer || reduced) return;
    gsap.set(el, { transformPerspective: 1000 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3' });
    const glare = $('.fcard__glare', el);
    const gx = glare ? gsap.quickTo(glare, 'x', { duration: 0.4 }) : null;
    const gy = glare ? gsap.quickTo(glare, 'y', { duration: 0.4 }) : null;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      ry((px - 0.5) * 14 * power); rx((0.5 - py) * 11 * power);
      gx && gx(e.clientX - r.left); gy && gy(e.clientY - r.top);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
  $$('.tilt').forEach((c) => tilt(c, 1));
  galItems.forEach((g) => tilt(g, 0.5));

  /* ---------- Barre de progression : la rivière et son bateau ---------- */
  gsap.to('.progress__fill', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
  gsap.to('.progress__boat', { x: () => innerWidth - 30, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3, invalidateOnRefresh: true } });
  if (!reduced) gsap.to('.progress__boat', { rotation: 4, y: -1.5, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  /* ---------- Nav : cache / montre + FAB mobile ---------- */
  const fab = $('[data-fab]');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate(self) {
      const y = self.scroll();
      nav.classList.toggle('is-scrolled', y > 40);
      if (!menuOpen) nav.classList.toggle('is-hidden', self.direction === 1 && y > innerHeight * 0.5);
      const bookingTop = $('#reserver').getBoundingClientRect().top;
      fab.classList.toggle('is-visible', y > innerHeight * 0.75 && (bookingTop > innerHeight * 0.6 || bookingTop < -$('#reserver').offsetHeight + 200));
    }
  });

  /* ---------- Titres : apparition lettre par lettre ---------- */
  $$('[data-split]').forEach((el) => {
    const chars = split(el);
    if (reduced) return;
    gsap.from(chars, {
      yPercent: 115, rotate: 7, duration: 1.25, ease: 'expo.out', stagger: 0.016,
      scrollTrigger: { trigger: el, start: 'top 86%' }
    });
  });
  if (!reduced) {
    $$('.pk').forEach((el) => gsap.from(el, { x: -24, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
    $$('.formules__lead, .booking__lead, .trouver__addr > *, .hours, .faq__img, .footer__cols > *').forEach((el) =>
      gsap.from(el, { y: 36, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
  }

  /* ---------- Ligne de sillage qui se dessine ---------- */
  gsap.to('.sillage-line path', { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.sillage-line', start: 'top 92%', end: 'top 35%', scrub: true } });

  /* ---------- Marquee piloté par le scroll ---------- */
  const rows = [];
  $$('[data-marquee]').forEach((row) => {
    const track = $('.marquee__track', row);
    const base = track.innerHTML;
    while (track.scrollWidth < innerWidth * 1.2) track.insertAdjacentHTML('beforeend', base);
    const clone = track.cloneNode(true); clone.setAttribute('aria-hidden', 'true'); row.appendChild(clone);
    rows.push({ tracks: [track, clone], dir: Number(row.dataset.marquee), x: 0, w: track.offsetWidth });
  });
  let vel = 0, sdir = 1;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate(self) { vel = self.getVelocity() / 260; sdir = self.direction || sdir; } });
  if (!reduced) {
    gsap.ticker.add(() => {
      vel *= 0.92;
      const boost = 1 + Math.min(Math.abs(vel), 14);
      rows.forEach((r) => {
        r.x -= 0.9 * boost * r.dir * sdir;
        if (r.x <= -r.w) r.x += r.w;
        if (r.x > 0) r.x -= r.w;
        const skew = gsap.utils.clamp(-8, 8, -vel * 0.6 * r.dir);
        r.tracks.forEach((t) => { t.style.transform = `translate3d(${r.x}px,0,0) skewX(${skew}deg)`; });
      });
    });
    addEventListener('resize', () => rows.forEach((r) => { r.w = r.tracks[0].offsetWidth; }));
  }

  /* ---------- Compteurs « odomètre » ---------- */
  $$('[data-odo]').forEach((el) => {
    const val = el.dataset.odo;
    el.textContent = '';
    const sr = document.createElement('span'); sr.className = 'visually-hidden'; sr.textContent = val;
    const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true'); vis.style.display = 'inline-flex';
    const cols = [];
    [...val].forEach((ch) => {
      if (/\d/.test(ch)) {
        const odo = document.createElement('span'); odo.className = 'odo';
        const col = document.createElement('span'); col.className = 'odo__col';
        for (let k = 0; k < 20; k++) { const s = document.createElement('span'); s.textContent = k % 10; col.appendChild(s); }
        odo.appendChild(col); vis.appendChild(odo); cols.push({ col, d: Number(ch) });
      } else {
        const s = document.createElement('span'); s.className = 'odo__static'; s.textContent = ch; vis.appendChild(s);
      }
    });
    el.append(sr, vis);
    const target = (i) => -((10 + cols[i].d) / 20) * 100;
    if (reduced) { cols.forEach((c, i) => gsap.set(c.col, { yPercent: target(i) })); return; }
    gsap.fromTo(cols.map((c) => c.col), { yPercent: 0 }, {
      yPercent: (i) => target(i), duration: 2.4, ease: 'expo.out', stagger: 0.14,
      scrollTrigger: { trigger: el, start: 'top 88%' }
    });
  });
  if (!reduced) gsap.from('.stat', { y: 50, opacity: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.stats', start: 'top 80%' } });

  /* ---------- Occasions : image flottante qui suit le curseur ---------- */
  const olist = $('.olist'), float = $('.olist__float'), fimg = $('img', float);
  if (finePointer && !reduced) {
    gsap.set(float, { xPercent: -50, yPercent: -50, scale: 0.6, autoAlpha: 0, rotate: -6 });
    const fx = gsap.quickTo(float, 'x', { duration: 0.8, ease: 'power3' });
    const fy = gsap.quickTo(float, 'y', { duration: 0.8, ease: 'power3' });
    const fr = gsap.quickTo(float, 'rotate', { duration: 0.8, ease: 'power3' });
    let lastX = 0;
    olist.addEventListener('pointermove', (e) => { fx(e.clientX); fy(e.clientY); fr(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.6)); lastX = e.clientX; });
    $$('.olist__item').forEach((it) => it.addEventListener('pointerenter', () => {
      if (!fimg.src.endsWith(it.dataset.img)) { fimg.src = it.dataset.img; gsap.fromTo(fimg, { scale: 1.35 }, { scale: 1, duration: 0.9, ease: 'expo.out' }); }
      gsap.to(float, { autoAlpha: 1, scale: 1, duration: 0.7, ease: 'expo.out' });
    }));
    olist.addEventListener('pointerleave', () => gsap.to(float, { autoAlpha: 0, scale: 0.6, duration: 0.5, ease: 'power3.in' }));
  }
  if (!reduced) {
    $$('.olist__item').forEach((it) => gsap.from(it, {
      y: 50, opacity: 0, duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: it, start: 'top 90%' }
    }));
  }

  /* ---------- Galerie : révélation en cercle ---------- */
  if (reduced) galItems.forEach((it) => it.classList.add('is-revealed'));
  if (!reduced) {
    galItems.forEach((it) => {
      const img = $('img', it);
      gsap.timeline({ scrollTrigger: { trigger: it, start: 'top 92%' } })
        .fromTo(it, { clipPath: 'circle(0% at 50% 60%)' }, { clipPath: 'circle(80% at 50% 50%)', duration: 1.5, ease: 'power3.inOut', clearProps: 'clipPath' })
        .fromTo(img, { scale: 1.35 }, { scale: 1, duration: 1.8, ease: 'expo.out', clearProps: 'transform', onComplete: () => it.classList.add('is-revealed') }, 0);
    });
  }

  /* ---------- Avis : note géante + étoiles + carrousel ---------- */
  if (!reduced) {
    gsap.from('.avis__big', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.avis', start: 'top 75%' } });
    gsap.from('.stars--draw svg', { scale: 0, rotate: -120, duration: 1, ease: 'back.out(2.2)', stagger: 0.1, scrollTrigger: { trigger: '.avis', start: 'top 70%' } });
    gsap.from('.carousel', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.carousel', start: 'top 88%' } });
  }
  (function carousel() {
    const vp = $('.carousel__viewport'), track = $('.carousel__track');
    const items = [...track.children];
    items.forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
    let half = 1, x = 0, target = 0, dragging = false, hovering = false, sx = 0, st = 0, moved = 0;
    const measure = () => { half = track.children[items.length].offsetLeft - track.children[0].offsetLeft; };
    measure(); addEventListener('resize', measure);
    const step = () => items[0].offsetWidth + 24;
    $('[data-prev]').addEventListener('click', () => { target += step(); });
    $('[data-next]').addEventListener('click', () => { target -= step(); });
    vp.addEventListener('pointerenter', () => { hovering = true; });
    vp.addEventListener('pointerleave', () => { hovering = false; dragging = false; });
    vp.addEventListener('focusin', () => { hovering = true; });
    vp.addEventListener('focusout', () => { hovering = false; });
    vp.addEventListener('pointerdown', (e) => { dragging = true; sx = e.clientX; st = target; moved = 0; vp.setPointerCapture(e.pointerId); });
    vp.addEventListener('pointermove', (e) => { if (!dragging) return; moved = e.clientX - sx; target = st + moved * 1.25; });
    const end = () => { dragging = false; };
    vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end);
    const wrap = gsap.utils.wrap(-half, 0);
    gsap.ticker.add(() => {
      if (!dragging && !hovering && !reduced) target -= 0.45;
      x += (target - x) * (reduced ? 1 : 0.075);
      track.style.transform = `translate3d(${gsap.utils.wrap(-half, 0, x)}px,0,0)`;
    });
    void wrap;
  })();

  /* ---------- Réservation : entrée du billet ---------- */
  if (!reduced) {
    gsap.from('.ticket', { rotate: -6, y: 90, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.booking__grid', start: 'top 80%' } });
    gsap.from('.bform__group', { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.booking__grid', start: 'top 82%' } });
    gsap.to('.ticket__boat', { x: 6, rotation: 3, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }

  /* ---------- CTA : titre qui se pose, vidéo en parallaxe ---------- */
  if (!reduced) {
    gsap.fromTo('.cta__title', { scale: 1.45, yPercent: 18 }, { scale: 1, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'center center', scrub: true } });
    gsap.fromTo('.cta__video', { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.cta__phone, .cta__sub, .cta__content > .btn', { y: 50, opacity: 0, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.cta__phone', start: 'top 90%' } });
  }

  /* ---------- FAQ ---------- */
  if (!reduced) gsap.from('.qa', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.faq__list', start: 'top 82%' } });

  /* ---------- Hublot (plan) ---------- */
  if (!reduced) {
    gsap.from('.porthole', { scale: 0.75, rotate: -25, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.porthole', start: 'top 85%' } });
    gsap.to('.porthole__ring', { rotate: 120, ease: 'none', scrollTrigger: { trigger: '.trouver', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* ---------- Footer : nom géant qui ondule ---------- */
  const letters = $$('.footer__giant span');
  if (!reduced) {
    gsap.from(letters, {
      yPercent: 110, rotate: 12, duration: 1.4, ease: 'expo.out', stagger: 0.05,
      scrollTrigger: { trigger: '.footer__giant', start: 'top 98%' },
      onComplete: () => gsap.to(letters, { y: -10, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.14, repeat: -1, yoyo: true } })
    });
    if (finePointer) letters.forEach((l) => l.addEventListener('pointerenter', () => gsap.fromTo(l, { rotate: 0 }, { rotate: 0, keyframes: { rotate: [-14, 10, -6, 0] }, duration: 0.9, ease: 'power2.out' })));
  }

  /* ---------- Pinned & horizontal (desktop) / empilé (mobile) ---------- */
  const steps = $$('.story__step'), storyImgs = $$('.story__img'), frame = $('.story__frame');
  const cap = $('[data-cap]'), pkEl = $('[data-pk]');
  const caps = ['Port de plaisance', 'À la barre', 'Les Prémontrés', 'L’heure dorée'];
  const pks = ['0,0', '0,4', '1,8', '3,2'];
  function placeStoryImgs(inSteps) {
    storyImgs.forEach((img, i) => {
      if (inSteps) { steps[i].appendChild(img); img.loading = 'lazy'; }
      else frame.insertBefore(img, $('.story__cap', frame));
    });
  }

  const mm = gsap.matchMedia();
  mm.add({ desktop: '(min-width: 901px)', mobile: '(max-width: 900px)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    const { desktop, reduce } = ctx.conditions;

    if (desktop && !reduce) {
      placeStoryImgs(false);
      /* --- Carnet de bord : section pinnée --- */
      gsap.set(steps, { autoAlpha: 0 }); gsap.set(steps[0], { autoAlpha: 1 });
      gsap.set(storyImgs, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.25 });
      gsap.set(storyImgs[0], { clipPath: 'inset(0% 0% 0% 0%)', scale: 1 });
      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
      tl.to({}, { duration: 0.35 });
      const marks = [0];
      for (let i = 1; i < steps.length; i++) {
        const at = tl.duration();
        marks.push(at + 0.45);
        tl.to(steps[i - 1], { autoAlpha: 0, y: -70, duration: 0.5, ease: 'power2.in' }, at)
          .fromTo(steps[i], { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.out' }, at + 0.4)
          .fromTo(storyImgs[i], { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.25 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.95 }, at)
          .to(storyImgs[i - 1], { scale: 1.12, duration: 0.95 }, at)
          .to({}, { duration: 0.45 });
      }
      const total = tl.duration();
      tl.fromTo('.story__meter-fill', { scaleY: 0.25 }, { scaleY: 1, ease: 'none', duration: total }, 0)
        .to('.story__compass svg', { rotate: 300, ease: 'none', duration: total }, 0);
      let cur = 0;
      ScrollTrigger.create({
        trigger: '.story', start: 'top top', end: `+=${steps.length * 95}%`, pin: true, scrub: 1, anticipatePin: 1, animation: tl, refreshPriority: 2,
        onUpdate(self) {
          const t = self.progress * total; let i = 0;
          marks.forEach((m, k) => { if (t >= m) i = k; });
          if (i !== cur) {
            cur = i; cap.textContent = caps[i]; pkEl.textContent = pks[i];
            gsap.fromTo([cap, pkEl], { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out' });
          }
        }
      });

      /* --- Formules : défilement horizontal piloté par le scroll vertical --- */
      const track = $('.formules__track');
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const hTween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.formules__pin', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 1 }
      });
      $$('.fcard').forEach((card) => {
        gsap.fromTo($('.fcard__media img', card), { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true } });
        gsap.from(card, { rotate: 6, y: 80, opacity: 0.25, ease: 'power2.out', scrollTrigger: { trigger: card, containerAnimation: hTween, start: 'left 100%', end: 'left 62%', scrub: true } });
      });

      /* --- Galerie : colonnes en parallaxe --- */
      $$('.gal__col').forEach((col) => gsap.to(col, { yPercent: Number(col.dataset.speed), ease: 'none', scrollTrigger: { trigger: '.gal', start: 'top bottom', end: 'bottom top', scrub: true } }));

      /* --- Hero : parallaxe multicouche (scroll + souris) --- */
      const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.hero__media', { yPercent: 16, ease: 'none', scrollTrigger: heroST });
      gsap.to('.hero__mid span', { xPercent: -14, yPercent: 35, ease: 'none', scrollTrigger: heroST });
      gsap.to('.hero__content', { y: -160, opacity: 0, ease: 'none', scrollTrigger: { ...heroST, end: '75% top' } });
      gsap.to('.hero__reeds--l', { y: -90, x: -50, ease: 'none', scrollTrigger: heroST });
      gsap.to('.hero__reeds--r', { y: -90, x: 50, ease: 'none', scrollTrigger: heroST });
      gsap.to('.hero__sun', { yPercent: 25, scale: 1.25, ease: 'none', scrollTrigger: heroST });
      if (finePointer) {
        const hero = $('.hero');
        const sx = gsap.quickTo('.hero__sun', 'x', { duration: 1.4, ease: 'power3' }), sy = gsap.quickTo('.hero__sun', 'y', { duration: 1.4, ease: 'power3' });
        const mxq = gsap.quickTo('.hero__mid', 'x', { duration: 1.2, ease: 'power3' }), myq = gsap.quickTo('.hero__mid', 'y', { duration: 1.2, ease: 'power3' });
        const vx = gsap.quickTo('.hero__video', 'x', { duration: 1.6, ease: 'power3' }), vy = gsap.quickTo('.hero__video', 'y', { duration: 1.6, ease: 'power3' });
        const onMove = (e) => {
          const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
          sx(nx * 90); sy(ny * 60); mxq(nx * -40); myq(ny * -20); vx(nx * -22); vy(ny * -14);
        };
        hero.addEventListener('pointermove', onMove);
        return () => hero.removeEventListener('pointermove', onMove);
      }
    } else {
      /* mobile ou mouvements réduits : contenu empilé, révélations simples */
      placeStoryImgs(true);
      gsap.set(steps, { clearProps: 'all' });
      if (!reduce) {
        steps.forEach((s) => {
          const img = $('img', s);
          if (img) gsap.fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut', scrollTrigger: { trigger: s, start: 'top 85%' } });
          gsap.from($$('.story__num, h3, p', s), { y: 40, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 80%' } });
        });
        gsap.to('.hero__media', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.hero__mid span', { xPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        $$('.fcard').forEach((c) => gsap.from(c, { y: 50, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.formules', start: 'top 75%' } }));
      }
    }
  });

  /* -------------------------------------------------------
     Loader → intro du hero
     ------------------------------------------------------- */
  function heroIntro() {
    const h1 = $('.hero__title');
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    const chars = $$('[data-hero-split]').flatMap((l) => split(l));
    if (reduced) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero__video', { scale: 1.5, duration: 2.6, ease: 'power3.out' }, 0)
      .from(chars, { yPercent: 118, rotate: 9, duration: 1.5, stagger: 0.035 }, 0.2)
      .from('.hero__mid span', { yPercent: 50, opacity: 0, duration: 2.2 }, 0.3)
      .from('.hero__reeds', { yPercent: 70, duration: 1.8, stagger: 0.12 }, 0.35)
      .from('.hero__eyebrow, .hero__lead, .hero__ctas > *', { y: 34, opacity: 0, duration: 1.2, stagger: 0.09 }, 0.75)
      .from('.hero__foot > *', { y: 18, opacity: 0, duration: 1, stagger: 0.1 }, 1.1)
      .from('.nav', { opacity: 0, duration: 1.3 }, 0.6)
      .from('.hero__sun', { opacity: 0, scale: 0.6, duration: 2.4, ease: 'power2.out' }, 0);
    return tl;
  }

  function runLoader() {
    const loader = $('.loader');
    const finish = () => {
      document.body.classList.remove('is-loading');
      lenis && lenis.start();
      ScrollTrigger.refresh();
    };
    if (!loader || reduced) { loader && loader.remove(); finish(); heroIntro(); return; }
    const count = $('[data-count]', loader);
    const state = { p: 0 };
    let ready = false;
    const pageReady = new Promise((r) => { if (document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); });
    const videoReady = new Promise((r) => { if (heroVideo.readyState >= 3) r(); else heroVideo.addEventListener('canplay', r, { once: true }); });
    Promise.race([Promise.all([pageReady, videoReady]), new Promise((r) => setTimeout(r, 4200))]).then(() => { ready = true; });

    gsap.set('.loader__water', { y: 0, yPercent: 102 });
    const intro = gsap.timeline();
    intro.to($$('.loader__anchor circle, .loader__anchor path'), { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', stagger: 0.15 }, 0)
      .from('.loader__brand', { yPercent: 60, opacity: 0, duration: 1.1, ease: 'expo.out' }, 0.15)
      .from('.loader__tag', { opacity: 0, y: 10, duration: 0.8 }, 0.45)
      .to(state, { p: 86, duration: 1.7, ease: 'power2.out', onUpdate: () => { count.textContent = Math.round(state.p); } }, 0);

    intro.eventCallback('onComplete', function waitReady() {
      if (!ready) { setTimeout(waitReady, 120); return; }
      const out = gsap.timeline({ onComplete: () => { loader.remove(); } });
      out.to(state, { p: 100, duration: 0.45, ease: 'power1.out', onUpdate: () => { count.textContent = Math.round(state.p); } })
        .to('.loader__water', { yPercent: 0, duration: 1.05, ease: 'power3.inOut' }, '+=0.05')
        .set('.loader__inner', { opacity: 0 })
        .add(() => { finish(); heroIntro(); }, '-=0.15')
        .to(loader, { yPercent: -100, duration: 1.15, ease: 'expo.inOut' }, '-=0.1');
    });
  }

  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  runLoader();
})();
