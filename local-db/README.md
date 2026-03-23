# Optional: local PostgreSQL (reference only)

The app’s **default local mode** is **`USE_SUPABASE=false`** with a **JSON file** (`server/data/local-store.json` by default). **No Docker Postgres is required.**

This folder is kept for **optional** workflows:

- **`schema.sql`** — same shape as Supabase tables if you want to experiment with Postgres manually.
- **`docker-compose.yml`** — example Postgres 16 container.

To use the built-in local mode, see **README.md § 1b** (`USE_SUPABASE=false` only).
