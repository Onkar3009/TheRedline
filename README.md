# TheRedline

A branded adaptation of [Fashion Retail Intelligence](https://github.com/basmalagamal/Fashion-Retail-Intelligence) by its original project contributors, based on commit efbf686. The Collection and Churn screens use the original FastAPI services, catalogue ranking, CLIP embeddings, random forest and feature schema. TheRedline adds storefront branding and container deployment.

## Run

Use Python 3.12, install the packages in `Final app/requirements.txt`, and run `python serve.py` from the repository root. The app listens on port 7860. The local installation includes the runtime files. For cloud deployment the container can load `runtime.zip` from a private Hugging Face dataset named by `RETAIL_ASSETS_REPO`, with a read-only token supplied through the `HF_TOKEN` secret. The archive contains emb_clip.npy, models/random_forest_model.joblib, data/customers_sampled.csv, data/transactions_sampled.csv and data/sampled_images/. Only use the trusted model archive from the working installation. The upload search uses openai/clip-vit-base-patch32.

## Demo

Browse bestsellers and category rows, select an article to see visually similar items, and upload a photo for CLIP retrieval. In Churn, inspect the dashboard, look up a customer, or use Add Customer to enter the 45 model features and obtain a score and retention recommendations.
