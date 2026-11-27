# Frontend — Queue Management Agent

React 18 + Vite + TypeScript. Same shell, tokens and primitives as `soc-agent-v2`
(`src/styles/theme.css`, `base.css`, `primitives.css`, `components/Shell/`).

## Layout

```
src/
  App.tsx                         login ↔ workspace switch, logout / 401 handling
  components/
    Login/                        SSO-only sign-in screen (Microsoft Entra ID)
    Shell/                        sidebar, top bar, theme toggle, icons
    QueueDashboard/
      QueueDashboardScreen.tsx    page: range + group filter → two cards → recent (30-day) incidents
      DateRangeBar.tsx            start/end (UTC) pickers + presets; extra controls after Apply
      FilterBar.tsx               the dashboard's assignment-group filter (multi-select)
      ColumnFilter.tsx            Excel-style heading menu: sort, search, (Select all), OK/Cancel
      Doughnut.tsx                shared part-to-whole ring (used by both cards)
      WeekendCard.tsx             weekend P1 vs P2 doughnut + month table
      OutcomeCard.tsx             call-out outcomes: doughnut + legend + grouped monthly bars
      IncidentTable.tsx           paginated incidents with column filters
    Incidents/
      IncidentsScreen.tsx         every incident, all time by default, range + column filters
  hooks/useDashboard.ts           fetches summary + incident page for the range
  utils/
    api.ts                        mock or API, per VITE_DATA_SOURCE
    auth.ts, msal.ts              SSO sign-in, session token, authFetch
    mockData.ts                   seeded sample data + metric definitions (mock mode)
    dates.ts                      UTC range, month buckets, formatting
  types/dashboard.ts              API shapes (mirror backend/app/models/dashboard.py)
```

## Environment

See `.env.example`. `VITE_DATA_SOURCE=mock` + `VITE_AUTH_MODE=demo` runs with no backend at all.

## Charts

Hand-drawn SVG/CSS, no chart library. Outcome colours (`--outcome-ack/esc/none` in
`QueueDashboard.css`) are green / amber / red with separate light and dark steps. Green and red
are hard to tell apart for red-green colour-blind viewers, so every use also carries an icon, a
label and, on the doughnut, a % label. Keep it that way. Weekend P1 / P2 use purple / teal
(`--prio-p1/p2`) so the two cards never read alike.
