# platenest.bamdude.top

A web page that lays your STL parts out on 3D-printer build plates by their real outline and gives back a project for
Bambu Studio or OrcaSlicer. The layout runs in the browser: the files stay on your computer.

**[platenest.bamdude.top](https://platenest.bamdude.top)**

The layout engine is [platenest](https://github.com/kainpl/platenest). The page is a companion of
[BamDude](https://github.com/kainpl/bamdude), a self-hosted print archive and farm manager for Bambu Lab printers.

## Running it

Node 24 or newer.

```bash
npm install
npm run dev         # the page with reloading
npm test            # unit tests, no browser needed
npm run typecheck
npm run lint
npm run build       # the whole site into dist/, both languages as ready HTML
npm run e2e         # the built site in Chromium, Firefox and WebKit; first: npx playwright install
```

## How it is put together

| Folder | What is in it |
|---|---|
| `src/engine` | Everything about files and printers: reading STL, the area a nozzle reaches, the plan of the plates, the project file. No browser and no React in it. |
| `src/worker` | The two workers: one keeps the files and writes the project, the other searches. |
| `src/ui` | The page. |
| `src/text` | Its words, English and Ukrainian. Both have the same keys, the type checker sees to that. |
| `public/printers` | The printers, one file for each maker. Made by a script, see below. |
| `deploy` | The headers the site is served with, and how to serve it. |

`platenest` knows outlines and beds and nothing about printers or file formats. That stays so: what a printer or a slicer
wants belongs here, in `src/engine`.

What the slicers want, learned the hard way:

- **A part may not stand around an area that stays free.** Bambu Studio compares the convex hull of a copy with it, not
  the outline (`corners.ts`).
- **Every mesh of a project has a number of its own**, also across the files inside it. Two parts with one number come
  out as the first part twice, and the slicer says nothing (`project.ts`).
- **A project without `bed_exclude_area` is one of another bed** to OrcaSlicer's command line, which then moves the parts
  (`settings.ts`).
- **What differs from a preset has to be named.** Where a slicer has the preset itself, its window takes from the project
  only the settings listed in `different_settings_to_system`, the rest from its own preset. A typed bed that is not
  listed there opens as the 250 × 250 mm of the preset, and nothing is said (`custom.ts`, `settings.ts`).
- **A skirt has to stay on the bed.** Where a profile draws one, its reach is kept free along the edge (`skirt.ts`).

## The printers

`public/printers` is taken from the profiles of Bambu Studio (Bambu Lab's printers) and OrcaSlicer (everybody else's).
To take a new version, check both out at their release tags and run:

```bash
node scripts/printers.mjs --studio <BambuStudio> --orca <OrcaSlicer>
```

A preset gets the process and the filament its maker names. A third of the makers name one that is not made for that
printer; then the script takes what the slicer would take in its place (`startsWith` in the script).

OrcaSlicer's own printers for a machine without a preset (Klipper, Marlin, RepRapFirmware, Repetier) come second in the
list, and the page asks for the size of their bed: a rectangle with the zero point at its front left corner.

Then slice a project for every printer with the command line of the same versions. It takes about half an hour, can be
stopped, and goes on where it was:

```bash
node scripts/slice-printers.mjs --report <file.json> --studio <bambu-studio.exe> --orca <orca-slicer.exe>
```

It does not trust a slicer that ends without an error: the parts of the sliced plates have to be the ones that were put
there, in their places. A printer whose own profile cannot be sliced goes into `scripts/left-out.json` with the reason,
and `printers.mjs` runs once more.

`node scripts/og.mjs` draws the pictures for links again.

## Statistics

Google Analytics is in a build that got its measurement ID, `VITE_GA_ID=G-… npm run build`, and even there its script
is loaded only after the visitor allows it. Without the variable nobody is asked, so a copy of this site counts nothing.
What it may be told is in `src/ui/analytics.ts`: never a file, its name or a layout.

## Branches

`main` is what is published, `dev` takes the work. Pull requests go to `dev`.

## License

AGPL-3.0, the same as platenest and BamDude.
