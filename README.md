# RoomCraft3D

RoomCraft3D is a room planner that runs in the browser. You draw a floor plan, add doors and
windows, drag furniture into the room, and switch between the 2D plan and a 3D view at any time.
Its AI Studio suggests layouts, builds furniture from a sentence or a photo, and draws pictures.
There is nothing to install. Designs are saved to your account so you can come back to them later.

This is our final-year project.

## What it can do

- **Draw the room.** Start from a rectangle or an L-shape, then draw walls, doors and windows
  on a 2D plan with a grid and a scale bar.
- **Furnish it.** Drag more than 100 pieces (sofas, beds, tables, wardrobes, kitchen and bathroom
  units, lamps, curtains, plants and more) from the sidebar into the 2D plan or the 3D view. Move and rotate them,
  and change the size, colours and materials of each one.
- **See it in 3D.** Switch to the 3D view and look around with the orbit camera, or walk
  through the room at eye height. When the camera rests, the light gets soft like in a photo.
- **Change the look.** Pick a wall colour and one of six floors: boards, herringbone, tiles,
  marble, concrete or carpet.
- **Know the size.** Everything is in feet and inches. The plan shows the length of the walls,
  the free space around a piece and the floor area.
- **Undo mistakes.** Undo and redo every change.
- **Save to the cloud.** Sign up, log in, and keep your designs under My Projects. There you can
  search, sort, rename, duplicate and delete them. Each project shows a thumbnail.
- **Export and share.** Download a ZIP with a PNG image of the plan, a 3D picture, an SVG drawing
  and the design file. Import a design file again later, or copy a share link that opens the design.
- **Light and dark themes.**

### The AI Studio

| Page | What it does | Where the work is done |
| --- | --- | --- |
| Room Designer | You describe a room in English or Roman Urdu. It suggests up to three layouts, says why everything stands where it does, and changes them when you ask. | In the browser, by our own layout engine (`src/planner/`). No AI service and no key. |
| Model Maker | Builds 50 kinds of furniture from a sentence. Colours, materials, sizes and parts can be changed by words or by hand. It can also start from a photo. | In the browser (`src/maker/`, `src/photo/`). Only "Exact shape" sends the furniture, cut out of the photo, to a free public page on Hugging Face. |
| Image Studio | Draws furniture or a room from words and changes a picture. Any picture can become a 3D model. | By our Cloudflare Worker (`worker/`). When it cannot help, by free public pages on Hugging Face. |

The editor can use the first two as well: **Arrange this room** for the room that is open, and a
box in the sidebar that builds the piece you describe. Its chat answers questions about the open
room with Google Gemini, through the worker.

The free services allow a few shapes and pictures a day for one internet connection. They are not
ours, so one of them may be busy, or gone one day. Everything that is done in the browser always
works.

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
| AI chat and pictures | Cloudflare Worker with Google Gemini and FLUX |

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
| `npm test` | Runs the tests in `tests/` and `worker/` |
| `npm run make-model` | Makes 3D models from words or a photo, see below |
| `npm run thumbnails` | Saves the pictures of the catalogue and of the landing page (see `tools/`) |

The tests and the last two scripts need Node.js 22 or newer, and the scripts also need Chrome or
Edge, which they use in the background to draw.

### Making 3D models from the command line

`make-model` builds furniture like the Model Maker page does, without opening the app. It writes a
`.glb` file and a picture of every piece to the folder `made-models`. Blender, the 3D viewer of
Windows and the editor's own import can open the files.

```bash
npm run make-model -- "blue velvet sofa 7 feet"
npm run make-model -- "round marble table with golden legs" "walnut bookshelf"
npm run make-model -- pieces.txt                      # every line of the file is a piece
npm run make-model -- chair.jpg "wooden chair"        # in the colours of a photo
npm run make-model -- exact chair.jpg "wooden chair"  # the shape of the photo
```

Only the last one uses the internet: it sends the furniture, cut out of the photo, to the free 3D
service.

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
  pages/       Landing, My Projects, Editor, AI Studio and 404 pages
  components/  Interface parts (editor, landing, studio, maker, projects, auth, ui)
  canvas/      Drawing the 2D plan, room geometry and area
  three/       Building and showing the 3D room (walls, furniture, light, cameras)
  planner/     The layout engine: reads a description and arranges the room
  maker/       The furniture maker: reads a sentence and builds the piece
  paint/       The patterns of wood, cloth, marble and rugs, painted in the background
  photo/       From a photo to a 3D model
  pictures/    Drawing and changing pictures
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
worker/        The Cloudflare Worker behind the AI chat and the pictures
tests/         Tests for the layout engine, the furniture maker, photos and more
tools/         Scripts that make models and pictures, and notebooks for Google Colab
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
- The worker answers only to the addresses listed at the top of `worker/index.mjs`, so add the live
  one. `node worker/configure.mjs` writes its settings. The Gemini key is stored at Cloudflare and
  never in this repository.
- The licence of the 3D model behind "Exact shape" does not cover the EU, the UK and South Korea
  (see [CREDITS.md](CREDITS.md)).

## Demo video

The Watch demo button on the landing page plays `public/demo/roomcraft3d-demo.mp4`. Until that
file is added, it shows a "coming soon" message.

## Credits

Some of the furniture models come from Poly Haven (CC0) and Sketchfab (CC BY 4.0), the others are
built by our own furniture maker. The full list of models, authors, AI models and borrowed code is
in [CREDITS.md](CREDITS.md).
