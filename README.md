# Ärvinge Hårhörna – landing page

Open `index.html` in a browser, or run a local server:

```
python -m http.server 5510 --directory site
```

## Files
| File | What it is |
|---|---|
| `index.html` | The page (Swedish). All sections: hero + quick booking, why us, services, price list, booking, gallery, Google reviews, about, opening hours + map, CTA, footer. |
| `assets/config.js` | **Everything you will edit**: prices, durations, opening hours, Google rating/links, reviews, and the mock booking API. |
| `assets/app.js` | Page behaviour (booking widget, reviews carousel, "open now" status, menus). |
| `assets/styles.css` | Design (ink / cream / sand, Fraunces + Manrope). |

## Before going live – placeholders to replace
1. **Pictures** – every grey/brown box with a dashed label "Bild · …" is a placeholder. Replace the `<div class="ph" data-ph="…">` with
   `<img src="images/whatever.jpg" alt="…" style="width:100%;height:100%;object-fit:cover">` (keep the outer element's classes).
2. **Google reviews** – the six reviews, the 4,9 rating and "120+" in `config.js` are **made up for the demo**. They must be replaced with real reviews (copy them in, or load them from the Google Places API via the backend) before anyone outside sees the page.
3. **Google links** – put the salon's real "read reviews" and "write a review" links in `config.js → google`.
4. **Treatment durations** (`minutes` in `config.js`) are guesses – check them with the hairdresser.
5. "15 år i Kista", "Sedan 2011" come from the old site's © 2011 – confirm.

## Booking – how it works now and what the backend needs
Right now the booking is a **front-end demo**: booked times are faked, and requests are only saved in the visitor's own browser (localStorage). Nothing reaches the hairdresser yet.

The page already talks to one object, `BookingAPI` in `config.js`. To connect a real backend, replace its two functions:

- `getAvailability(date)` → `{ open: [...], booked: [...], pending: [...] }`
  - `open` = times the hairdresser has published as free
  - `booked` = approved bookings (shown struck through)
  - `pending` = requests waiting for approval (shown in amber)
- `createRequest(payload)` → saves a request with status `pending`.

Planned admin side (next step): the hairdresser logs in, publishes free times per day, sees incoming requests and taps **Approve / Decline**; approved ones become `booked`, and the customer gets a confirmation (SMS/e-mail).
