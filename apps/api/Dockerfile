FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

RUN addgroup --system neonveil && adduser --system --ingroup neonveil neonveil

COPY requirements.txt ./requirements.txt
RUN pip install --upgrade pip && pip install -r requirements.txt

COPY alembic.ini ./alembic.ini
COPY alembic ./alembic
COPY app ./app
COPY start.sh ./start.sh

RUN chmod +x ./start.sh && chown -R neonveil:neonveil /app
USER neonveil

EXPOSE 8000

CMD ["./start.sh"]
