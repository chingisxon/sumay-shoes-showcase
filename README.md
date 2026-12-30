# Sumay Shoes — Public UI Edition

A standalone, local-only source edition derived from the V0.10 storefront interface: four distinct themes, Uzbek and Russian UI, category and size/color selection, gallery, cart, favorites, demo orders/reviews, local administrator catalog/group/banner editing and local audio/animation preferences.

## Interface preview

![Sumay Shoes standalone UI preview](Sumay_Public_UI_Preview.png)

Actual browser screenshots of the local synthetic storefront interface; no live store connection or personal data. The 66-file source archive was verified at baseline commit [9c667e9](https://github.com/chingisxon/sumay-shoes-showcase/commit/9c667e9b928a3818bd8d99dce671575e3c26a51e). This preview and README section are documentary additions only.

## Run

Requires Node.js 24+ (no dependencies to install).

```bash
node server.mjs
```

Open `http://127.0.0.1:8765` in a browser. The server binds only to loopback. Set `PORT` to another unused local port if needed. From Profile, select **Demo customer** or **Demo administrator**. These are UI simulations, not secure authentication. Data is in browser memory; reload resets the catalog, orders and admin edits. Only display preferences persist on your device.

## Safety and scope

- No production host, bot, backend, database connection, customer record, account credential, merchant contact, telemetry, external sharing, payment, notification or live authentication.
- All 35 products and numbers are invented. Illustrations are newly created, intentionally non-photographic, and the audio cues are newly generated non-musical effects. No original merchant photos/logo, private records or stock data are included.
- Checkout never stores real names or addresses, and does not create a real order. Photo uploads, support messaging, customer tracking, private merchant verification and live account integration are intentionally excluded.
- Admin mode edits only fictional in-memory data. It is not suitable for running a live store.

The visual source is attributed to the original Sumay Shoes V0.10 storefront project; this public edition is intentionally distinct from the actual application. Publishing this source for viewing does not add a software license or grant rights to use the original store's brand or commercial materials.

## Tests

`node --test tests/demo.test.mjs` exercises the local synthetic catalog, stock and orders, role simulation and admin category operations. No network is required.

