# Fitness World — Website Demo

Static site (HTML, CSS, JS). GSAP, ScrollTrigger and Lenis are bundled in `vendor/`; fonts are self-hosted in `fonts/`. No build step.

Preview: `python3 -m http.server` inside this folder, then open http://localhost:8000

## Before showing / launching: replace these

| What | Where |
|---|---|
| WhatsApp number, phone, email, hours | `js/config.js` |
| **Verified Google Maps embed URL** | `js/config.js` → `mapEmbedUrl` |
| Directions link (optional) | `js/config.js` → `directionsUrl` |
| Social links (hidden until filled) | `js/config.js` → `social` |
| Verified customer reviews | `js/config.js` → `reviews` |
| Photos | Replace the `assets/img/*.svg` demo images with real Fitness World photos (JPG/WebP, update the `src` + `alt` in `index.html`) |
| Domain | `<link rel="canonical">`, `og:image`, `robots.txt`, `sitemap.xml` (currently `example.com`) |

## Honesty rules built in
- No prices, hours, trainers, facilities or reviews are invented. Facility/program cards are tagged "Owner to confirm".
- WhatsApp buttons and the enquiry form tell the visitor clearly if no number is configured; nothing pretends to be sent.
- The floating WhatsApp chat button is always available on mobile; set `whatsappNumber` in `js/config.js` to connect it to the gym.
- Only the client-supplied 4.0 Google rating is shown (no review count).
- Demo images are labelled as placeholders.
