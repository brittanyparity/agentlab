# Agent Lab

A visual AI agent studio for students to build, test, and improve agents while learning about workflows, data, tools, and safe permissions.

## Local development

Requires Node.js 22+ and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev
```

The app runs at [http://localhost:5173](http://localhost:5173).

```bash
pnpm build    # production build
pnpm preview  # preview the production build
```

## Deploy on Vercel

Import this GitHub repository in Vercel. The project is a Vite SPA, so Vercel should detect the framework automatically. Settings are also pinned in `vercel.json`:

- Framework: Vite
- Build command: `pnpm build`
- Output directory: `dist`
