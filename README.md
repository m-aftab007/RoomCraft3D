# RoomCraft3D

RoomCraft3D is a room planner that runs in the browser. You draw a floor plan, add doors and
windows, drag furniture into the room, and switch between the 2D plan and a 3D view at any time.
There is nothing to install. Designs are saved to your account so you can come back to them later.

This is our final-year project.

## What it can do

- **Draw the room.** Start from a rectangle or an L-shape, then draw walls, doors and windows
  on a 2D plan with a grid and a scale bar.
- **Furnish it.** Drag 47 furniture models (sofas, beds, chairs, tables, wardrobes, shelves,
  plants and more) from the sidebar into the room. Move, rotate and delete them.
- **See it in 3D.** Switch to the 3D view and look around with the orbit camera, or walk
  through the room at eye height.
- **Change the look.** Pick wall and floor colours. Turn measurements on or off.
- **Know the size.** The floor area is shown in the status bar.
- **Undo mistakes.** Undo and redo every change.
- **Save to the cloud.** Sign up, log in, and keep your designs under My Projects. There you can
  search, sort, rename, duplicate and delete them. Each project shows a thumbnail.
- **Export and share.** Download a ZIP with a PNG image of the plan, an SVG drawing and the
  design file. Import a design file again later, or copy a share link that opens the design.
- **Light and dark themes.**

## Built with

| Part | Tools |
| --- | --- |
| Interface | React 19, Vite, Tailwind CSS 4, Base UI |
| 2D plan | HTML canvas |
| 3D view | Three.js |
| State | Zustand |
| Drag and drop | react-dnd |
| Accounts and saving | Supabase (auth + Postgres) |
| ZIP export | fflate |
| Animations | lottie-web |

## Getting started

You need Node.js 20.19 or newer and a free [Supabase](https://supabase.com) project.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and its
   **anon / publishable** key (Supabase → Project Settings → API). Never use the
   `service_role` key here. `.env.local` is ignored by Git.

   ```
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_KEY=your-anon-or-publishable-key
   ```

3. In Supabase, open the SQL Editor and run [supabase/schema.sql](supabase/schema.sql).
   It creates the `projects` table and the rules that let each user see only their own projects.

4. Start the app:

   ```bash
   npm run dev
   ```

   Then open http://localhost:5173.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built site to check it |
| `npm run lint` | Checks the code with ESLint |
| `npm run thumbnails` | Saves the furniture thumbnails used in the sidebar (see `tools/`) |

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| V / H / W / D / N | Select, Hand, Wall, Door, Window tool (2D plan) |
| R | Rotate the selected furniture |
| Delete or Backspace | Delete the selected item |
| Esc | Clear the selection |
| Ctrl + Z | Undo |
| Ctrl + Shift + Z or Ctrl + Y | Redo |
| F | Fit the plan to the screen |
| + / − | Zoom in / out |
| ? | Show all shortcuts |

## Project structure

```
src/
  pages/       Landing, My Projects, Editor and 404 pages
  components/  Interface parts (editor, landing, projects, auth, ui)
  canvas/      Drawing the 2D plan, room geometry and area
  three/       Building and showing the 3D room (walls, furniture, cameras)
  store/       Zustand stores for the room, editor, projects, login and theme
  export/      ZIP export, SVG plan and the design file format
  data/        Furniture list, room shapes and tools
  lib/         Supabase client, saving projects, small helpers
  hooks/       Editor keyboard shortcuts
public/
  models/      Furniture models (.glb)
  thumbnails/  Furniture thumbnails
  draco/       Decoder for the compressed models
supabase/      Database schema
tools/         Scripts for making furniture thumbnails
```

## Putting it online

The app builds into a plain static site (`npm run build` → `dist/`), so any static host works.
Remember to:

- Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` and `VITE_SITE_URL` (the live address, used for
  link previews) to the host's environment settings.
- Route every path to `index.html`, so links like `/editor` work when opened directly.
- In Supabase → Authentication → URL Configuration, set the Site URL to the live address and
  add it to Redirect URLs, so password-reset links open the live site.
- For real users, set up your own SMTP server in Supabase. The built-in one only sends a few
  emails an hour.

## Demo video

The Watch demo button on the landing page plays `public/demo/roomcraft3d-demo.mp4`. Until that
file is added, it shows a "coming soon" message.

## Credits

The furniture models come from Poly Haven (CC0) and Sketchfab (CC BY 4.0).
The full list of models and authors is in [CREDITS.md](CREDITS.md).
