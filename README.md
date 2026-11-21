# GymTracker

A workout tracker that runs in the browser and installs as an app. Data stays on the device (IndexedDB). Use **Settings → Back up everything** to move it between devices or browsers.

## Run it locally

Double-clicking `index.html` works for everything except installing and offline mode. For those, serve the folder:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository.
2. Repository **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, folder = `/ (root)`.
3. The app goes live at `https://<username>.github.io/<repo>/` after a minute or two.

When you ship changes, bump `VERSION` in `sw.js`. Open copies of the app then show "GymTracker was updated · Reload".

## Where things live

```
index.html            App shell: nav, page containers, workout dock, script/style tags
manifest.json         Install info (name, icons, colors)
sw.js                 Service worker: offline cache. Keep at the root; update SHELL when files change
assets/               App icons

css/
  base.css            Design tokens (colors, type scale, spacing), reset, helpers
  components.css      Buttons, inputs, cards, chips, KPIs, sheets, toast, empty states
  pages/*.css         One file per screen (today, workout, history, progress, library, routine, settings)
  layout.css          App shell, bottom nav, workout dock, desktop two-column layout (loaded last)

js/
  data/exercise_db.js The ~870-exercise library
  core/
    db.js             IndexedDB wrapper (with in-memory fallback)
    defaults.js       Default 5-day schedule, exercise metadata, first-run seeding
    preferences.js    Settings, lbs/kg conversion, routine storage
    utils.js          Escaping, icons, dates, 1RM and volume math
    store.js          Cached sessions/exercises, personal bests, one-time data upgrades
    backup.js         JSON backup/restore, CSV export/import
  ui/
    icons.js          Icon sprite, used as ic('name')
    feedback.js       Toasts, vibration, timer beep
    sheets.js         Bottom sheets, confirm dialogs, action menus
    navigation.js     Switching pages
    tools.js          Plate calculator, 1RM calculator
  workout/            The active workout screen
    state.js          Workout draft (survives reloads), starting a workout
    render.js         Exercise cards and set rows
    actions.js        Ticking sets, PRs, set menu, exercise menu
    events.js         Taps, typing, swipe-to-delete, desktop side panel
    timer.js          Rest timer and bottom finish bar
    finish.js         Finish summary and saving
  pages/              One file per screen: today, history, progress, library, routine, settings
  main.js             Startup: loads data, wires events, registers the service worker
```

The scripts are plain `<script>` files that share one global scope, so a function in one file can call a function in another. They load in the order listed in `index.html`, and `main.js` must stay last. The app needs no build step and runs straight from the files.
