import type { Dictionary } from './index.ts';

const mm = (number: number) => String(Math.round(number * 10) / 10).replace('.', ',');

const plural = new Intl.PluralRules('uk');
/** 1 копія, 2 копії, 5 копій. */
const counted = (count: number, one: string, few: string, many: string) => {
  const form = plural.select(count);
  return `${count} ${form === 'one' ? one : form === 'few' ? few : many}`;
};

export const uk: Dictionary = {
  title: 'Більше деталей на кожному столі',
  lead: 'Киньте сюди STL. PlateNest вкладе деталі одна в одну за справжнім контуром і віддасть проєкт для Bambu Studio чи OrcaSlicer.',
  privacy: 'Файли лишаються у вашому браузері. Нічого не завантажується на сервер.',
  nav: { languages: 'Мова', source: 'Код на GitHub' },
  parts: {
    title: 'Деталі',
    choose: 'Оберіть файли STL',
    drop: 'або перетягніть їх будь-куди на цю сторінку',
    dropNow: 'Відпустіть файли, щоб додати їх',
    reading: 'Читаємо…',
    size: (x, y, z) => `${mm(x)} × ${mm(y)} × ${mm(z)} мм`,
    remove: (name) => `Прибрати ${name}`,
    orientationOf: (name) => `Орієнтація ${name}`,
    orientations: {
      as_is: 'Як у файлі',
      'x+90': 'Повернути на 90° навколо X',
      'x-90': 'Повернути на −90° навколо X',
      'y+90': 'Повернути на 90° навколо Y',
      'y-90': 'Повернути на −90° навколо Y',
      x180: 'Догори дном',
    },
    counts: { set: 'У комплекті', wanted: 'Копій' },
    inSet: (name) => `${name} у комплекті`,
    copiesOf: (name) => `Кількість копій ${name}`,
    wrongCount: (most) => `Ціле число від 1 до ${most}`,
    tooManyCopies: (most) => `Щонайбільше ${most} копій разом. Зменште кількість.`,
    tooManyParts: (most, left) => `Щонайбільше ${most} різних деталей. Не додано файлів: ${left}.`,
    faults: {
      empty: 'У ньому немає трикутників.',
      not_stl: 'Це не файл STL.',
      damaged: 'Файл пошкоджений або обрізаний.',
      too_large: 'Завеликий для браузера: вміщується до 100 МБ.',
      crashed: 'Браузер не зміг його прочитати. Можливо, він завеликий для цього пристрою.',
    },
    tooTall: (height) => `Зависока: цей принтер друкує до ${mm(height)} мм заввишки. Поверніть деталь або оберіть інший принтер.`,
    refusals: {
      too_large: 'Не вміщується на цей стіл. Поверніть деталь або оберіть інший принтер.',
      empty_mesh: 'Не має площі, якою лягла б на стіл.',
    },
  },
  mode: {
    title: 'Що зробити',
    fill: 'Заповнити стіл',
    count: 'Потрібна кількість',
    hints: {
      fill: 'Стільки копій, скільки вміщує один стіл. Кілька деталей утворюють комплект, і лягають лише цілі комплекти.',
      count: 'Усі потрібні копії на якнайменшій кількості столів.',
    },
  },
  printer: {
    title: 'Принтер',
    maker: 'Виробник',
    model: 'Модель',
    size: 'Діаметр сопла',
    millimetres: (size) => `${String(size).replace('.', ',')} мм`,
    nozzle: 'Друкувати',
    left: 'Лівим соплом',
    right: 'Правим соплом',
    failed: 'Профіль принтера не завантажився.',
    retry: 'Спробувати ще раз',
  },
  options: {
    title: 'Розкладка',
    spacing: 'Відступ, мм',
    wrongSpacing: (most) => `Число від 0 до ${most}`,
    turn: 'Поворот',
    turns: { 90: 'По 90°', 180: 'Лише на 180°', 0: 'Не повертати' },
    straighten: 'Вирівнювати деталі',
    straightenHint: 'Деталь, намальовану під кутом, також пробуємо покласти рівно й лишаємо щільнішу розкладку.',
    straightenOff: 'Працює з поворотом по 90°.',
  },
  result: {
    copies: (count) => counted(count, 'копія', 'копії', 'копій'),
    noneFits: 'Жодна з цих деталей не підходить для цього принтера. Причину написано біля кожної.',
    setTooLarge: 'Повний комплект не вміщується на один стіл. Оберіть «Потрібна кількість».',
  },
};
