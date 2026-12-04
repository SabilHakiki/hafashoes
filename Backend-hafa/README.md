# HafaShoes Backend (Laravel 12 REST API)

Backend API untuk HafaShoes, mengikuti arsitektur DummyBlog:
Laravel + Sanctum + SQLite (default) + resource/controller API.

## Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

API berjalan di `http://127.0.0.1:8000/api`.
Frontend React berjalan di `http://localhost:5173`.

## Akun demo

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@hafashoes.test | password |
| User | user@hafashoes.test | password |
| Kurir | kurir@hafashoes.test | password |

## Endpoint MVP

- `POST /api/login`, `POST /api/register`
- `GET /api/public/products`, `GET /api/public/products/{slug}`
- `GET /api/public/categories`
- `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/{id}`, `DELETE /api/cart/{id}`
- `GET /api/orders`, `POST /api/orders`, `GET /api/orders/{id}`
- Admin: `/api/admin/products`, `/api/admin/categories`, `/api/admin/orders`, `/api/dashboard`
