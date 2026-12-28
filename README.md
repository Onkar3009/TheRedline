# TheRedline
A browser-based retail collection and customer retention workspace. The Collection features 50 H&M articles, ranked within this sample by the upstream sales counts. Product metadata, sales counts and the photographed query items come from basmalagamal/Fashion-Retail-Intelligence (commit efbf686, Computer_vision.ipynb). The 50 query IDs were recovered using the original notebook seed and the ordering in ids_resnet.csv.

Upload search compares downsampled RGB images. Item recommendations also consider product category. The churn view estimates 30-day inactivity using logistic regression fitted to deterministic simulated purchase histories. New customer profiles are stored in the current browser.

Serve this directory with Python's http.server or another static host. Run node --test tests.cjs for the model checks.
