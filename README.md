# Zen Cabs website — local development

## Run in VS Code

1. Open this project folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Run:
   ```bash
   npm install
   npm run dev
   ```
4. Open the localhost URL printed by Vite (usually `http://localhost:5173/`).

The public website works without Supabase credentials.

### Optional: enable Supabase admin/database features
Copy `.env.local.example` to `.env.local` and enter your real values:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Then restart `npm run dev`.


## Local admin login (no Supabase required)

Open `http://localhost:5173/#/admin` after starting the app.

- Email: `admin@zencabs.com`
- Password: `admin123`

Without Supabase configured, the admin bookings dashboard uses browser localStorage for development.
