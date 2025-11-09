## Sports Integrity Control Center

A Next.js application for trading operations teams to keep multi-sport data synchronised with external bookmakers. Use it to manage competitions, teams, players, fixtures, and bookmaker mappings while tracking operational issues.

### 🧭 Features
- Unified dashboard with health monitoring for fixtures, mappings, and critical issues.
- CRUD workflows for competitions, teams, players, fixtures, bookmaker mappings, and issue logs.
- Integrity alerts highlighting unmapped fixtures and stale pricing feeds.
- Local storage persistence to retain data between sessions.
- Tailwind-powered UI designed for quick, reliable decision making.

### 🚀 Getting Started
```bash
npm install
npm run dev
# open http://localhost:3000
```

### 🧪 Linting & Formatting
```bash
npm run lint
```

### 🏗️ Tech Stack
- Next.js App Router + TypeScript
- Tailwind CSS
- React Hook Form + Zod validation
- Local state backed by browser storage
