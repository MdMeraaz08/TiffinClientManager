# Tiffin Centre Manager

A comprehensive, single-page web application for managing a tiffin (meal delivery) service. Built with vanilla HTML, CSS, and JavaScript with Supabase integration for data persistence.

## Features

- **Client Management**: Add, edit, and delete clients with two types:
  - **Monthly Basis**: Fixed monthly subscription with absence tracking
  - **Daily Basis**: Pay-per-tiffin with transaction recording

- **Two Tiffin Plans**:
  - **1-time**: One tiffin per day
  - **2-time**: Two tiffins per day

- **Pricing**: Default prices with per-client override capability

- **Absence Tracking**: Mark single or multiple absence days for monthly clients

- **Transaction Recording**: Record daily tiffin deliveries with timestamps

- **Comprehensive History**: View client transaction and absence history with date filtering

- **Monthly Invoices**: Generate printable invoices with calculations

- **Quick Stats**: Dashboard showing today's served count and expected monthly revenue

- **Search & Filter**: Find clients quickly by name or type

- **CSV Export**: Export client lists and individual client history

- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Files

- `index.html` - Main HTML structure
- `style.css` - Responsive styling
- `script.js` - Application logic with Supabase integration
- `README.md` - This file

## Getting Started (Local Mode)

The app works out-of-the-box with sample data:

1. Open `index.html` in a web browser
2. The app loads with 4 sample clients (2 monthly, 2 daily)
3. Test all features locally without any database

## Setting Up Supabase

To enable persistent data storage and real-time updates:

### Step 1: Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign up/login
2. Click **"New Project"**
3. Enter project details and wait for setup to complete

### Step 2: Run Database Migrations

1. In your Supabase dashboard, go to **SQL Editor**
2. Copy and paste the following SQL to create tables:

```sql
-- clients table
CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL,            -- 'monthly' or 'daily'
  sub_type text NOT NULL,        -- '2-time' or '1-time'
  price_per_tiffin numeric,      -- per-tiffin price override (nullable)
  notes text,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- transactions table (daily tiffin records)
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  date date NOT NULL,            -- YYYY-MM-DD for easier month queries
  time timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  qty int NOT NULL DEFAULT 1,    -- 1 or 2
  price_per_tiffin numeric NOT NULL,
  total numeric NOT NULL,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- absences table (for monthly clients)
CREATE TABLE IF NOT EXISTS public.absences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  date date NOT NULL,
  reason text,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- optional pricing table for default prices by sub_type
CREATE TABLE IF NOT EXISTS public.pricing (
  id text PRIMARY KEY, -- use '1-time' and '2-time'
  price numeric NOT NULL
);

-- Insert default pricing
INSERT INTO public.pricing (id, price) VALUES ('1-time', 50), ('2-time', 90)
ON CONFLICT (id) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_transactions_client_date ON public.transactions (client_id, date);
CREATE INDEX IF NOT EXISTS idx_absences_client_date ON public.absences (client_id, date);
```

3. Click **"Run"** to execute the SQL

### Step 3: Enable Row Level Security (RLS)

For development, you can use permissive policies. Run this SQL:

```sql
-- Enable RLS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.absences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing ENABLE ROW LEVEL SECURITY;

-- Allow anonymous read/write for development
-- WARNING: For production, implement proper authentication-based policies!

CREATE POLICY "public_read_clients" ON public.clients FOR SELECT USING (true);
CREATE POLICY "public_write_clients" ON public.clients FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_clients" ON public.clients FOR UPDATE USING (true);
CREATE POLICY "public_delete_clients" ON public.clients FOR DELETE USING (true);

CREATE POLICY "public_read_transactions" ON public.transactions FOR SELECT USING (true);
CREATE POLICY "public_write_transactions" ON public.transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_transactions" ON public.transactions FOR UPDATE USING (true);
CREATE POLICY "public_delete_transactions" ON public.transactions FOR DELETE USING (true);

CREATE POLICY "public_read_absences" ON public.absences FOR SELECT USING (true);
CREATE POLICY "public_write_absences" ON public.absences FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_absences" ON public.absences FOR UPDATE USING (true);
CREATE POLICY "public_delete_absences" ON public.absences FOR DELETE USING (true);

CREATE POLICY "public_read_pricing" ON public.pricing FOR SELECT USING (true);
```

**IMPORTANT**: These permissive policies are for development only. For production:
- Implement proper authentication using Supabase Auth
- Restrict write operations to authenticated admin users only
- Example production policy:
  ```sql
  CREATE POLICY "admins_write" ON public.clients
  FOR INSERT, UPDATE, DELETE
  USING (auth.role() = 'authenticated');
  ```

### Step 4: Enable Realtime (Optional)

Realtime is enabled by default in Supabase. To verify:

1. Go to **Database** → **Replication**
2. Make sure `clients`, `transactions`, and `absences` tables have replication enabled
3. This allows the app to update automatically when data changes

### Step 5: Get API Credentials

1. In Supabase dashboard, go to **Settings** → **API**
2. Copy your **Project URL** (looks like: `https://xxxxx.supabase.co`)
3. Copy your **anon/public** key (long string starting with `eyJ...`)

### Step 6: Configure the App

1. Open `index.html` in a text editor
2. Find line 173 and **uncomment** the Supabase CDN script:
   ```html
   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js/dist/umd/supabase.min.js"></script>
   ```

3. Open `script.js` in a text editor
4. At the top of the file, find these lines:
   ```javascript
   const USE_SUPABASE = false;

   const SUPABASE_URL = '/* paste your Supabase project URL here */';
   const SUPABASE_ANON_KEY = '/* paste your Supabase anon/public key here */';
   ```

5. Change `USE_SUPABASE` to `true`:
   ```javascript
   const USE_SUPABASE = true;
   ```

6. Paste your credentials:
   ```javascript
   const SUPABASE_URL = 'https://xxxxx.supabase.co';
   const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
   ```

7. Save both files

### Step 7: Test the App

1. Open `index.html` in a web browser
2. The app should now connect to Supabase
3. Check the browser console (F12) - you should see "Supabase initialized successfully"
4. Add a test client and verify it appears in your Supabase dashboard

## Supabase Function Reference

The app uses these functions to interact with Supabase:

### `initSupabase()`
Initializes the Supabase client and loads data.

```javascript
// Example usage in script.js (already implemented)
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

### `addClient(clientObj)`
Creates a new client record.

```javascript
// Example Supabase query
const { data, error } = await supabase
  .from('clients')
  .insert([{
    name: 'John Doe',
    type: 'monthly',
    sub_type: '2-time',
    price_per_tiffin: null,
    notes: ''
  }])
  .select();
```

### `updateClient(clientId, updates)`
Updates an existing client.

```javascript
// Example Supabase query
const { data, error } = await supabase
  .from('clients')
  .update({ name: 'Jane Doe', notes: 'Updated notes' })
  .eq('id', clientId)
  .select();
```

### `deleteClient(clientId, options)`
Deletes a client and optionally their history.

```javascript
// Example: Delete client and all history
await supabase.from('transactions').delete().eq('client_id', clientId);
await supabase.from('absences').delete().eq('client_id', clientId);
await supabase.from('clients').delete().eq('id', clientId);
```

### `markAbsence(clientId, dateOrDates, reason)`
Records absence(s) for a monthly client.

```javascript
// Example: Mark multiple absences
const { data, error } = await supabase
  .from('absences')
  .insert([
    { client_id: clientId, date: '2025-11-20', reason: 'Holiday' },
    { client_id: clientId, date: '2025-11-21', reason: 'Holiday' }
  ])
  .select();
```

### `recordDailyTiffin(clientId, qty)`
Records a tiffin transaction for a daily client.

```javascript
// Example: Record today's tiffin
const { data, error } = await supabase
  .from('transactions')
  .insert([{
    client_id: clientId,
    date: '2025-11-17',
    time: new Date().toISOString(),
    qty: 2,
    price_per_tiffin: 90,
    total: 180
  }])
  .select();
```

### `getMonthlyTotals(year, month)`
Calculates revenue and statistics for a given month.

```javascript
// Example: Get November 2025 data
const { data: transactions } = await supabase
  .from('transactions')
  .select('*')
  .gte('date', '2025-11-01')
  .lte('date', '2025-11-30');

const { data: absences } = await supabase
  .from('absences')
  .select('*')
  .gte('date', '2025-11-01')
  .lte('date', '2025-11-30');
```

### `getClientHistory(clientId, fromDate, toDate)`
Retrieves transactions and absences for a specific client.

```javascript
// Example: Get last 30 days
const { data: transactions } = await supabase
  .from('transactions')
  .select('*')
  .eq('client_id', clientId)
  .gte('date', '2025-10-18')
  .lte('date', '2025-11-17')
  .order('date', { ascending: false });
```

### `clearClientHistory(clientId)`
Permanently deletes all history for a client.

```javascript
// Example: Clear all data
await supabase.from('transactions').delete().eq('client_id', clientId);
await supabase.from('absences').delete().eq('client_id', clientId);
```

### `setupRealtimeListeners()`
Sets up live data synchronization.

```javascript
// Example: Listen to client changes
supabase
  .channel('clients_channel')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'clients'
  }, (payload) => {
    console.log('Change detected:', payload);
    // Refresh UI
  })
  .subscribe();
```

## Data Model

### Tables

#### `clients`
Stores client information.
- `id` (uuid): Primary key
- `name` (text): Client name
- `type` (text): 'monthly' or 'daily'
- `sub_type` (text): '1-time' or '2-time'
- `price_per_tiffin` (numeric): Optional price override
- `notes` (text): Additional notes
- `created_at` (timestamptz): Creation timestamp

#### `transactions`
Records tiffin deliveries (mainly for daily clients).
- `id` (uuid): Primary key
- `client_id` (uuid): Foreign key to clients
- `date` (date): Delivery date (YYYY-MM-DD)
- `time` (timestamptz): Delivery timestamp
- `qty` (int): Number of tiffins (1 or 2)
- `price_per_tiffin` (numeric): Price at time of transaction
- `total` (numeric): Total amount
- `created_at` (timestamptz): Creation timestamp

#### `absences`
Tracks absence days for monthly clients.
- `id` (uuid): Primary key
- `client_id` (uuid): Foreign key to clients
- `date` (date): Absence date
- `reason` (text): Reason for absence
- `created_at` (timestamptz): Creation timestamp

#### `pricing`
Stores default pricing for tiffin plans.
- `id` (text): Plan name ('1-time' or '2-time')
- `price` (numeric): Default price

## Usage Guide

### Adding a Client

1. Click **"+ Add Client"** button
2. Fill in client details:
   - Name
   - Type (Monthly or Daily)
   - Plan (1-time or 2-time)
   - Optional price override
   - Optional notes
3. Click **"Save Client"**

### Managing Monthly Clients

**Mark Absence:**
1. Find the client in the list
2. Click **"Mark Absence"**
3. Select date (or date range)
4. Add optional reason
5. Click **"Mark Absence"**

### Managing Daily Clients

**Record Tiffin:**
1. Find the client in the list
2. Click **"Record Tiffin"**
3. Transaction is recorded with timestamp

### Viewing History

1. Click **"History"** on any client
2. View all transactions and absences
3. Use date filters to narrow results
4. Click **"Export CSV"** to download
5. Click **"Clear History"** to permanently delete (requires confirmation)

### Generating Invoices

1. Select month using the month picker in toolbar
2. Click **"Invoice"** on any client
3. Review calculated totals
4. Click **"Print"** to print or save as PDF

### Searching and Filtering

- Use the search box to find clients by name
- Use the filter dropdown to show only Monthly or Daily clients
- Click **"Export CSV"** to download filtered list

### Today's Activity

- Click **"Today's Activity"** to see:
  - All tiffins served today
  - All absences marked for today
  - Today's revenue

## CSV Export Features

The app can export:
1. **Filtered client list**: All visible clients based on current search/filter
2. **Individual client history**: Complete transaction and absence history
3. File naming: `clients.csv` or `[ClientName]_history.csv`

## Troubleshooting

### "Supabase library not loaded" Error

**Solution**: Uncomment the Supabase CDN script in `index.html`:
```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js/dist/umd/supabase.min.js"></script>
```

### "Error connecting to database"

**Check:**
1. Is `USE_SUPABASE` set to `true`?
2. Are SUPABASE_URL and SUPABASE_ANON_KEY correct?
3. Open browser console (F12) and check for error messages
4. Verify your Supabase project is active

### RLS Policy Errors (403 Forbidden)

**Solution**: Make sure you ran the RLS policies from Step 3. Check in Supabase:
1. Go to **Authentication** → **Policies**
2. Verify policies exist for all tables
3. Temporarily use permissive policies for testing

### Data Not Syncing in Real-time

**Check:**
1. Is Realtime enabled for your tables? (Database → Replication)
2. Are you on the Supabase Free tier? (Has limitations)
3. Check browser console for subscription errors

### CORS or Network Errors

**Solution**: This usually means:
1. Incorrect SUPABASE_URL (must include `https://`)
2. Project paused due to inactivity (check Supabase dashboard)
3. Network firewall blocking Supabase

## Security Considerations

### Development vs Production

**Current Setup (Development)**:
- Uses anon key in client-side code
- Permissive RLS policies allow all operations
- Suitable for testing and personal use

**For Production**:
1. **Implement Authentication**:
   ```javascript
   // Add this to script.js after initSupabase()
   const { data: { user } } = await supabase.auth.getUser();
   if (!user) {
     // Redirect to login
   }
   ```

2. **Secure RLS Policies**:
   ```sql
   -- Only authenticated users can write
   CREATE POLICY "auth_write_clients" ON public.clients
   FOR ALL
   USING (auth.role() = 'authenticated');
   ```

3. **Use Service Role Key** for sensitive operations:
   - Never expose service role key in client code
   - Use Supabase Edge Functions for admin operations

### Protecting Against Data Loss

1. **Regular Backups**: Supabase provides automatic backups on paid plans
2. **Test Delete Operations**: Always test with non-critical data first
3. **Confirmation Dialogs**: App includes multiple confirmations for destructive actions

## Deploying the App

### Option 1: Netlify

1. Create account at [netlify.com](https://netlify.com)
2. Drag and drop your project folder
3. Site is live instantly

### Option 2: Vercel

1. Install Vercel CLI: `npm install -g vercel`
2. Run `vercel` in project directory
3. Follow prompts

### Option 3: Supabase Storage

1. In Supabase dashboard, go to **Storage**
2. Create a public bucket
3. Upload your HTML, CSS, and JS files
4. Access via public URL

### Option 4: GitHub Pages

1. Create GitHub repository
2. Push your files
3. Go to Settings → Pages
4. Select branch and save
5. Site live at `https://yourusername.github.io/repo-name`

## Advanced: Adding Authentication

To restrict access to authenticated users only:

1. **Enable Email Auth** in Supabase:
   - Go to Authentication → Settings
   - Enable Email provider

2. **Create login page** (`login.html`):
   ```html
   <form id="loginForm">
     <input type="email" id="email" required>
     <input type="password" id="password" required>
     <button type="submit">Login</button>
   </form>
   <script>
     const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

     document.getElementById('loginForm').addEventListener('submit', async (e) => {
       e.preventDefault();
       const { data, error } = await supabase.auth.signInWithPassword({
         email: document.getElementById('email').value,
         password: document.getElementById('password').value
       });

       if (error) {
         alert('Login failed: ' + error.message);
       } else {
         window.location.href = 'index.html';
       }
     });
   </script>
   ```

3. **Protect main page** (add to `script.js`):
   ```javascript
   async function checkAuth() {
     const { data: { user } } = await supabase.auth.getUser();
     if (!user) {
       window.location.href = 'login.html';
     }
   }

   // Call on page load
   if (USE_SUPABASE) {
     checkAuth();
   }
   ```

4. **Update RLS policies** to require authentication (see Security Considerations)

## License

This project is provided as-is for personal and commercial use.

## Support

For issues with:
- **Supabase**: Check [Supabase Docs](https://supabase.com/docs) or [Discord](https://discord.supabase.com)
- **The App**: Review code comments and this README

## Credits

Built with vanilla JavaScript, no frameworks required. Uses:
- [Supabase](https://supabase.com) for backend and database
- Modern CSS with CSS Grid and Flexbox
- Native browser APIs for CSV export and local storage
