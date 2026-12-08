# PersonaLab AI — Frontend

React + Vite SaaS frontend for **PersonaLab AI — Synthetic User Generation Platform** (Milestones 1–4).

## Stack

- React 19 + Vite
- React Router (`react-router-dom`)
- Recharts (`recharts`)
- Lucide Icons (`lucide-react`)

## Environment Variables

By default, the frontend API client (`src/api/client.js`) connects to `http://127.0.0.1:8000`.
To point to another backend URL, create `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

In development (`npm run dev`), `vite.config.js` also proxies `/api` requests to `http://127.0.0.1:8000`.

## Scripts

```powershell
cd frontend
npm install
npm run dev      # Development server on http://localhost:5173
npm run lint     # ESLint checks
npm run build    # Production build to dist/
```
