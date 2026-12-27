FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends libonig-dev libsqlite3-dev libxml2-dev unzip \
        libpng-dev libjpeg62-turbo-dev libwebp-dev \
    && docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" gd exif fileinfo pdo_mysql mbstring pdo_sqlite dom xml xmlwriter \
    && printf 'upload_max_filesize=6M\npost_max_size=55M\nmemory_limit=256M\ndisplay_errors=0\nlog_errors=1\nexpose_php=Off\n' > /usr/local/etc/php/conf.d/zz-media.ini \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

ENV APACHE_DOCUMENT_ROOT=/var/www/backend/public
COPY apache/backend.conf /etc/apache2/conf-available/backend.conf
RUN sed -ri -e "s!/var/www/html!${APACHE_DOCUMENT_ROOT}!g" /etc/apache2/sites-available/*.conf \
    && a2enconf backend

WORKDIR /var/www/backend
COPY composer.json composer.lock ./
RUN composer install --no-interaction --prefer-dist --no-scripts --no-progress
COPY . .
RUN composer dump-autoload --optimize --no-scripts \
    && mkdir -p storage/logs \
    && chown -R www-data:www-data storage

EXPOSE 80
CMD ["apache2-foreground"]
