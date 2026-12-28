FROM python:3.12-slim
WORKDIR /srv/retail
ENV PYTHONUNBUFFERED=1 HF_HOME=/tmp/huggingface OMP_NUM_THREADS=2
COPY ["Final app/requirements.txt","/tmp/requirements.txt"]
RUN pip install --no-cache-dir torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu && pip install --no-cache-dir -r /tmp/requirements.txt
COPY ["Final app/", "./"]
COPY serve.py .
RUN useradd --create-home --uid 1000 app && chown -R app:app /srv/retail
USER app
EXPOSE 7860
CMD ["python","serve.py"]
