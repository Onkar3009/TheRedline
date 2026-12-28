"""Start from local assets or an explicitly configured private Hub dataset."""
import os
from pathlib import Path
from zipfile import ZipFile
import uvicorn

ROOT = Path(__file__).resolve().parent
if (ROOT / 'Final app').is_dir():
    ROOT = ROOT / 'Final app'
os.chdir(ROOT)
required = ['emb_clip.npy', 'models/random_forest_model.joblib', 'data/customers_sampled.csv',
            'data/transactions_sampled.csv', 'data/sampled_images/0667999002.jpg']
if not all(Path(p).is_file() for p in required):
    from huggingface_hub import hf_hub_download
    repo = os.environ['RETAIL_ASSETS_REPO']
    archive = hf_hub_download(repo_id=repo, repo_type='dataset', filename='runtime.zip',
                              token=os.getenv('HF_TOKEN'))
    with ZipFile(archive) as z:
        for entry in z.infolist():
            target = (ROOT / entry.filename).resolve()
            if not target.is_relative_to(ROOT):
                raise ValueError('Invalid archive path')
        z.extractall(ROOT)
if not all(Path(p).is_file() for p in required):
    raise RuntimeError('The runtime archive is incomplete')
import sys
sys.path.insert(0, str(ROOT))
uvicorn.run('app.main:app', host='0.0.0.0', port=int(os.getenv('PORT', '7860')))
