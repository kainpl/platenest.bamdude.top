import listed from '../ui/makers.json' with { type: 'json' };

/** 1.5 and not 1.50, one digit at most. */
const mm = (number: number) => String(Math.round(number * 10) / 10);

const copies = (count: number) => (count === 1 ? '1 copy' : `${count} copies`);

const { models, makers } = listed;
const custom = 'Custom printer (your bed size)';
const studio = `Bambu Studio ${listed.sources.bambuStudio.slice(1)}`;
const orca = `OrcaSlicer ${listed.sources.orcaSlicer.slice(1)}`;

export const en = {
  head: {
    title: 'PlateNest – free online STL nesting for 3D printing',
    card: 'Free STL nesting in the browser, for Bambu Studio and OrcaSlicer',
    description: 'Free nesting of STL parts by their real outline, right in the browser. Get a .3mf project for Bambu Studio or OrcaSlicer. No upload, no account.',
  },
  title: 'Fit more parts on every plate',
  lead: 'Drop your STL files. PlateNest nests them by their real outline and gives you a project for Bambu Studio or OrcaSlicer.',
  privacy: 'Your files stay in this browser. Nothing is uploaded.',
  nav: { languages: 'Language', source: 'Source code on GitHub' },
  parts: {
    title: 'Parts',
    choose: 'Choose STL files',
    drop: 'or drop them anywhere on this page',
    dropNow: 'Drop the files to add them',
    reading: 'Reading…',
    size: (x: number, y: number, z: number) => `${mm(x)} × ${mm(y)} × ${mm(z)} mm`,
    remove: (name: string) => `Remove ${name}`,
    orientationOf: (name: string) => `Orientation of ${name}`,
    orientations: {
      as_is: 'As in the file',
      'x+90': 'Turn 90° about X',
      'x-90': 'Turn −90° about X',
      'y+90': 'Turn 90° about Y',
      'y-90': 'Turn −90° about Y',
      x180: 'Upside down',
    },
    counts: { set: 'In a set', wanted: 'Copies' },
    inSet: (name: string) => `${name} in a set`,
    copiesOf: (name: string) => `Copies of ${name}`,
    wrongCount: (most: number) => `A whole number from 1 to ${most}`,
    tooManyCopies: (most: number) => `At most ${most} copies together. Lower the numbers.`,
    tooManyParts: (most: number, left: number) => `At most ${most} different parts. Files left out: ${left}.`,
    faults: {
      empty: 'There are no triangles in it.',
      not_stl: 'This is not an STL file.',
      damaged: 'The file is damaged or cut off.',
      too_large: 'Too large for the browser: up to 100 MB fits.',
      crashed: 'The browser could not read it. Reload the page and try again. It may be too large for this device.',
    },
    tooTall: (height: number) => `Too tall: this printer prints up to ${mm(height)} mm high. Turn the part or choose another printer.`,
    noEdge: (free: number, canLower: boolean) =>
      `Does not fit: ${mm(free)} mm along the edge of the plate stays free. ${canLower ? 'Lower the spacing, turn the part' : 'Turn the part'} or choose another printer.`,
    refusals: {
      too_large: 'Does not fit on this plate. Turn the part or choose another printer.',
      empty_mesh: 'Has no area to lay on the plate.',
    },
  },
  mode: {
    title: 'What to make',
    fill: 'Fill a plate',
    count: 'This many copies',
    hints: {
      fill: 'As many copies as one plate holds. Several parts make a set, and only whole sets are placed.',
      count: 'All the copies you ask for, on as few plates as possible.',
    },
  },
  printer: {
    title: 'Printer',
    maker: 'Maker',
    custom,
    model: 'Model',
    size: 'Nozzle size',
    millimetres: (size: number) => `${size} mm`,
    nozzle: 'Print with',
    left: 'Left nozzle',
    right: 'Right nozzle',
    sides: { width: 'Width X, mm', depth: 'Depth Y, mm', height: 'Height Z, mm' },
    sidesHint: 'What the nozzle reaches: a rectangle with the zero point at its front left corner.',
    wrongSide: (least: number, most: number) => `A number from ${least} to ${most}`,
    failed: 'The printer profile did not load. If this does not help, reload the page.',
    retry: 'Try again',
  },
  options: {
    title: 'Layout',
    spacing: 'Spacing, mm',
    spacingHint: 'Between the parts. Half of it stays free along the edge of the plate.',
    wrongSpacing: (most: number) => `A number from 0 to ${most}`,
    turn: 'Turns',
    turns: { 90: 'By 90°', 180: 'Only by 180°', 0: 'Do not turn' },
    straighten: 'Straighten parts',
    straightenHint: 'A part drawn at an angle is also tried lying straight, and the denser layout is kept.',
    straightenOff: 'Works with turns by 90°.',
  },
  result: {
    title: 'Plates',
    waiting: {
      empty: 'Add a part to see how many fit.',
      reading: 'Reading the files…',
      printer: 'Waiting for the printer profile…',
      wrong: 'Correct the marked number to get a layout.',
    },
    searching: 'Looking for a layout…',
    searchingLong: 'Looking for a layout… With this many different parts it can take a minute or two.',
    oneMore: 'Looking for one more…',
    fewerPlates: 'Looking for fewer plates…',
    tighter: 'Looking for a tighter layout…',
    enough: 'Enough',
    onPlate: (count: number, sets: number | null) =>
      `${copies(count)} on a plate${sets === null ? '' : `, ${sets === 1 ? '1 full set' : `${sets} full sets`}`}`,
    onPlates: (count: number, plates: number) => `${copies(count)} on ${plates} plates`,
    plate: (number: number, all: number) => `Plate ${number} of ${all}`,
    plateWith: (number: number, all: number, count: number) => `Plate ${number} of ${all}: ${copies(count)}`,
    emptyPlate: 'Empty plate',
    previous: 'Previous plate',
    next: 'Next plate',
    view: (width: number, depth: number) => `${mm(width)} × ${mm(depth)} mm from above, the front at the bottom.`,
    hatched: 'Nothing can be printed on the hatched area.',
    skirt: (edge: number) => `A strip of ${mm(edge)} mm along the edge stays free: the profile of this printer draws a skirt there.`,
    tooManyPlates: (plates: number, most: number) =>
      `That makes ${plates} plates, and a project for Bambu Studio or OrcaSlicer takes at most ${most}. Lower the numbers and make the rest as a second project.`,
    download: 'Download the project (.3mf)',
    preparing: 'Preparing the file…',
    notSaved: 'The file could not be made: the browser may be out of memory. Try smaller files.',
    studioOnly: 'OrcaSlicer does not have this printer. Open the project in Bambu Studio.',
    check:
      'Check the filament and the process in the slicer: the project carries the printer’s default ones. If your slicer does not have this printer, it warns but still opens the project. Add the printer first to avoid that.',
    checkCustom:
      'The project carries a general profile of OrcaSlicer with your bed size, and its start G-code does not know your machine. Before you slice, choose your own printer, process and filament in the slicer. The parts stay in their places if its bed has the same size.',
    notCounted: 'Brims and supports are not counted. If you use them, raise the spacing.',
    brim: (width: number) =>
      `The profile of this printer draws a brim of ${mm(width)} mm around every part. Raise the spacing to ${mm(2 * width)} mm or turn the brim off in the slicer, or the parts come off joined together.`,
    supports: 'The profile of this printer makes supports by itself. They are not counted: raise the spacing or turn them off in the slicer.',
    unsafe: 'This layout did not pass the final check, so there is no file. Change the spacing or the turns.',
    crashed: 'The search stopped, maybe because the browser is out of memory. Reload the page or try smaller files.',
    bamdude:
      'Printing on several Bambu Lab printers? BamDude does this layout on your own server and also runs the queue, the filament stock and the print archive. Free and open source.',
    meet: 'Meet BamDude',
    noneFits: 'None of these parts fits this printer. The reason is next to each part.',
    setTooLarge: 'One full set does not fit on a plate. Choose “This many copies”.',
  },
  about: {
    what: {
      title: 'What it does',
      text: 'PlateNest fills build plates with copies of your STL parts. It turns the copies and fits them into each other’s free corners, by the outline the parts really have from above. You get a project with every copy in its place, ready to slice.',
    },
    how: {
      title: 'How to use it',
      steps: [
        { title: 'Add your STL files', text: 'One part or a whole set. If a part does not lie in the file the way it should be printed, turn it in the list.' },
        { title: 'Choose the printer', text: 'The size of the plate, the areas it cannot print on and the height come from the slicers’ own presets. The layout starts by itself.' },
        { title: 'Download the project', text: 'Open the .3mf in Bambu Studio or OrcaSlicer, check the filament and slice.' },
      ],
    },
    example: {
      title: (ours: number, theirs: number) => `${ours} brackets on a plate instead of ${theirs}`,
      text: 'An L-shaped bracket of 60 × 50 mm on a Bambu Lab P1S with a 0.4 mm nozzle, 2 mm between the parts everywhere. For the slicers this is the best plate of several runs of their automatic arrangement, with turning allowed.',
      layout: 'Laid out by',
      copies: 'Copies on a plate',
      picture: (count: number) => `Plate of a P1S with ${count} brackets nested into each other`,
      boxes: 'Plain shapes gain little: the same plate holds 35 boxes of 40 × 40 mm here, 35 in OrcaSlicer and 30 in Bambu Studio.',
      measured: 'Measured on 30 December 2026 with the slicers’ command line: --arrange 1 --allow-rotations.',
    },
    printers: {
      title: 'Printers',
      text: `${models} models of ${makers.length} makers. The presets of Bambu Lab printers come from ${studio}, all the others from ${orca}.`,
      custom: `Your printer is not here, or you built it yourself? Choose “${custom}” as the maker, then the firmware (Klipper, Marlin, RepRapFirmware or Repetier), and type the size of the bed.`,
      missing: 'Belt printers are not in the list, because they have no plates. Neither are printers whose preset names no process or filament to start with, or whose preset OrcaSlicer itself refuses to slice.',
    },
    questionsTitle: 'Questions',
    questions: [
      { question: 'Is it free?', answer: 'Yes. There is no account and nothing to pay for. The source code is open under AGPL-3.0.' },
      {
        question: 'Where do my files go?',
        answer: 'Nowhere. This browser tab reads them, lays them out and makes the project. The printer and the options you chose are remembered in this browser, your parts are not.',
      },
      {
        question: 'Does the page count its visitors?',
        answer:
          'Yes. Cloudflare, which delivers the page, counts visits without cookies. Google Analytics starts only if you allow it, and then it sets cookies. You can change your answer at the bottom of the page. Neither of them gets your files or their names.',
      },
      {
        question: 'Why do more parts fit than in the slicer?',
        answer:
          'The automatic arrangement of both slicers sees a part as its convex hull, as if a rubber band were stretched around it. PlateNest uses the real outline with its holes, so a part can lie in the notch or the hole of another one. Parts without notches gain little.',
      },
      {
        question: 'Can the parts fuse together?',
        answer:
          'The spacing you set stays between the copies, 2 mm if you change nothing, and every layout is checked once more before you see it. Brims and supports are not counted: if you use them, raise the spacing. Print all parts together, layer by layer. For printing them one by one there is no room between them for the print head.',
      },
      {
        question: 'Which slicers and printers does it work with?',
        answer: `Bambu Studio and OrcaSlicer open the project. The list has ${models} printer models of ${makers.length} makers, from the presets of ${studio} and ${orca}. For any other one, type the size of its bed.`,
      },
      {
        question: 'What is in the project?',
        answer: 'Your parts with their names, the plates with every copy in its place, and the process and filament presets the printer starts with. There is no G-code in it yet: the slicer makes that.',
      },
      {
        question: 'What does the layout not count?',
        answer:
          'Brims, supports and the prime tower. A skirt does count: where the profile of a printer draws one, a strip along the edge stays free for it. Colours are left to you: every part gets the first filament, and you change that in the slicer. The page does not check whether a part stands well either, so choose its side yourself.',
      },
      {
        question: 'What is BamDude?',
        answer:
          'A free print manager for Bambu Lab printers that runs on your own server. It looks after the queue, the filament stock and the print archive, and it makes such layouts there too. PlateNest comes from its authors.',
      },
    ],
  },
  consent: {
    title: 'Visitor statistics',
    text: 'May Google Analytics count how this page is used? It sets cookies. It never gets your files or their names.',
    yes: 'Allow',
    no: 'Do not allow',
    change: 'Visitor statistics',
  },
  footer: {
    source: 'Source code',
    licence: 'Licence: AGPL-3.0',
    engine: 'The layout engine, platenest:',
    presets: `Printer presets from ${studio} and ${orca}, both under AGPL-3.0.`,
    independent: 'PlateNest is not connected with Bambu Lab, OrcaSlicer or any maker of printers.',
  },
};
