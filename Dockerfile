FROM php:8.4-apache AS base

RUN docker-php-ext-install pdo_mysql

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

WORKDIR /var/www/html
COPY config/php.ini /usr/local/etc/php/conf.d/production.ini

RUN sed -i 's|DocumentRoot /var/www/html|DocumentRoot /var/www/html/public|' /etc/apache2/sites-available/000-default.conf

FROM base AS app

COPY composer.json composer.lock ./
COPY public/ ./public/
COPY src/ ./src/

RUN COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader

EXPOSE 80