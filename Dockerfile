FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# nginx + stream module for HTTPS->HTTP redirect on same port
RUN apt-get update && \
    apt-get install -y --no-install-recommends nginx libnginx-mod-stream openssl && \
    openssl req -x509 -newkey rsa:2048 -keyout /etc/nginx/cert.key -out /etc/nginx/cert.pem \
      -days 3650 -nodes -subj "/CN=localhost" && \
    rm -rf /var/lib/apt/lists/*

COPY . .

RUN mkdir -p /app/data/uploads /app/data/signatures && \
    cp nginx.conf /etc/nginx/nginx.conf

EXPOSE 5000

CMD ["sh", "-c", "gunicorn --bind 127.0.0.1:8000 --timeout 60 --preload --workers 2 app:app & exec nginx -g 'daemon off;'"]
