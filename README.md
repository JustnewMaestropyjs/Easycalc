# Zelqio

Zelqio is the new public brand for the former EasyCalc project. The GitHub Pages URL and repository path remain unchanged for now to avoid breaking existing links.

Zelqio is a free online calculator website. The Dutch calculator pages currently cover:

- Cijfer berekenen, gewogen gemiddelde and benodigd cijfer
- Percentage, korting and BTW
- Bruto uurloon and an indicative bruto-netto estimate for tax year 2026
- Valuta omrekenen with exchange rates from Frankfurter
- Tijdsduur
- BMI, with a note that BMI for under-18s needs age and growth context

A standalone [privacy policy](./privacy.html) explains local browser storage, the exchange-rate request, hosting and the site's current no-ads/no-analytics status.

## Development notes

The calculator landing pages share `calculator-tools.css` and `calculator-tools.js`. Each public calculator page should have a unique Dutch title, meta description, canonical URL, accessible labels, validation, a reset action, a copy-result action, an example and a link back to the homepage.

See [SEO-ROADMAP.md](./SEO-ROADMAP.md) for keyword hypotheses, competitor notes, and the technical quality checklist. Search Console metrics still need to be reviewed from the connected property before ranking opportunities can be treated as measured.
