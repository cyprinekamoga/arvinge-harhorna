(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const S = window.SALON;

  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const kr = (n) => n.toLocaleString("sv-SE") + " kr";
  const priceLabel = (s) => (s.from ? "från " : "") + kr(s.price);
  const durLabel = (m) => (m >= 60 ? Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "") : m + " min");
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const toMin = (t) => { const [a, b] = t.split(":").map(Number); return a * 60 + b; };
  const DAY = ["Sön", "Mån", "Tis", "Ons", "Tor", "Fre", "Lör"];
  const DAY_LONG = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];
  const MON = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

  /* ---------- demo mode: say clearly what is not real yet ---------- */
  if (S.demo) {
    document.body.classList.add("is-demo");
    const bar = document.createElement("div");
    bar.className = "demo-bar";
    bar.textContent = "Förhandsversion – bilder, Google-betyg och omdömen är exempel. Onlinebokningen är en demo och skickar inga bokningar ännu: ring 08-750 78 40 för att boka.";
    document.body.prepend(bar);
    $$("[data-g-count]").forEach((e) => e.insertAdjacentHTML("afterend", ' <span class="demo-tag">exempel</span>'));
    const rvHead = $(".reviews__head");
    if (rvHead) rvHead.insertAdjacentHTML("afterend", '<p class="demo-note">Exempelomdömen – ersätts med salongens riktiga Google-omdömen.</p>');
    const submit = $("[data-submit]");
    if (submit) submit.insertAdjacentHTML("beforebegin", '<p class="demo-note demo-note--light">Demo: förfrågan sparas bara i din webbläsare och når inte frisören ännu. Ring 08-750 78 40 för att boka på riktigt.</p>');
  }

  /* ---------- small things ---------- */
  $$("[data-year]").forEach((e) => (e.textContent = new Date().getFullYear()));
  $$("[data-g-rating]").forEach((e) => (e.textContent = S.google.rating.toLocaleString("sv-SE", { minimumFractionDigits: 1 })));
  $$("[data-g-count]").forEach((e) => (e.textContent = S.google.count));
  $$('[data-g-link="reviews"]').forEach((e) => (e.href = S.google.reviewsUrl));
  $$('[data-g-link="write"]').forEach((e) => (e.href = S.google.writeReviewUrl));

  // image placeholders: show the label so whoever swaps pictures knows what goes where
  $$("[data-ph]").forEach((el) => {
    const tag = document.createElement("span");
    tag.className = "ph__label";
    tag.textContent = el.dataset.ph;
    el.appendChild(tag);
  });

  /* ---------- open now status + today's hours ---------- */
  (function openStatus() {
    const now = new Date();
    const h = S.hours[now.getDay()];
    const el = $("[data-open-status]");
    const mins = now.getHours() * 60 + now.getMinutes();
    let open = false, txt;
    if (h && mins >= toMin(h[0]) && mins < toMin(h[1])) {
      open = true;
      txt = "Öppet nu · till " + h[1].replace(":", ".");
    } else {
      // find next opening
      for (let i = 0; i < 8; i++) {
        const d = new Date(now); d.setDate(now.getDate() + i);
        const hh = S.hours[d.getDay()];
        if (!hh) continue;
        if (i === 0 && mins >= toMin(hh[0])) continue;
        txt = "Stängt · öppnar " + (i === 0 ? "idag" : i === 1 ? "imorgon" : DAY_LONG[d.getDay()]) + " " + hh[0].replace(":", ".");
        break;
      }
    }
    if (el) { el.classList.toggle("is-open", open); $("b", el).textContent = txt; }
    $$("[data-hours] tr").forEach((tr) => {
      if (tr.dataset.daysIdx.split(",").map(Number).includes(now.getDay())) tr.classList.add("is-today");
    });
  })();

  /* ---------- nav ---------- */
  const nav = $("[data-nav]");
  const onScroll = () => {
    nav.classList.toggle("is-solid", window.scrollY > 40);
    const mbar = $("[data-mbar]");
    if (mbar) mbar.classList.toggle("is-show", window.scrollY > 600);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $("[data-burger]");
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("is-menu");
    burger.setAttribute("aria-expanded", open);
  });
  $$("[data-drawer] a").forEach((a) => a.addEventListener("click", () => { nav.classList.remove("is-menu"); burger.setAttribute("aria-expanded", false); }));

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach((el, i) => {
    el.style.setProperty("--d", (i % 4) * 70 + "ms");
    // hero content animates in straight away, the rest on scroll
    if (el.closest(".hero")) requestAnimationFrame(() => el.classList.add("is-in"));
    else io.observe(el);
  });

  /* ---------- price list ---------- */
  S.services.forEach((s) => {
    const ul = $(`[data-price-list="${s.group}"]`);
    if (!ul) return;
    const li = document.createElement("li");
    li.innerHTML = `<span class="menu__name">${s.name}<small>${durLabel(s.minutes)}</small></span><span class="menu__dots"></span><span class="menu__price">${priceLabel(s)}</span>`;
    ul.appendChild(li);
  });

  /* ---------- reviews carousel ---------- */
  (function reviews() {
    const track = $("[data-rv-track]");
    const dots = $("[data-rv-dots]");
    S.reviews.forEach((r, i) => {
      const card = document.createElement("article");
      card.className = "rv__card";
      r.stars = Math.max(0, Math.min(5, Math.round(+r.stars || 0)));
      card.innerHTML = `
        <div class="rv__top">
          <span class="rv__avatar" style="--h:${(i * 57) % 360}">${esc(r.name.charAt(0))}</span>
          <div><b>${esc(r.name)}</b><small>${esc(r.when)}</small></div>
          <svg class="rv__g" viewBox="0 0 48 48" aria-label="Google"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        </div>
        <div class="stars" aria-label="${r.stars} av 5 stjärnor">${"★".repeat(r.stars)}<span>${"★".repeat(5 - r.stars)}</span></div>
        <p>${esc(r.text)}</p>`;
      track.appendChild(card);
    });
    const cards = $$(".rv__card", track);
    const step = () => cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 20);
    const pages = () => Math.max(1, Math.round((track.scrollWidth - track.clientWidth) / step()) + 1);
    function drawDots() {
      dots.innerHTML = "";
      for (let i = 0; i < pages(); i++) {
        const b = document.createElement("button");
        b.setAttribute("aria-label", "Gå till omdöme " + (i + 1));
        b.addEventListener("click", () => track.scrollTo({ left: i * step(), behavior: "smooth" }));
        dots.appendChild(b);
      }
      syncDots();
    }
    function syncDots() {
      const i = Math.round(track.scrollLeft / step());
      $$("button", dots).forEach((d, j) => d.classList.toggle("is-on", j === i));
    }
    $("[data-rv-prev]").addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
    $("[data-rv-next]").addEventListener("click", () => {
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) track.scrollTo({ left: 0, behavior: "smooth" });
      else track.scrollBy({ left: step(), behavior: "smooth" });
    });
    track.addEventListener("scroll", () => requestAnimationFrame(syncDots), { passive: true });
    window.addEventListener("resize", drawDots);
    drawDots();
  })();

  /* =====================================================================
     BOOKING
     ===================================================================== */
  const state = { service: S.services[0], date: null, time: null, avail: null };
  const bookEl = $("[data-booking]");
  const svcPick = $("[data-svc-pick]");
  const daysEl = $("[data-days]");
  const slotsEl = $("[data-slots]");

  // bookable days
  const days = [];
  for (let i = 0; days.length < S.bookingDaysAhead && i < 60; i++) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    const h = S.hours[d.getDay()];
    const now = new Date();
    // today counts as closed once the last bookable start has passed
    const over = i === 0 && h && now.getHours() * 60 + now.getMinutes() + 30 > toMin(h[1]) - S.slotMinutes;
    days.push({ d, iso: iso(d), closed: !h || over });
  }

  // service picker
  S.services.forEach((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "svc-opt";
    b.setAttribute("role", "radio");
    b.dataset.id = s.id;
    b.innerHTML = `<b>${s.name}</b><span>${durLabel(s.minutes)} · ${priceLabel(s)}</span>`;
    b.addEventListener("click", () => selectService(s.id));
    svcPick.appendChild(b);
  });

  // day picker
  days.forEach((day, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "day";
    b.setAttribute("role", "radio");
    b.dataset.iso = day.iso;
    b.disabled = day.closed;
    b.innerHTML = `<small>${idx === 0 ? "Idag" : idx === 1 ? "Imorgon" : DAY[day.d.getDay()]}</small><b>${day.d.getDate()}</b><small>${day.closed ? "Stängt" : MON[day.d.getMonth()]}</small>`;
    b.addEventListener("click", () => selectDay(day.iso));
    daysEl.appendChild(b);
  });

  function selectService(id) {
    state.service = S.services.find((s) => s.id === id) || S.services[0];
    $$(".svc-opt", svcPick).forEach((b) => {
      const on = b.dataset.id === state.service.id;
      b.classList.toggle("is-on", on); b.setAttribute("aria-checked", on);
    });
    state.time = null;
    renderSlots();
    summary();
  }

  async function selectDay(dIso) {
    state.date = dIso; state.time = null;
    $$(".day", daysEl).forEach((b) => {
      const on = b.dataset.iso === dIso;
      b.classList.toggle("is-on", on); b.setAttribute("aria-checked", on);
      if (on) daysEl.scrollTo({ left: b.offsetLeft - daysEl.offsetLeft - daysEl.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" });
    });
    slotsEl.innerHTML = '<p class="slots__msg">Hämtar lediga tider…</p>';
    slotsEl.classList.add("is-loading");
    state.avail = await BookingAPI.getAvailability(dIso);
    slotsEl.classList.remove("is-loading");
    renderSlots();
    summary();
  }

  // a start time works if every slot the treatment covers is open & free and it ends before closing
  function slotsNeeded() { return Math.ceil(state.service.minutes / S.slotMinutes); }
  function canStart(i, list, taken) {
    for (let k = 0; k < slotsNeeded(); k++) {
      const t = list[i + k];
      if (!t || taken.has(t)) return false;
      if (k > 0 && toMin(t) - toMin(list[i + k - 1]) !== S.slotMinutes) return false;
    }
    return true;
  }

  function renderSlots() {
    if (!state.avail) return;
    const { open, booked, pending } = state.avail;
    const bookedSet = new Set(booked), pendSet = new Set(pending);
    const taken = new Set([...booked, ...pending]);
    const now = new Date();
    const isToday = state.date === iso(now);
    const nowMin = now.getHours() * 60 + now.getMinutes() + 30; // 30 min notice
    slotsEl.innerHTML = "";
    let any = false;
    open.forEach((t, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slot";
      b.textContent = t.replace(":", ".");
      b.setAttribute("role", "radio");
      const past = isToday && toMin(t) < nowMin;
      if (bookedSet.has(t)) { b.classList.add("is-booked"); b.disabled = true; b.title = "Bokad"; }
      else if (pendSet.has(t)) { b.classList.add("is-pending"); b.disabled = true; b.title = "Väntar på bekräftelse"; }
      else if (past || !canStart(i, open, taken)) { b.classList.add("is-short"); b.disabled = true; b.title = past ? "Tiden har passerat" : "För kort lucka för vald behandling"; }
      else {
        any = true;
        b.addEventListener("click", () => {
          state.time = t;
          $$(".slot", slotsEl).forEach((x) => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-checked", x === b); });
          summary();
          $("[data-form-error]").textContent = "";
        });
      }
      slotsEl.appendChild(b);
    });
    if (!any) {
      const p = document.createElement("p");
      p.className = "slots__msg slots__msg--full";
      p.textContent = "Inga lediga tider för den här behandlingen denna dag – prova en annan dag.";
      slotsEl.appendChild(p);
    }
  }

  function endTime(t) {
    const m = toMin(t) + state.service.minutes;
    return String(Math.floor(m / 60)).padStart(2, "0") + "." + String(m % 60).padStart(2, "0");
  }
  function dayLabel(dIso) {
    const d = new Date(dIso + "T12:00:00");
    return DAY_LONG[d.getDay()].replace(/^./, (c) => c.toUpperCase()) + " " + d.getDate() + " " + MON[d.getMonth()];
  }
  function summary() {
    $("[data-sum-service]").textContent = state.service.name;
    $("[data-sum-duration]").textContent = "ca " + durLabel(state.service.minutes);
    $("[data-sum-price]").textContent = priceLabel(state.service);
    $("[data-sum-day]").textContent = state.date ? dayLabel(state.date) : "Välj en dag";
    $("[data-sum-time]").textContent = state.time ? state.time.replace(":", ".") + " – " + endTime(state.time) : "Välj en tid";
    bookEl.classList.toggle("is-ready", !!state.time);
  }

  // submit
  $("[data-book-form]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const err = $("[data-form-error]");
    const name = f.name.value.trim(), phone = f.phone.value.trim();
    if (!state.date || !state.time) { err.textContent = "Välj en dag och en tid först."; slotsEl.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (name.length < 2) { err.textContent = "Fyll i ditt namn."; f.name.focus(); return; }
    if (phone.replace(/\D/g, "").length < 7) { err.textContent = "Fyll i ett giltigt telefonnummer."; f.phone.focus(); return; }
    err.textContent = "";
    const btn = $("[data-submit]");
    btn.disabled = true; btn.textContent = "Skickar…";
    const idx = state.avail.open.indexOf(state.time);
    const slots = state.avail.open.slice(idx, idx + slotsNeeded());
    await BookingAPI.createRequest({
      service: state.service.id, date: state.date, time: state.time, slots,
      name, phone, email: f.email.value.trim(), note: f.note.value.trim()
    });
    btn.disabled = false; btn.textContent = "Skicka bokningsförfrågan";
    $("[data-done-name]").textContent = name.split(" ")[0];
    $("[data-done-what]").textContent = state.service.name.toLowerCase() + ", " + dayLabel(state.date).toLowerCase() + " kl " + state.time.replace(":", ".");
    $("[data-book-done]").hidden = false;
    f.reset();
  });
  $("[data-book-again]").addEventListener("click", () => {
    $("[data-book-done]").hidden = true;
    selectDay(state.date);
  });

  // quick booking bar in hero
  const qbS = $("[data-qb-service]"), qbD = $("[data-qb-day]");
  S.services.forEach((s) => qbS.add(new Option(`${s.name} – ${priceLabel(s)}`, s.id)));
  days.filter((d) => !d.closed).slice(0, 14).forEach((d, i) => qbD.add(new Option((i === 0 && d.iso === iso(new Date()) ? "Idag, " : "") + dayLabel(d.iso), d.iso)));
  $("[data-quickbook]").addEventListener("submit", (e) => {
    e.preventDefault();
    selectService(qbS.value);
    selectDay(qbD.value);
    $("#boka").scrollIntoView({ behavior: "smooth" });
  });

  // service cards preselect
  $$("[data-book-service]").forEach((a) => a.addEventListener("click", () => selectService(a.dataset.bookService)));

  // init
  selectService(S.services[0].id);
  const firstOpen = days.find((d) => !d.closed);
  if (firstOpen) selectDay(firstOpen.iso);
})();
