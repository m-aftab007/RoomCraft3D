# Furniture pictures for the landing page animation

The room animation in the landing page hero (`src/components/landing/RoomDrawing.jsx`)
shows the furniture as pictures of the real 3D models, rendered from the
animation's isometric angle. This folder makes those pictures. It is not part
of the site and is not included in the build.

Run it again after changing the furniture in
`src/components/landing/roomDrawingRooms.jsx`:

1. Start the dev server on port 5199: `npx vite --port 5199`
2. Start Chrome with remote debugging (in a second terminal):
   `"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --remote-debugging-port=9335 --user-data-dir=%TEMP%/sprite-chrome about:blank`
3. Run `node tools/furniture-sprites/save.mjs`
4. Stop Chrome and the dev server.

It writes the pictures to `public/landing/furniture/` and their sizes to
`src/components/landing/roomDrawingSprites.jsx`.

To look at the pictures, open http://localhost:5199/tools/furniture-sprites/index.html
while the dev server runs.
