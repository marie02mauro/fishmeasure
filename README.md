# FishMeasure — RI DEM Albie & Bonito Volunteer Survey Tool

AI-powered fish length estimation using a credit card as a scale reference.

## Deployment to Vercel (Step-by-Step)

### Prerequisites
- GitHub account (free): https://github.com
- Vercel account (free): https://vercel.com
- Anthropic API key: https://console.anthropic.com

### Step 1 — Upload to GitHub
1. Go to https://github.com and sign in
2. Click the "+" icon → "New repository"
3. Name it `fishmeasure`, set to Public, click "Create repository"
4. Upload all files in this folder to the repository

### Step 2 — Deploy on Vercel
1. Go to https://vercel.com and sign in with GitHub
2. Click "Add New Project"
3. Select your `fishmeasure` repository
4. Leave all settings as default
5. Click "Deploy"

### Step 3 — Add your API Key
1. In your Vercel project dashboard, go to Settings → Environment Variables
2. Add a new variable:
   - Name: `ANTHROPIC_API_KEY`
   - Value: your key from https://console.anthropic.com
3. Click Save, then go to Deployments → Redeploy

### Your app is live!
Vercel gives you a URL like `https://fishmeasure.vercel.app` — share this with volunteers.

## How It Works
1. Volunteer uploads a photo of their catch with a credit card on the fish
2. The app sends the image to Claude's vision AI via a secure server-side API call
3. Claude identifies the credit card (85.6mm × 54mm) and uses it to calibrate scale
4. Fork length is estimated in cm with a confidence score
5. Results export to CSV for research data pipeline

## File Structure
```
fishmeasure/
├── src/app/
│   ├── layout.js          # App shell
│   ├── page.js            # Main UI
│   ├── page.module.css    # Styles
│   ├── globals.css        # Global styles
│   └── api/analyze/
│       └── route.js       # Secure API route (API key lives here)
├── package.json
└── next.config.js
```

## Photography Guidelines for Volunteers
- Place a credit/loyalty card flat on the fish
- Shoot straight down (overhead angle)
- Keep the entire fish and card in frame
- Good lighting, avoid heavy shadows
- JPEG or PNG format

## Contact
RI DEM Albie & Bonito Program: DEM.AlbiesBonito@dem.ri.gov
