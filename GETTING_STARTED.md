# Getting Started with FPL Tactician AI

This guide will help you set up and run the FPL Tactician AI project locally.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** installed ([Download here](https://nodejs.org/))
- **A Cloudflare account** ([Sign up free](https://dash.cloudflare.com/sign-up))
- **Wrangler CLI** (will be installed with npm)

## Step-by-Step Setup

### 1. Install Dependencies

From the project root directory:

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Login to Cloudflare

```bash
npx wrangler login
```

This will open your browser to authenticate with Cloudflare.

### 3. Initialize the Database

The database has already been created with ID `100fa366-0b95-4ff2-b584-1690b73a5889`.

Run the schema initialization:

```bash
npx wrangler d1 execute fpl-tactician-db --file=./schema.sql
```

You should see: `✅ 18 commands executed successfully`

### 4. Start the Development Servers

You'll need **two terminal windows**:

**Terminal 1 - Backend (Cloudflare Worker):**
```bash
npx wrangler dev
```

This starts the Worker on `http://localhost:8787`

**Terminal 2 - Frontend (React):**
```bash
cd frontend
npm run dev
```

This starts the frontend on `http://localhost:5173`

### 5. Access the Application

Open your browser to: **http://localhost:5173**

## Using the Application

### Connect Your FPL Team

1. Go to the [Official FPL Website](https://fantasy.premierleague.com/)
2. Navigate to your team
3. Look at the URL - it will be something like:
   ```
   https://fantasy.premierleague.com/entry/123456/event/15
   ```
4. Copy the number after `/entry/` (e.g., `123456`)
5. Paste it into the "Team ID" field in the app
6. Click "Connect"

### Start Chatting

Once connected, you can ask questions like:

- "Should I transfer out Salah for Son this week?"
- "Who should I captain for GW15?"
- "Analyze my team's fixtures for the next 5 gameweeks"
- "I have 2 free transfers and £1.5m in the bank. What should I do?"
- "What went wrong last gameweek?"

### Voice Input

Click the 🎤 microphone icon to use voice input (requires Chrome or Edge browser).

## Project Structure

```
cf_ai_fpl_tactician/
├── src/                          # Backend (Cloudflare Worker)
│   ├── index.ts                  # Main Worker entry
│   ├── services/
│   │   ├── fplApi.ts            # FPL API integration
│   │   └── aiService.ts         # Workers AI wrapper
│   └── durable-objects/
│       └── ChatSession.ts       # Session management
├── frontend/                     # React frontend
│   ├── src/
│   │   ├── App.tsx              # Main UI
│   │   └── main.tsx             # Entry point
│   └── package.json
├── schema.sql                    # D1 database schema
├── wrangler.toml                 # Cloudflare config
└── package.json
```

## Troubleshooting

### Port Already in Use

If you get "port already in use" errors:

**For Worker (8787):**
```bash
# Windows
netstat -ano | findstr :8787
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:8787 | xargs kill
```

**For Frontend (5173):**
```bash
# Windows
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:5173 | xargs kill
```

### Worker Not Starting

Make sure you're logged in:
```bash
npx wrangler whoami
```

If not logged in:
```bash
npx wrangler login
```

### FPL API Rate Limiting

The FPL API has rate limits. If you get 429 errors, wait a few minutes before retrying.

### Database Errors

If you see D1 database errors, reinitialize the schema:

```bash
npx wrangler d1 execute fpl-tactician-db --file=./schema.sql --remote
```

## Next Steps

Once everything is running:

1. **Test with your actual FPL team** - Enter your real team ID
2. **Try different questions** - Test transfer analysis, captain suggestions, etc.
3. **Check the console** - Both frontend and backend log useful debug info
4. **Document your prompts** - Add to [PROMPTS.md](PROMPTS.md) as required

## Deployment

When ready to deploy:

```bash
# Deploy the Worker
npx wrangler deploy

# Build and deploy frontend to Pages
cd frontend
npm run build
npx wrangler pages deploy dist
```

## Need Help?

- Check the main [README.md](README.md)
- Review Cloudflare [Workers AI docs](https://developers.cloudflare.com/workers-ai/)
- Check [Durable Objects docs](https://developers.cloudflare.com/durable-objects/)

Happy building! ⚽
