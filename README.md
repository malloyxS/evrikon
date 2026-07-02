# Эврикон — личный кабинет

## Быстрый старт (SQLite)

```bash
cd evrikon
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
cd backend
python manage.py migrate
python manage.py seed_data   # повторите после смены обложек курсов в seed_data
python manage.py runserver
```

**Откройте в браузере:** http://127.0.0.1:8000/  
(или дважды кликните `start.bat` в корне проекта)

> Не открывайте файлы из папки `html` напрямую — стили и картинки работают только через сервер.

Личный кабинет: http://127.0.0.1:8000/auth/login.html

**Роли:**
- Ученик — курсы, материалы, ДЗ, тесты, расписание, запись на курсы из каталога
- Преподаватель — проверка ДЗ, текстовых ответов в тестах, обзор курсов (`/teacher/index.html`)
- Админ — ученики, преподаватели, редактор курсов, проверка ДЗ и тестов (`/admin/index.html`)
- Сброс пароля по email (в dev письмо в консоли сервера + ссылка в ответе API)
- Админ сайта — преподаватели, ученики, подписки, проверка ДЗ (`/admin/index.html`)

**Аккаунты:**
- Ученик: `student@evrikon.ru` / `demo123`
- **Администратор сайта:** логин `admin` / пароль `32218244`

Создать/обновить админа: `python manage.py ensure_main_admin`

Админ-панель на сайте: http://127.0.0.1:8000/admin/index.html — регистрация преподавателей, проверка ДЗ.

Django Admin: http://127.0.0.1:8000/django-admin/ (создайте суперпользователя: `python manage.py createsuperuser`)

## PostgreSQL

```bash
docker compose up -d
```

Создайте `.env`:

```
DATABASE_URL=postgres://evrikon:evrikon@localhost:5432/evrikon
```

Затем `migrate` и `seed_data` как выше.

## Структура

- `backend/` — Django + DRF API (`/api/`)
- `html/`, `css/`, `js/` — фронтенд ЛК
- `media/` — загруженные файлы (ДЗ, материалы)

API использует токен в `localStorage` (`evrikon_token`).
