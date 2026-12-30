# Serving the site

`npm run build` leaves the whole site in `dist/`: static files, nothing runs on the server.

- **Headers.** `headers.json` is the only place where they are written. They go on **every** response, not only on the pages: a worker takes its policy from its own response. `vite preview` sends the same ones, and `npm run e2e` checks the built site with them.
- **Caching.** Files in `assets/` have a hash in their name and can be kept for a year (`Cache-Control: public, max-age=31536000, immutable`). Everything else, the pages and `printers/` above all, has to be asked for again each time (`Cache-Control: no-cache`): `printers/` changes with every update of the slicers' profiles.
- **A new release** leaves the files of the last one in `assets/` for a few days. A page that is still open asks for its workers by their old names.
- **Addresses.** `/` is `index.html`, `/uk/` is `uk/index.html`, and `/uk` leads to `/uk/`. An unknown address is a 404, not the first page.
- **Types.** `.wasm` has to be `application/wasm`, `.txt` and `.json` are UTF-8. Compress HTML, CSS, JS, JSON, SVG and WebAssembly.

There is no deploy workflow yet.
