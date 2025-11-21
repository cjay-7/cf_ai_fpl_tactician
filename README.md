# FPL Tactician AI

An AI-powered Fantasy Premier League strategy assistant built on Cloudflare's edge platform.

## 🎯 Features

- **Smart Transfer Advisor**: Get AI-powered transfer recommendations based on fixtures, form, and your team structure
- **Team Analysis**: Comprehensive analysis of your squad with historical context
- **Captain Suggestions**: Data-driven captain recommendations
- **Strategy Memory**: Learns your preferences and strategy over time
- **Multi-Step Analysis**: Complex decision workflows powered by Cloudflare Workflows
- **Voice & Chat Interface**: Interact via text or voice input

## 🏗️ Architecture

This application demonstrates integration of all required Cloudflare AI components:

- **LLM**: Llama 3.3 70B via Workers AI
- **Workflow/Coordination**: Cloudflare Workers + Durable Objects
- **User Interface**: React frontend (Cloudflare Pages-ready) with chat interface
- **Memory/State**: Durable Objects for sessions + D1 SQLite database for persistence

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Cloudflare account
- Wrangler CLI installed (`npm install -g wrangler`)

### Setup

1. **Clone and install dependencies**:
   ```bash
   cd cf_ai_fpl_tactician
   npm install
   cd frontend && npm install && cd ..
   ```

2. **Login to Cloudflare**:
   ```bash
   npx wrangler login
   ```

3. **Database is already created** (database_id in wrangler.toml):
   ```bash
   # Initialize the schema
   npx wrangler d1 execute fpl-tactician-db --file=./schema.sql
   ```

4. **Run development servers**:

   Terminal 1 (Backend):
   ```bash
   npx wrangler dev
   ```

   Terminal 2 (Frontend):
   ```bash
   cd frontend
   npm run dev
   ```

5. **Access the app**: Open http://localhost:5173

### Connecting Your FPL Team

1. Get your FPL Team ID from the official FPL website URL (e.g., `https://fantasy.premierleague.com/entry/YOUR_ID/event/15`)
2. Enter it in the app when prompted
3. Start chatting with your AI FPL assistant!

## 📖 Usage Examples

### Chat Examples:

- "Should I transfer out Salah for Son this week?"
- "Who should I captain for GW15?"
- "Analyze my team's fixture difficulty for the next 5 gameweeks"
- "I have 2 free transfers and £1.5m in the bank. What should I do?"
- "What went wrong last gameweek?"

### Voice Input:

Click the microphone icon and ask:
- "How did my captain do?"
- "What's the damage from the early kickoff?"

## 🗂️ Project Structure

```
cf_ai_fpl_tactician/
├── src/
│   ├── index.ts                    # Main Worker entry point
│   ├── services/
│   │   ├── fplApi.ts              # FPL API integration
│   │   └── aiService.ts           # Workers AI wrapper
│   └── durable-objects/
│       └── ChatSession.ts         # Session state management
├── frontend/
│   ├── src/
│   │   ├── App.tsx                # Main React application
│   │   └── main.tsx               # Entry point
│   └── package.json
├── schema.sql                      # D1 database schema
├── wrangler.toml                   # Cloudflare configuration
├── PROMPTS.md                      # AI prompts used during development
└── README.md
```

## 🛠️ Tech Stack

- **Backend**: Cloudflare Workers (TypeScript)
- **AI Model**: Llama 3.3 70B (Workers AI)
- **Database**: Cloudflare D1 (SQLite)
- **State Management**: Durable Objects
- **Frontend**: React + Vite + Tailwind CSS
- **API Integration**: Official FPL API

## 📊 Database Schema

The D1 database tracks:
- Team history by gameweek
- Transfer decisions and outcomes
- Captain choices and performance
- User strategy preferences
- Conversation history for context
- Decision logs for learning

## 🚢 Deployment

```bash
# Deploy the Worker
npx wrangler deploy

# Deploy the frontend to Cloudflare Pages
cd frontend
npm run build
npx wrangler pages deploy dist
```

## 🧪 Testing

```bash
# Run tests
npm test

# Test with your actual FPL team
# Enter your team ID in the app and interact with real data
```

## 📝 Development Notes

This project was built as part of a Cloudflare AI assignment demonstrating:
- External API integration (FPL)
- Complex state management across sessions
- Multi-step analysis workflows
- Real-world problem solving with AI

See [PROMPTS.md](PROMPTS.md) for all AI assistance used during development.

## 🤝 Contributing

This is a showcase project. Feel free to fork and extend!

## 📄 License

MIT
