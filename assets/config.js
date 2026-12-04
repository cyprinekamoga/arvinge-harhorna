/* =====================================================================
   SALON CONFIG – all content you will want to change lives here.
   When the backend exists, only the `BookingAPI` object at the bottom
   needs to be swapped for real fetch() calls.
   ===================================================================== */

window.SALON = {
  // true = show "preview / example" notices. Set to false once real photos,
  // real Google reviews and the booking backend are in place.
  demo: true,

  name: "Ärvinge Hårhörna",
  phone: "08-750 78 40",

  /* ---- Google ----------------------------------------------------- */
  google: {
    // PLACEHOLDER – replace with the real numbers from Google Business Profile
    rating: 4.9,
    count: "120+",
    // PLACEHOLDER – paste the salon's real Google links here
    reviewsUrl: "https://www.google.com/maps/search/?api=1&query=%C3%84rvinge+H%C3%A5rh%C3%B6rna+Kronoborgsgr%C3%A4nd+16+Kista",
    writeReviewUrl: "https://www.google.com/maps/search/?api=1&query=%C3%84rvinge+H%C3%A5rh%C3%B6rna+Kronoborgsgr%C3%A4nd+16+Kista"
  },

  /* ---- Opening hours (0 = Sunday) ---------------------------------- */
  hours: {
    0: null,
    1: ["11:00", "18:00"],
    2: ["11:00", "18:00"],
    3: ["11:00", "18:00"],
    4: ["11:00", "18:00"],
    5: ["11:00", "18:00"],
    6: ["11:00", "15:00"]
  },
  slotMinutes: 30,      // booking grid granularity
  bookingDaysAhead: 21, // how far ahead customers can book

  /* ---- Services & prices -------------------------------------------
     `minutes` are PLACEHOLDER durations – ask the hairdresser.        */
  services: [
    { id: "klippning",  group: "klipp",  name: "Klippning",             price: 440,  from: false, minutes: 45 },
    { id: "barn",       group: "klipp",  name: "Barnklippning",         price: 330,  from: false, minutes: 30 },
    { id: "pensionar",  group: "klipp",  name: "Pensionärsklippning",   price: 390,  from: false, minutes: 45 },
    { id: "fargning",   group: "farg",   name: "Färgning",              price: 900,  from: true,  minutes: 90 },
    { id: "farg-klipp", group: "farg",   name: "Färgning + klippning",  price: 1200, from: true,  minutes: 120 },
    { id: "slingor",    group: "farg",   name: "Slingor",               price: 950,  from: true,  minutes: 120 },
    { id: "permanent",  group: "farg",   name: "Permanent",             price: 1200, from: true,  minutes: 120 },
    { id: "tvatt-fon",  group: "ovrigt", name: "Tvätt + fön",           price: 250,  from: true,  minutes: 30 },
    { id: "ogonbryn",   group: "ovrigt", name: "Plockning av ögonbryn", price: 200,  from: false, minutes: 15 }
  ],

  /* ---- Reviews ------------------------------------------------------
     PLACEHOLDER reviews. Replace with real Google reviews (or load them
     from the Google Places API through the backend later).            */
  reviews: [
    { name: "Sara L.",     when: "2 veckor sedan",  stars: 5, text: "Bästa frisören i Kista! Lyssnade verkligen på vad jag ville ha och resultatet blev precis som jag tänkt mig. Kommer definitivt tillbaka." },
    { name: "Mohammed A.", when: "1 månad sedan",   stars: 5, text: "Snabb, noggrann och supertrevlig. Har gått hit i flera år och blir aldrig besviken. Rimliga priser dessutom." },
    { name: "Anna K.",     when: "1 månad sedan",   stars: 5, text: "Gjorde slingor här och är så nöjd. Naturligt resultat och håret känns friskt. Mysig salong med personlig service." },
    { name: "Johan P.",    when: "2 månader sedan", stars: 5, text: "Tog med min son för barnklippning – lugnt och tålmodigt bemötande. Han ville gå tillbaka direkt!" },
    { name: "Leila R.",    when: "3 månader sedan", stars: 5, text: "Färgade håret och fick massor av komplimanger efteråt. Bra råd om vilken nyans som passade mig." },
    { name: "Birgitta S.", when: "4 månader sedan", stars: 5, text: "Som pensionär uppskattar jag både priset och bemötandet. Alltid lika trevligt att komma hit." }
  ]
};

/* =====================================================================
   BOOKING API – MOCK
   Today this fakes the backend in the browser (localStorage + a
   deterministic "already booked" pattern) so the page is fully
   clickable. Later, replace these three functions with real calls:

     getAvailability(dateISO) -> GET  /api/availability?date=YYYY-MM-DD
        returns { open: ["11:00", ...],      // times the hairdresser published as free
                  booked: ["13:00", ...],    // confirmed bookings
                  pending: ["15:30", ...] }  // requests waiting for approval
     createRequest(payload)   -> POST /api/bookings   (status: "pending")
   ===================================================================== */
window.BookingAPI = (function () {
  const KEY = "hh_pending_requests";

  function slotTimes(dateISO) {
    const d = new Date(dateISO + "T12:00:00");
    const h = SALON.hours[d.getDay()];
    if (!h) return [];
    const toMin = (t) => { const [a, b] = t.split(":").map(Number); return a * 60 + b; };
    const out = [];
    for (let m = toMin(h[0]); m < toMin(h[1]); m += SALON.slotMinutes) {
      out.push(String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
    }
    return out;
  }

  // deterministic pseudo-random so the demo looks the same on every reload
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967295;
  }

  function readPending() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }

  return {
    async getAvailability(dateISO) {
      const all = slotTimes(dateISO);
      const booked = [];
      // Fake: book whole blocks (looks like real appointments, not random holes)
      for (let i = 0; i < all.length; i++) {
        if (hash(dateISO + all[i]) < 0.22) {
          const len = 1 + Math.floor(hash(all[i] + dateISO) * 3); // 1–3 slots
          for (let j = 0; j < len && i + j < all.length; j++) booked.push(all[i + j]);
          i += len;
        }
      }
      const pending = [];
      readPending().filter((r) => r.date === dateISO).forEach((r) => r.slots.forEach((s) => pending.push(s)));
      // fake network delay so loading state is visible
      await new Promise((r) => setTimeout(r, 180));
      return { open: all, booked, pending };
    },

    async createRequest(payload) {
      await new Promise((r) => setTimeout(r, 650));
      const list = readPending();
      list.push({ ...payload, status: "pending", createdAt: new Date().toISOString() });
      localStorage.setItem(KEY, JSON.stringify(list));
      return { ok: true };
    }
  };
})();
