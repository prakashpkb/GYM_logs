# Iron Log

A personal gym training log for tracking workouts and progress. It's a simple static site (no server, no account) that stores your data privately in your browser.

Built for one person: Prakash

## What it does

- **Log workouts** — date, optional name/notes, exercises, and sets (weight + reps)
- **History** — browse and search past sessions, edit or delete entries
- **Progress** — see top weight over time per exercise, personal records, and session history
- **Dashboard** — quick view of recent training and PRs
- **Private by default** — data is saved in your browser's `localStorage`
- **Backup** — export/import your data as a JSON file anytime
- **Units** — switch between kg and lb

## Host it on GitHub Pages

This project is just static files, so GitHub Pages works perfectly.

1. Create a new GitHub repository (can be private or public).
2. Add these files to the repo and push to the `main` branch.
3. In your repo: **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: **main** / **(root)**
4. Save. Your tracker will be live at `https://<your-username>.github.io/<repo-name>/`.

## Use it locally

You can also just open `index.html` in your browser.

If you prefer a local server (optional):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Data & backups

- Your workouts are stored in **this browser only** (localStorage).
- Clearing browser data or using a different browser/device will not carry your data over automatically.
- Use **Export** to download a JSON backup, and **Import** to restore it.
- If you train on multiple devices, export/import is the way to move your log between them.

## Files

- `index.html` — app markup
- `styles.css` — styles
- `app.js` — app logic and storage
