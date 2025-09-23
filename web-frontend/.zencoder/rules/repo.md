# Repository Overview

- **Name**: vite_react_shadcn_ts
- **Type**: Vite + React + TypeScript
- **UI**: Tailwind CSS + shadcn/ui + Radix UI + lucide-react icons
- **Routing**: react-router-dom
- **State/Async**: @tanstack/react-query
- **Forms/Validation**: react-hook-form + zod (resolvers present)
- **Build Tool**: Vite 5
- **Language**: TypeScript

## Scripts (package.json)
- **dev**: vite
- **build**: vite build
- **build:dev**: vite build --mode development
- **lint**: eslint .
- **preview**: vite preview

## Path Aliases (tsconfig.json)
- **@/** → `./src/*`

## Entry / App Structure
- **index.html**: Vite HTML entry
- **src/main.tsx**: React bootstrap
- **src/App.tsx**: Providers (QueryClientProvider, TooltipProvider, Toasters), Router
- **Routes**:
  - `/` → `src/pages/Home.tsx`
  - `/admin` → `src/pages/Admin.tsx`
  - `*` → `src/pages/NotFound.tsx`

## Pages and Components
- **Home.tsx**: Renders `Navigation`, `HeroSection`, `ReportSubmission`, `LiveMap`
- **Admin.tsx**: Admin login/area
- **NotFound.tsx**: 404 page
- **Navigation.tsx**: Header (desktop + mobile), links to `#reports`, `#map`, and `/admin`
- **HeroSection.tsx**: Landing hero content
- **ReportSubmission.tsx**: Inline hazard report form section (id: `reports`)
- **LiveMap.tsx**: Live hazard map section (id: `map`) with placeholder map and controls
- **Dashboard.tsx**: Command dashboard (stats, trends, activity)
- **components/ui/**: shadcn/ui components and Radix wrappers

## Styling
- **Tailwind**: Configured in `tailwind.config.ts`
- **Global CSS**: `src/index.css`, `src/App.css`

## Notable Libraries
- **UI**: `@radix-ui/*`, `shadcn/ui` (local), `lucide-react`
- **State**: `@tanstack/react-query`
- **Forms**: `react-hook-form`, `@hookform/resolvers`, `zod`
- **Charts/Visuals**: `recharts`

## Development
1. Install deps: `npm i`
2. Start dev server: `npm run dev`
3. Build: `npm run build`
4. Preview build: `npm run preview`

## Notes
- Anchor links: Header links scroll to Home sections via `#reports` and `#map`.
- Base URL alias `@/` maps to `src/` for cleaner imports.
- Geolocation usage in `ReportSubmission` requires browser permissions.