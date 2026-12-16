FROM php:8.4-fpm-bookworm AS backend

RUN apt-get update \
    && apt-get install -y --no-install-recommends unzip libcurl4-openssl-dev libicu-dev libonig-dev libpq-dev libzip-dev \
    && docker-php-ext-install -j"$(nproc)" bcmath curl intl mbstring opcache pcntl pdo_pgsql pgsql zip \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
WORKDIR /var/www/html
COPY composer.json composer.lock artisan ./
COPY app app
COPY bootstrap bootstrap
COPY config config
COPY database database
COPY resources/views resources/views
COPY routes routes
RUN mkdir -p bootstrap/cache storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs \
    && composer install --no-dev --no-interaction --no-progress --prefer-dist --optimize-autoloader

FROM node:24-bookworm-slim AS frontend

WORKDIR /var/www/html
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY --from=backend /var/www/html/vendor/laravel/framework/src/Illuminate/Pagination/resources/views vendor/laravel/framework/src/Illuminate/Pagination/resources/views
COPY vite.config.js tsconfig.json offline.html ./
COPY public public
COPY resources resources
RUN VITE_REVERB_APP_KEY=rapid-mind-demo npm run build

FROM backend AS cloudvea

RUN apt-get update \
    && apt-get install -y --no-install-recommends gettext-base nginx supervisor \
    && rm -rf /var/lib/apt/lists/* \
    && rm /etc/nginx/sites-enabled/default \
    && chown -R www-data:www-data bootstrap/cache storage

COPY --from=frontend /var/www/html/public public
COPY docker/cloudvea/nginx.conf.template /etc/nginx/rapid-mind.conf.template
COPY docker/cloudvea/supervisord.conf /etc/supervisor/rapid-mind.conf
COPY docker/cloudvea/php-fpm.conf /usr/local/etc/php-fpm.d/zz-rapid-mind.conf
COPY --chmod=755 docker/cloudvea/start.sh /usr/local/bin/rapid-mind-start
COPY docker/cloudvea/bootstrap-demo-db.php /opt/rapid-mind/bootstrap-demo-db.php
COPY docker/cloudvea/supabase-ca.crt /opt/rapid-mind/supabase-ca.crt

ENV APP_NAME=RAPID-MIND APP_ENV=production APP_DEBUG=false APP_LOCALE=id \
    LOG_CHANNEL=null INERTIA_DEVTOOLS_ENABLED=false DB_CONNECTION=pgsql \
    DB_SEARCH_PATH=public,extensions DB_SSLMODE=verify-full DB_SSLROOTCERT=/opt/rapid-mind/supabase-ca.crt \
    PGCONNECT_TIMEOUT=8 \
    SESSION_DRIVER=database SESSION_SECURE_COOKIE=true SESSION_ENCRYPT=true \
    CACHE_STORE=database QUEUE_CONNECTION=database BROADCAST_CONNECTION=reverb \
    REVERB_HOST=127.0.0.1 REVERB_PORT=8081 REVERB_SCHEME=http \
    REVERB_SERVER_HOST=127.0.0.1 REVERB_SERVER_PORT=8081

EXPOSE 8080
USER www-data
CMD ["rapid-mind-start"]
