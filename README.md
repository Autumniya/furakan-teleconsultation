# Furakan website

The public site of Furakan, at https://furakan.donniya.in, served by
Cloudflare Pages from this repository. There is no build step: the files
are served as they are.

| Path | What it is |
| --- | --- |
| `/` | Home page, terms, privacy, data deletion (`*.html`, `css/site.css`, `js/site.js`) |
| `/app/` | Web app for patients: doctors, places, exams, health announcements, emergency numbers |
| `/pro/` | Web app for doctors (Furakan Dr): announcements, replacements, messages from patients |
| `/dr/…`, `/annonce/…`, `/structures`, `/publier`, `/paiement/…` | Pages made by the Furakan server, passed through by `functions/_middleware.js` |
| `/thankyou.html` | Where a payment page sends the payer back |

## Cloudflare variables

Set both for Production (and for Preview to test a branch), then redeploy.

- `FURAKAN_SERVER`: the address of the Furakan server. It never reaches a browser.
- `FURAKAN_APP_KEY` (secret): the key the apps send to the server.

When a page says "Code 1", a variable is missing; "Code 2", the address is
wrong; "Code 3", the server could not be reached.

## Tests

    node tests/middleware.test.mjs
    node tests/app-api.test.mjs
    node tests/pro-api.test.mjs
