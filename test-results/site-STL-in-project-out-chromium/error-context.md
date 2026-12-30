# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: site.spec.ts >> STL in, project out
- Location: e2e\site.spec.ts:47:1

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 4

- Array []
+ Array [
+   "Loading the stylesheet 'http://localhost:4173/assets/index-CcfmBG90.css' violates the following Content Security Policy directive: \"style-src 'none'\". Note that 'style-src-elem' was not explicitly set, so 'style-src' is used as a fallback. The action has been blocked.",
+   "failed: http://localhost:4173/assets/index-CcfmBG90.css",
+ ]
```

# Page snapshot

```yaml
- generic [ref=e2]:
  - banner [ref=e3]:
    - link "PlateNest" [ref=e4] [cursor=pointer]:
      - /url: ""
    - navigation "Language" [ref=e5]:
      - link "English" [ref=e6] [cursor=pointer]:
        - /url: ""
        - text: EN
      - link "Українська" [ref=e7] [cursor=pointer]:
        - /url: uk/
        - text: UK
    - link "Source code on GitHub" [ref=e8] [cursor=pointer]:
      - /url: https://github.com/kainpl/platenest.bamdude.top
      - text: GitHub
  - main [ref=e9]:
    - heading "Fit more parts on every plate" [level=1] [ref=e10]
    - paragraph [ref=e11]: Drop your STL files. PlateNest nests them by their real outline and gives you a project for Bambu Studio or OrcaSlicer.
    - paragraph [ref=e12]: Your files stay in this browser. Nothing is uploaded.
    - generic [ref=e13]:
      - generic [ref=e14]:
        - region "Parts" [ref=e15]:
          - heading "Parts" [level=2] [ref=e16]
          - generic [ref=e17]:
            - text: Choose STL filesor drop them anywhere on this page
            - button "Choose STL files" [ref=e18]
          - alert
          - list [ref=e19]:
            - listitem [ref=e20]:
              - generic [ref=e21]:
                - generic [ref=e22]:
                  - paragraph [ref=e23]: bracket.stl
                  - paragraph [ref=e24]: 60 × 50 × 10 mm
                - button "Remove bracket.stl" [ref=e25]
              - combobox "Orientation of bracket.stl" [ref=e28]:
                - option "As in the file" [selected]
                - option "Turn 90° about X"
                - option "Turn −90° about X"
                - option "Turn 90° about Y"
                - option "Turn −90° about Y"
                - option "Upside down"
          - alert
        - group "What to make" [ref=e29]:
          - generic [ref=e31]:
            - generic [ref=e32]:
              - radio "Fill a plate" [checked] [ref=e33]
              - text: Fill a plate
              - paragraph [ref=e34]: As many copies as one plate holds. Several parts make a set, and only whole sets are placed.
            - generic [ref=e35]:
              - radio "This many copies" [ref=e36]
              - text: This many copies
              - paragraph [ref=e37]: All the copies you ask for, on as few plates as possible.
        - region "Printer" [ref=e38]:
          - heading "Printer" [level=2] [ref=e39]
          - generic [ref=e40]:
            - generic [ref=e41]:
              - text: Maker
              - combobox "Maker" [ref=e42]:
                - option "Bambu Lab" [selected]
                - option "Anker"
                - option "Anycubic"
                - option "Artillery"
                - option "BenFab"
                - option "BIQU"
                - option "Blocks"
                - option "Chuanying"
                - option "Co Print"
                - option "CoLiDo"
                - option "Comgrow"
                - option "Creality"
                - option "Cubicon"
                - option "Custom Printer"
                - option "DeltaMaker"
                - option "Dremel"
                - option "Elegoo"
                - option "Eryone"
                - option "FELIX Printers"
                - option "Flashforge"
                - option "FLSun"
                - option "FlyingBear"
                - option "Folgertech"
                - option "Geeetech"
                - option "Ginger Additive"
                - option "Goofoo"
                - option "InfiMech"
                - option "innovatiQ"
                - option "Kingroon"
                - option "LH"
                - option "LONGER"
                - option "Lulzbot"
                - option "M3D"
                - option "MagicMaker"
                - option "Mellow"
                - option "Meltingplot"
                - option "Namma"
                - option "OpenEYE"
                - option "Orca Arena Printer"
                - option "Peopoly"
                - option "Phrozen"
                - option "Positron 3D"
                - option "Pragostroj"
                - option "Prusa"
                - option "Qidi"
                - option "Raise3D"
                - option "RatRig"
                - option "re3D"
                - option "RH3D"
                - option "RolohaunDesign"
                - option "SecKit"
                - option "SeeMeCNC"
                - option "Snapmaker"
                - option "Sovol"
                - option "Tronxy"
                - option "TwoTrees"
                - option "UltiMaker"
                - option "Vivedino"
                - option "Volumic"
                - option "Voron"
                - option "Voxelab"
                - option "Vzbot"
                - option "Wanhao"
                - option "Wanhao France"
                - option "WonderMaker"
                - option "Z-Bolt"
            - generic [ref=e43]:
              - text: Model
              - combobox "Model" [ref=e44]:
                - option "A1"
                - option "A1 mini"
                - option "A2L"
                - option "H2C"
                - option "H2D"
                - option "H2D Pro"
                - option "H2S"
                - option "H3C"
                - option "P1P"
                - option "P1S" [selected]
                - option "P2S"
                - option "P3C"
                - option "X1"
                - option "X1 Carbon"
                - option "X1E"
                - option "X2D"
            - generic [ref=e45]:
              - text: Nozzle size
              - combobox "Nozzle size" [ref=e46]:
                - option "0.2 mm"
                - option "0.4 mm" [selected]
                - option "0.6 mm"
                - option "0.8 mm"
          - alert
        - region "Layout" [ref=e47]:
          - heading "Layout" [level=2] [ref=e48]
          - generic [ref=e49]:
            - generic [ref=e50]:
              - text: Spacing, mm
              - textbox "Spacing, mm" [ref=e51]: "2"
            - generic [ref=e52]:
              - text: Turns
              - combobox "Turns" [ref=e53]:
                - option "By 90°" [selected]
                - option "Only by 180°"
                - option "Do not turn"
          - generic [ref=e54]:
            - checkbox "Straighten parts" [checked] [ref=e55]
            - text: Straighten parts
            - paragraph [ref=e56]: A part drawn at an angle is also tried lying straight, and the denser layout is kept.
      - region "Plates" [ref=e57]:
        - status [ref=e59]: 34 copies on a plate
        - 'img "Plate 1 of 1: 34 copies" [ref=e60]'
        - paragraph [ref=e101]: 256 × 256 mm from above, the front at the bottom. Nothing can be printed on the hatched area.
        - generic [ref=e102]:
          - button "Download the project (.3mf)" [active] [ref=e103]
          - alert
          - generic [ref=e104]:
            - paragraph [ref=e105]: "Check the filament and the process in the slicer: the project carries the printer’s default ones. If your slicer does not have this printer, it warns but still opens the project. Add the printer first to avoid that."
            - paragraph [ref=e106]: Brims and supports are not counted. If you use them, raise the spacing.
        - complementary [ref=e107]:
          - paragraph [ref=e108]: Printing on several Bambu Lab printers? BamDude does this layout on your own server and also runs the queue, the filament stock and the print archive. Free and open source.
          - link "Meet BamDude" [ref=e109] [cursor=pointer]:
            - /url: https://bamdude.top/?utm_source=platenest&utm_medium=tool&utm_campaign=result
    - generic [ref=e110]:
      - generic [ref=e111]:
        - heading "What it does" [level=2] [ref=e112]
        - paragraph [ref=e114]: PlateNest fills build plates with copies of your STL parts. It turns the copies and fits them into each other’s free corners, by the outline the parts really have from above. You get a project with every copy in its place, ready to slice.
      - generic [ref=e115]:
        - heading "How to use it" [level=2] [ref=e116]
        - list [ref=e118]:
          - listitem [ref=e119]:
            - text: "1"
            - generic [ref=e120]:
              - heading "Add your STL files" [level=3] [ref=e121]
              - paragraph [ref=e122]: One part or a whole set. If a part does not lie in the file the way it should be printed, turn it in the list.
          - listitem [ref=e123]:
            - text: "2"
            - generic [ref=e124]:
              - heading "Choose the printer" [level=3] [ref=e125]
              - paragraph [ref=e126]: The size of the plate, the areas it cannot print on and the height come from the slicers’ own presets. The layout starts by itself.
          - listitem [ref=e127]:
            - text: "3"
            - generic [ref=e128]:
              - heading "Download the project" [level=3] [ref=e129]
              - paragraph [ref=e130]: Open the .3mf in Bambu Studio or OrcaSlicer, check the filament and slice.
      - generic [ref=e131]:
        - heading "34 brackets on a plate instead of 20" [level=2] [ref=e132]
        - generic [ref=e133]:
          - paragraph [ref=e134]: An L-shaped bracket of 60 × 50 mm on a Bambu Lab P1S with a 0.4 mm nozzle, 2 mm between the parts everywhere. For the slicers this is the best plate of several runs of their automatic arrangement, with turning allowed.
          - generic [ref=e135]:
            - generic [ref=e136]:
              - table [ref=e137]:
                - rowgroup [ref=e138]:
                  - row [ref=e139]:
                    - columnheader "Laid out by" [ref=e140]
                    - columnheader "Copies on a plate" [ref=e141]
                - rowgroup [ref=e142]:
                  - row [ref=e143]:
                    - rowheader "PlateNest" [ref=e144]
                    - cell "34" [ref=e145]
                  - row [ref=e146]:
                    - rowheader "Bambu Studio 02.09.02.65" [ref=e147]
                    - cell "20" [ref=e148]
                  - row [ref=e149]:
                    - rowheader "OrcaSlicer 2.5.4" [ref=e150]
                    - cell "18" [ref=e151]
              - paragraph [ref=e152]: "Plain shapes gain little: the same plate holds 35 boxes of 40 × 40 mm here, 35 in OrcaSlicer and 30 in Bambu Studio."
              - paragraph [ref=e153]: "Measured on 30 December 2026 with the slicers’ command line: --arrange 1 --allow-rotations."
            - img "Plate of a P1S with 34 brackets nested into each other" [ref=e154]
      - generic [ref=e194]:
        - heading "Printers" [level=2] [ref=e195]
        - generic [ref=e196]:
          - paragraph [ref=e197]: 454 models of 66 makers. The presets of Bambu Lab printers come from Bambu Studio 02.09.02.65, all the others from OrcaSlicer 2.5.5.
          - list [ref=e198]:
            - listitem [ref=e199]: Bambu Lab
            - listitem [ref=e200]: Anker
            - listitem [ref=e201]: Anycubic
            - listitem [ref=e202]: Artillery
            - listitem [ref=e203]: BenFab
            - listitem [ref=e204]: BIQU
            - listitem [ref=e205]: Blocks
            - listitem [ref=e206]: Chuanying
            - listitem [ref=e207]: Co Print
            - listitem [ref=e208]: CoLiDo
            - listitem [ref=e209]: Comgrow
            - listitem [ref=e210]: Creality
            - listitem [ref=e211]: Cubicon
            - listitem [ref=e212]: Custom Printer
            - listitem [ref=e213]: DeltaMaker
            - listitem [ref=e214]: Dremel
            - listitem [ref=e215]: Elegoo
            - listitem [ref=e216]: Eryone
            - listitem [ref=e217]: FELIX Printers
            - listitem [ref=e218]: Flashforge
            - listitem [ref=e219]: FLSun
            - listitem [ref=e220]: FlyingBear
            - listitem [ref=e221]: Folgertech
            - listitem [ref=e222]: Geeetech
            - listitem [ref=e223]: Ginger Additive
            - listitem [ref=e224]: Goofoo
            - listitem [ref=e225]: InfiMech
            - listitem [ref=e226]: innovatiQ
            - listitem [ref=e227]: Kingroon
            - listitem [ref=e228]: LH
            - listitem [ref=e229]: LONGER
            - listitem [ref=e230]: Lulzbot
            - listitem [ref=e231]: M3D
            - listitem [ref=e232]: MagicMaker
            - listitem [ref=e233]: Mellow
            - listitem [ref=e234]: Meltingplot
            - listitem [ref=e235]: Namma
            - listitem [ref=e236]: OpenEYE
            - listitem [ref=e237]: Orca Arena Printer
            - listitem [ref=e238]: Peopoly
            - listitem [ref=e239]: Phrozen
            - listitem [ref=e240]: Positron 3D
            - listitem [ref=e241]: Pragostroj
            - listitem [ref=e242]: Prusa
            - listitem [ref=e243]: Qidi
            - listitem [ref=e244]: Raise3D
            - listitem [ref=e245]: RatRig
            - listitem [ref=e246]: re3D
            - listitem [ref=e247]: RH3D
            - listitem [ref=e248]: RolohaunDesign
            - listitem [ref=e249]: SecKit
            - listitem [ref=e250]: SeeMeCNC
            - listitem [ref=e251]: Snapmaker
            - listitem [ref=e252]: Sovol
            - listitem [ref=e253]: Tronxy
            - listitem [ref=e254]: TwoTrees
            - listitem [ref=e255]: UltiMaker
            - listitem [ref=e256]: Vivedino
            - listitem [ref=e257]: Volumic
            - listitem [ref=e258]: Voron
            - listitem [ref=e259]: Voxelab
            - listitem [ref=e260]: Vzbot
            - listitem [ref=e261]: Wanhao
            - listitem [ref=e262]: Wanhao France
            - listitem [ref=e263]: WonderMaker
            - listitem [ref=e264]: Z-Bolt
          - paragraph [ref=e265]: Belt printers are not in the list, because they have no plates. Neither are printers whose preset names no process or filament to start with.
      - generic [ref=e266]:
        - heading "Questions" [level=2] [ref=e267]
        - generic [ref=e269]:
          - generic [ref=e270]:
            - heading "Is it free?" [level=3] [ref=e271]
            - paragraph [ref=e272]: Yes. There is no account and nothing to pay for. The source code is open under AGPL-3.0.
          - generic [ref=e273]:
            - heading "Where do my files go?" [level=3] [ref=e274]
            - paragraph [ref=e275]: Nowhere. This browser tab reads them, lays them out and makes the project. The page may connect only to its own site, and it sets no cookies.
          - generic [ref=e276]:
            - heading "Why do more parts fit than in the slicer?" [level=3] [ref=e277]
            - paragraph [ref=e278]: The automatic arrangement of both slicers sees a part as its convex hull, as if a rubber band were stretched around it. PlateNest uses the real outline with its holes, so a part can lie in the notch or the hole of another one. Parts without notches gain little.
          - generic [ref=e279]:
            - heading "Can the parts fuse together?" [level=3] [ref=e280]
            - paragraph [ref=e281]: "The spacing you set stays between the copies, 2 mm if you change nothing, and every layout is checked once more before you see it. Brims and supports are not counted: if you use them, raise the spacing. Print all parts together, layer by layer. For printing them one by one there is no room between them for the print head."
          - generic [ref=e282]:
            - heading "Which slicers and printers does it work with?" [level=3] [ref=e283]
            - paragraph [ref=e284]: Bambu Studio and OrcaSlicer open the project. The list has 454 printer models of 66 makers, from the presets of Bambu Studio 02.09.02.65 and OrcaSlicer 2.5.5.
          - generic [ref=e285]:
            - heading "What is in the project?" [level=3] [ref=e286]
            - paragraph [ref=e287]: "Your parts with their names, the plates with every copy in its place, and the process and filament presets the printer starts with. There is no G-code in it yet: the slicer makes that."
          - generic [ref=e288]:
            - heading "What does the layout not count?" [level=3] [ref=e289]
            - paragraph [ref=e290]: "Brims, skirts, supports and the prime tower. Colours are left to you: every part gets the first filament, and you change that in the slicer. The page does not check whether a part stands well either, so choose its side yourself."
          - generic [ref=e291]:
            - heading "What is BamDude?" [level=3] [ref=e292]
            - paragraph [ref=e293]: A free print manager for Bambu Lab printers that runs on your own server. It looks after the queue, the filament stock and the print archive, and it makes such layouts there too. PlateNest comes from its authors.
  - contentinfo [ref=e294]:
    - generic [ref=e295]:
      - list [ref=e296]:
        - listitem [ref=e297]:
          - link "BamDude" [ref=e298] [cursor=pointer]:
            - /url: https://bamdude.top/?utm_source=platenest&utm_medium=tool&utm_campaign=footer
        - listitem [ref=e299]:
          - link "Source code" [ref=e300] [cursor=pointer]:
            - /url: https://github.com/kainpl/platenest.bamdude.top
        - listitem [ref=e301]:
          - 'link "Licence: AGPL-3.0" [ref=e302] [cursor=pointer]':
            - /url: https://github.com/kainpl/platenest.bamdude.top/blob/main/LICENSE
        - listitem [ref=e303]:
          - text: "The layout engine, platenest:"
          - link "GitHub" [ref=e304] [cursor=pointer]:
            - /url: https://github.com/kainpl/platenest
          - text: ","
          - link "npm" [ref=e305] [cursor=pointer]:
            - /url: https://www.npmjs.com/package/platenest
      - paragraph [ref=e306]: Printer presets from Bambu Studio 02.09.02.65 and OrcaSlicer 2.5.5, both under AGPL-3.0.
      - paragraph [ref=e307]: PlateNest is not connected with Bambu Lab, OrcaSlicer or any maker of printers.
```

# Test source

```ts
  1   | import { readFileSync } from 'node:fs';
  2   | import { expect, type Page, test as base } from '@playwright/test';
  3   | import { openProject } from 'platenest';
  4   | import { en } from '../src/text/en.ts';
  5   | import { uk } from '../src/text/uk.ts';
  6   | import { binary, bracket, lid } from '../tests/shapes.ts';
  7   | 
  8   | const file = (name: string, triangles: ReturnType<typeof bracket>) => ({ name, mimeType: 'model/stl', buffer: Buffer.from(binary(triangles)) });
  9   | const BRACKET = file('bracket.stl', bracket());
  10  | const LID = file('lid.stl', lid());
  11  | 
  12  | /** Every test fails on an error in the console, a broken policy among them, and on a request to anywhere else. */
  13  | const test = base.extend<{ requests: string[] }>({
  14  |   requests: [
  15  |     async ({ page, baseURL }, use) => {
  16  |       const requests: string[] = [];
  17  |       const troubles: string[] = [];
  18  |       page.on('request', (request) => requests.push(request.url()));
  19  |       page.on('requestfailed', (request) => troubles.push(`failed: ${request.url()}`));
  20  |       page.on('response', (response) => response.status() >= 400 && troubles.push(`${response.status()}: ${response.url()}`));
  21  |       page.on('pageerror', (error) => troubles.push(error.message));
  22  |       page.on('console', (message) => ['error', 'warning'].includes(message.type()) && troubles.push(message.text()));
  23  |       await use(requests);
> 24  |       expect(troubles).toEqual([]);
      |                        ^ Error: expect(received).toEqual(expected) // deep equality
  25  |       expect(requests.filter((url) => !url.startsWith(`${baseURL}/`) && !url.startsWith(`blob:${baseURL}/`))).toEqual([]);
  26  |     },
  27  |     { auto: true },
  28  |   ],
  29  | });
  30  | 
  31  | /** Ends the search if it still goes on. */
  32  | async function finish(page: Page, enough: string, download: string) {
  33  |   await expect(page.getByRole('button', { name: download })).toBeEnabled();
  34  |   const button = page.getByRole('button', { name: enough });
  35  |   // it may be over between the question and the press
  36  |   if (await button.isVisible()) await button.click({ timeout: 5_000 }).catch(() => undefined);
  37  |   await expect(button).toBeHidden();
  38  | }
  39  | 
  40  | async function downloaded(page: Page, name: string) {
  41  |   const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
  42  |   return { name: download.suggestedFilename(), project: openProject(new Uint8Array(readFileSync(await download.path()))) };
  43  | }
  44  | 
  45  | const copiesOf = (project: ReturnType<typeof openProject>) => project.plates.map(({ parts }) => parts.reduce((sum, { copies }) => sum + copies, 0));
  46  | 
  47  | test('STL in, project out', async ({ page }) => {
  48  |   await page.goto('/');
  49  |   await expect(page.getByLabel(en.printer.maker).getByRole('option')).not.toHaveCount(1);
  50  |   const dropped = await page.evaluateHandle((bytes) => {
  51  |     const transfer = new DataTransfer();
  52  |     transfer.items.add(new File([new Uint8Array(bytes)], 'bracket.stl'));
  53  |     return transfer;
  54  |   }, [...BRACKET.buffer]);
  55  |   await page.dispatchEvent('body', 'drop', { dataTransfer: dropped });
  56  |   await expect(page.getByRole('status')).toHaveText(en.result.onPlate(34, null));
  57  |   await finish(page, en.result.enough, en.result.download);
  58  | 
  59  |   const { name, project } = await downloaded(page, en.result.download);
  60  |   expect(name).toBe('bracket – 34.3mf');
  61  |   expect(project.settings.printer_settings_id).toBe('Bambu Lab P1S 0.4 nozzle');
  62  |   expect(copiesOf(project)).toEqual([34]);
  63  | });
  64  | 
  65  | test('60 + 40 copies in Ukrainian', async ({ page }) => {
  66  |   await page.goto('/uk/');
  67  |   await page.locator('input[type=file]').setInputFiles([BRACKET, LID]);
  68  |   await page.getByLabel(uk.mode.count).check();
  69  |   await page.getByLabel(uk.parts.copiesOf('bracket.stl')).fill('60');
  70  |   await page.getByLabel(uk.parts.copiesOf('lid.stl')).fill('40');
  71  |   await finish(page, uk.result.enough, uk.result.download);
  72  | 
  73  |   const { project } = await downloaded(page, uk.result.download);
  74  |   await expect(page.getByRole('status')).toHaveText(uk.result.onPlates(100, project.plates.length));
  75  |   const copies = Object.fromEntries(['bracket', 'lid'].map((part) => [part, project.plates.flatMap(({ parts }) => parts).reduce((sum, { name, copies: n }) => sum + (name === part ? n : 0), 0)]));
  76  |   expect(copies).toEqual({ bracket: 60, lid: 40 });
  77  | });
  78  | 
  79  | test('a plain bed uses Sparrow', async ({ page, requests }) => {
  80  |   await page.goto('/');
  81  |   await page.getByLabel(en.printer.maker).selectOption('Creality');
  82  |   await page.getByLabel(en.printer.model).selectOption({ label: 'K1' });
  83  |   await page.locator('input[type=file]').setInputFiles(BRACKET);
  84  |   // the first layouts, without Sparrow, end at 23
  85  |   const copies = async () => parseInt((await page.getByRole('status').textContent())!, 10);
  86  |   await expect.poll(copies, { timeout: 8000 }).toBeGreaterThan(23);
  87  |   await finish(page, en.result.enough, en.result.download);
  88  |   expect(requests.filter((url) => url.endsWith('.wasm'))).toHaveLength(1);
  89  |   const { project } = await downloaded(page, en.result.download);
  90  |   expect(project.settings.printer_settings_id).toBe('Creality K1 (0.4 nozzle)');
  91  |   expect(copiesOf(project)).toEqual([await copies()]);
  92  | });
  93  | 
  94  | test('a phone-sized window has no sideways scroll', async ({ page }) => {
  95  |   await page.setViewportSize({ width: 360, height: 740 });
  96  |   await page.goto('/uk/');
  97  |   const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  98  |   expect(await overflow()).toBe(0);
  99  |   await page.locator('input[type=file]').setInputFiles([BRACKET, LID]);
  100 |   await expect(page.getByRole('button', { name: uk.result.download })).toBeEnabled();
  101 |   expect(await overflow()).toBe(0);
  102 | });
  103 | 
  104 | test.describe('without JavaScript', () => {
  105 |   test.use({ javaScriptEnabled: false });
  106 |   test('the text is there', async ({ page }) => {
  107 |     await page.goto('/uk/');
  108 |     await expect(page.getByRole('heading', { level: 1 })).toHaveText(uk.title);
  109 |     for (const { question, answer } of uk.about.questions) {
  110 |       await expect(page.getByRole('heading', { name: question })).toBeVisible();
  111 |       await expect(page.getByText(answer)).toBeVisible();
  112 |     }
  113 |   });
  114 | });
  115 | 
```