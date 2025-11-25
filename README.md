# Node.js TypeScript Template

Barebones Node.js + Express + TypeScript template

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Copy environment file:
```bash
cp .env.example .env
```

3. Run in development mode:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
npm start
```

## Project Structure

```
├── src/
│   ├── config/
│   │   └── app.ts          # Express app configuration
│   ├── routes/
│   │   └── index.ts        # API routes
│   ├── index.ts            # Entry point
│   └── server.ts           # Server setup
├── dist/                   # Build output
├── package.json
├── tsconfig.json
└── nodemon.json
```

## Available Scripts

- `npm run dev` - Run with nodemon (auto-reload)
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Run production build
