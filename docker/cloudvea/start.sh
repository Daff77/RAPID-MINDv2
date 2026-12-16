#!/bin/sh
set -eu

: "${APP_URL:?Set APP_URL in the CloudVea runtime environment}"
: "${APP_KEY:?Set APP_KEY as a CloudVea runtime secret}"
: "${JWT_SECRET:?Set JWT_SECRET as a CloudVea runtime secret}"
: "${REVERB_APP_SECRET:?Set REVERB_APP_SECRET as a CloudVea runtime secret}"
: "${DB_URL:?Set DB_URL to the dedicated PostgreSQL/PostGIS database}"

PORT=${PORT:-8080}
case "$PORT" in
    *[!0-9]*) printf '%s\n' 'PORT must be numeric.' >&2; exit 1 ;;
esac
export PORT

# Match the public WebSocket identifier compiled into the frontend image.
export REVERB_APP_ID=rapid-mind-demo REVERB_APP_KEY=rapid-mind-demo

if [ -n "${RAPID_MIND_BOOTSTRAP_DB_USER:-}" ]; then
    php /opt/rapid-mind/bootstrap-demo-db.php
fi

envsubst '${PORT}' < /etc/nginx/rapid-mind.conf.template > /tmp/rapid-mind-nginx.conf
nginx -t -c /tmp/rapid-mind-nginx.conf
exec supervisord -c /etc/supervisor/rapid-mind.conf
