# Zoho Catalyst Cloud Auth & Multi-Device Sync Setup (Free Tier)

Follow these 4 quick steps in your **Zoho Catalyst (`PreSadhanaApp`)** console to enable Email Sign-In and Multi-Device Sync across your Windows PWA, Android, and iPhone!

---

## Step 1: Create the `SadhanaUsers` Table in Data Store
1. In the left sidebar of Zoho Catalyst, open **Cloud Scale → Data Store**.
2. Click **Create a new table** and name it exactly: **`SadhanaUsers`**.
3. Add these **5 columns**:

| Column Name | Data Type | Extra Settings |
|---|---|---|
| `email` | `Var Char` | Max length `255`, **Unique**, **Search Index** |
| `displayName` | `Var Char` | Max length `120` |
| `passwordHash` | `Var Char` | Max length `255` |
| `payloadJson` | `Text` | *(stores compact Sadhana JSON)* |
| `updatedAt` | `Var Char` | Max length `64` |

4. Save the table.

---

## Step 2: Deploy the `sadhana_sync` Serverless Function
You can deploy either via **Catalyst Console UI** or **Catalyst CLI**:

### Option A: Using Catalyst CLI (Fastest — 1 minute)
```powershell
npm install -g zcatalyst-cli
cd d:\pre-work-sadhana-pwa\catalyst-backend
catalyst login
catalyst project:use
catalyst deploy --only functions:sadhana_sync
```

### Option B: Directly in Catalyst Console UI
1. In the left sidebar, click **Serverless → Functions**.
2. Click **Create Function** → **Advanced I/O** → **Node.js 20** → Name: **`sadhana_sync`**.
3. Copy the contents of `catalyst-backend/functions/sadhana_sync/index.js` and `package.json` into the function editor (or upload as a zip) and click **Save & Deploy**.

---

## Step 3: Set a Secret Key (Recommended)
1. Open your deployed `sadhana_sync` function in Catalyst Console → **Configuration → Environment Variables**.
2. Add:
   - **Key:** `SESSION_SECRET`
   - **Value:** any long random string (e.g., 32+ random characters).
3. Save.

---

## Step 4: Connect Your Nitya Sadhana PWA
1. In Catalyst Console → **Serverless → Functions → `sadhana_sync`**, copy the **Invocation URL** (it looks like `https://presadhanaapp-xxxxxxx.development.catalystserverless.in/server/sadhana_sync`).
2. Either:
   - Paste it into `CLOUD_API_URL` inside `js/config.js` (line 4) and push to GitHub so **all users** automatically get Cloud Sync, **OR**
   - Test it immediately on your device via **Settings → Cloud Sync & Multi-Device → Server URL**.
3. Click **Sign In / Create Account**, enter your email + password — your existing streaks, chants, custom mantras, and challenges will safely merge and sync across all your devices!
