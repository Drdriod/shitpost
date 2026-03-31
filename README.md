# Wizdivine — POST.EARN.WIN

X shitpost system wired to payout pro tips.

## Deploy to Vercel (5 minutes)

### Step 1 — Get your Anthropic API key
1. Go to https://console.anthropic.com
2. Create an account (free tier available)
3. Go to **API Keys** → create a new key
4. Copy it

### Step 2 — Push to GitHub
1. Create a new repo on GitHub
2. Upload all these files into it (drag and drop works)

### Step 3 — Deploy on Vercel
1. Go to https://vercel.com → New Project
2. Import your GitHub repo
3. Under **Environment Variables**, add:
   - Key: `ANTHROPIC_API_KEY`
   - Value: your key from Step 1
4. Click **Deploy**

That's it. Your app is live.

## Local Development

```bash
npm install
npm run dev
```

Add a `.env` file:
```
ANTHROPIC_API_KEY=your_key_here
```

## Modes
- **Original** — raw posts from trending topics
- **Quote Ammo** — one-liners to QT trending tweets
- **Reply Magnet** — bait verified accounts into responding
- **Sub Teaser** — build subscription hunger on the free timeline

## Tracker
Rate every post you fire. Track what style pays.
