# Supabase Setup Guide for NurInventory

NurInventory runs right away in **Demo Mode** with rich NGN (`₦`) dummy data. Follow these steps when you are ready to connect it to a real Supabase database.

## Step 1: Create a Supabase Account & Project
1. Go to [https://supabase.com](https://supabase.com) and click **Start your project**.
2. Sign in with GitHub or Email.
3. Click **New Project**.
4. Fill in the details:
   - **Organization:** Use your default organization (or create one, e.g., `NurStore`).
   - **Name:** `nur-inventory`
   - **Database Password:** Generate a strong password and save it somewhere safe (password manager).
   - **Region:** Choose the closest region (e.g., `eu-west-1` / Ireland or `eu-central-1` / Frankfurt for low latency to Nigeria).
   - **Plan:** **Free** is great for getting started.
5. Click **Create new project** and wait ~1–2 minutes for provisioning to finish.

## Step 2: Create the Database Tables, Security Policies & Storage Bucket
1. In your Supabase dashboard sidebar, open **SQL Editor**.
2. Click **+ New query**.
3. Open [supabase/schema.sql](./supabase/schema.sql) in this project, copy **all** of its contents, paste into the SQL Editor, and click **Run** (Ctrl/Cmd + Enter).
4. Confirm you see `Success. No rows returned`.

## Step 3: Load the Rich Dummy Data (Optional)
1. In **SQL Editor**, open a new query tab.
2. Copy **all** of [supabase/seed.sql](./supabase/seed.sql), paste it in, and click **Run**.
3. Open **Table Editor** → `products` to confirm all 20 sample NGN products loaded cleanly.

## Step 4: Configure Auth (First Admin User)
1. In the Supabase dashboard, go to **Authentication → Providers → Email** and make sure Email provider is enabled.
   - *Tip for quick testing:* You can temporarily turn off **Confirm email** while setting up, or click the confirmation link sent to your inbox.
2. Go to **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:5173` (and add your deployed URL later).
   - Under **Redirect URLs**, add `http://localhost:5173/**`.
3. When you sign up your **very first user** on the NurInventory Login Page (or via **Authentication → Users → Add user**), the trigger in `schema.sql` automatically assigns them the **`admin`** role. Any subsequent user is created as `staff` (and an Admin can promote them).

## Step 5: Copy Your API Keys into `.env`
1. In the Supabase dashboard, click **Settings → API Keys** (or click the **Connect** button in the top bar).
2. Copy:
   - **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`)
   - **Publishable Key** (starts with `sb_publishable_...`) — *never copy the `secret` / `service_role` key into frontend code!*
3. In the root of this project (`NurInventory`), copy `.env.example` to a new file named `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   ```
4. Restart your dev server:
   ```bash
   npm run dev
   ```
5. The top bar badge will switch from **Demo Mode** to **Supabase Live**.

## Step 6: Verify Product Image Uploads
1. `schema.sql` automatically creates a public Storage bucket called **`product-images`** with policies allowing authenticated users to upload/replace product images.
2. You can verify it under **Storage → Buckets → product-images**.
