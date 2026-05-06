# 💰 LoanBook Pro

A professional loan management web application for small lending businesses. Built with React + Supabase.

## Features
- 📊 Dashboard with portfolio overview
- 💰 Add/Edit/Delete loans with full details
- 💳 Track partial payments
- 📈 Analytics with charts
- 🔔 Overdue loan alerts
- 📥 Export to CSV
- 🔐 User authentication (login/signup)
- 📱 Mobile + Desktop responsive
- ☁️ Cloud database (data syncs across devices)

---

## 🚀 Deployment Guide (30 minutes)

### Step 1: Set up Supabase (Free Database)

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **"New Project"**, give it a name like `loanbook`, set a database password
3. Wait ~2 minutes for the project to set up
4. Go to **SQL Editor** (left sidebar)
5. Paste the entire contents of `supabase/migration.sql` and click **Run**
6. Go to **Settings → API** and copy:
   - **Project URL** (looks like `https://abc123.supabase.co`)
   - **anon public key** (long string starting with `eyJ...`)

### Step 2: Set up the Project Locally

**Prerequisites:** Install [Node.js](https://nodejs.org) (version 18+)

```bash
# 1. Open terminal in this project folder

# 2. Install dependencies
npm install

# 3. Create environment file
cp .env.example .env

# 4. Edit .env and paste your Supabase credentials:
#    VITE_SUPABASE_URL=https://your-project-id.supabase.co
#    VITE_SUPABASE_ANON_KEY=your-anon-key-here

# 5. Start the dev server
npm run dev
```

Open `http://localhost:5173` — you should see the login screen!

### Step 3: Deploy to Vercel (Free Hosting)

1. Push this project to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   # Create a repo on github.com, then:
   git remote add origin https://github.com/YOUR_USERNAME/loanbook-pro.git
   git push -u origin main
   ```

2. Go to [vercel.com](https://vercel.com) and sign up with GitHub

3. Click **"Add New → Project"** and import your GitHub repo

4. In **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key

5. Click **Deploy** — your app will be live in ~1 minute!

6. Vercel gives you a free URL like `loanbook-pro.vercel.app`

### Step 4 (Optional): Custom Domain

In Vercel → Settings → Domains, you can add a custom domain like `loans.yourbusiness.com`.

---

## 🔒 Security

- Row Level Security (RLS) is enabled — each user can only see their own data
- Passwords are hashed by Supabase Auth
- The anon key is safe to expose (it only allows authenticated operations)
- All data is encrypted in transit (HTTPS)

## 📱 Mobile Access

The app is fully responsive. Your parents can:
- Open it on their phone's browser
- Add it to home screen (works like an app)
- Use it on tablet, laptop, or desktop

## 💡 Tips

- **Backup**: Use the CSV Export feature regularly
- **Multiple users**: Each person signs up with their own email
- **Forgot password**: Supabase handles password reset emails automatically

---

## Tech Stack
- **Frontend**: React 18 + Vite
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth
- **Hosting**: Vercel
- **Cost**: Completely free (within free tiers)
