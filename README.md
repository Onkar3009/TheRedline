# TheRedline

A fashion merchandising workbench for exploring repeat purchases, finding similar garments and choosing which customers to contact.

Open index.html in a modern browser. No install, API key or server is required. Run `node --test tests.cjs` to check the ranking and retention logic.

## Two-minute walkthrough

1. Browse bestsellers and filter by garment. Select a design to see its nearest catalog alternatives.
2. Upload a centered garment photo against a light background. The browser ranks the catalog using a spatial color descriptor and produces a nearest-match caption. Images stay on your device.
3. Pick a customer to inspect their purchase history and personalized alternatives. Change days since purchase and order count to score a hypothetical customer.

## Methods and boundaries

The catalog contains original programmatically drawn garments. A seeded shopping simulator creates purchase histories. Churn means zero orders in the following 30 days. Logistic regression learns from the first 75% of simulated customers and the dashboard reports performance on the remaining customers. The purchase history preceding the snapshot drives all input features. Color and silhouette matching works best on isolated items. Captions describe the nearest catalog entry. Recommendations combine category and palette affinity with sales frequency and exclude previously purchased articles.

The retail use cases were inspired by [Fashion Retail Intelligence](https://github.com/basmalagamal/Fashion-Retail-Intelligence). TheRedline has its own implementation, data generator, catalog art and browser-based inference. H&M data, the upstream model weights and the Telegram integration are outside this edition.
