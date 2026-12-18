// Week by week texts for pregnancy mode. Pure data, no imports.
// Sources: standard obstetrics textbooks and public health service pages on fetal development.
// All sizes and weights are approximate. They are typical values and vary between pregnancies.
// Up to week 19 the length is crown to rump. From week 20 it is head to heel.
// Text keys are English. The card passes them through t(). German lives in src/lib/i18n/de/core.ts.

export const WEEK_MIN = 4;
export const WEEK_MAX = 40;

/** Typical [length in cm, weight in g] per completed week. */
const SIZES: Record<number, [number, number]> = {4:[0.1,0],5:[0.2,0],6:[0.6,0],7:[1,1],8:[1.6,1],9:[2.3,2],10:[3.1,4],11:[4.1,7],12:[5.4,14],13:[7.4,23],14:[8.7,43],15:[10.1,70],16:[11.6,100],17:[13,140],18:[14.2,190],19:[15.3,240],20:[25.6,300],21:[26.7,360],22:[27.8,430],23:[28.9,500],24:[30,600],25:[34.6,660],26:[35.6,760],27:[36.6,875],28:[37.6,1000],29:[38.6,1150],30:[39.9,1320],31:[41.1,1500],32:[42.4,1700],33:[43.7,1920],34:[45,2150],35:[46.2,2380],36:[47.4,2620],37:[48.6,2860],38:[49.8,3080],39:[50.7,3290],40:[51.2,3460]};

interface Group { from: number; to: number; thing: string; development: string; experience: string }

const GROUPS: Group[] = [
  { from: 4, to: 5, thing: "a sesame seed",
    development: "The embryo settles into the lining of the uterus. The first cell layers form and later become the organs.",
    experience: "Many people notice nothing yet. Some feel tired or have tender breasts." },
  { from: 6, to: 7, thing: "a pea",
    development: "The heart starts to beat and the neural tube closes. Small buds appear that later become arms and legs.",
    experience: "Nausea, tiredness and a frequent need to urinate often begin around now." },
  { from: 8, to: 9, thing: "a raspberry",
    development: "All major organs have started to form. Fingers and toes begin to take shape.",
    experience: "Many people feel nauseous, dislike certain foods or have mood swings." },
  { from: 10, to: 11, thing: "a strawberry",
    development: "The embryo is now called a fetus. Fingers and toes separate and the face takes shape.",
    experience: "Many people feel very tired. Nausea often peaks around now." },
  { from: 12, to: 13, thing: "a lime",
    development: "Reflexes appear and the fetus may open and close its fists. The kidneys begin to make urine.",
    experience: "Nausea and tiredness often ease, and many people get more energy." },
  { from: 14, to: 15, thing: "an apple",
    development: "The fetus moves in small ways, and fine hair called lanugo grows on the skin. The neck becomes more defined.",
    experience: "Many people feel better now. Some notice a growing belly or a mild pull in the lower belly." },
  { from: 16, to: 17, thing: "an avocado",
    development: "The skeleton hardens from cartilage into bone. The fetus can make facial expressions and may hear sounds.",
    experience: "Some people feel the first faint flutters, often described as bubbles. Many notice a bigger appetite." },
  { from: 18, to: 19, thing: "a bell pepper",
    development: "A protective coating called vernix begins to cover the skin. The nervous system keeps maturing.",
    experience: "Many people feel movements more clearly. Backache and dizziness can occur." },
  { from: 20, to: 21, thing: "a banana",
    development: "The fetus swallows amniotic fluid and sleeps and wakes in cycles. Eyebrows and hair grow.",
    experience: "Movements are often clear now, and many people have a detailed ultrasound around this time. Heartburn and leg cramps are common." },
  { from: 22, to: 23, thing: "a papaya",
    development: "The senses develop. The fetus reacts to sound and touch, and the lungs build their branching airways.",
    experience: "Many people feel regular kicks. Swollen ankles and stretch marks are common." },
  { from: 24, to: 25, thing: "an ear of corn",
    development: "The lungs begin to make surfactant, which later helps them open after birth. The face looks fully formed.",
    experience: "Many people have back pain or trouble sleeping. Some notice practice contractions." },
  { from: 26, to: 27, thing: "a head of lettuce",
    development: "The eyes can open and the fetus blinks. Brain activity grows quickly.",
    experience: "Some people feel the baby's hiccups as small rhythmic taps. Sleep often gets harder." },
  { from: 28, to: 29, thing: "a cauliflower",
    development: "The fetus builds up fat and the brain grows fast. Babies born now often do well with intensive care.",
    experience: "Many people feel more tired or short of breath and have heartburn. Some get restless legs." },
  { from: 30, to: 31, thing: "a cabbage",
    development: "The bones keep hardening and the fetus gains weight steadily. Many fetuses turn head down in the coming weeks.",
    experience: "Many people feel short of breath and need to urinate often. Practice contractions can become more noticeable." },
  { from: 32, to: 33, thing: "a pineapple",
    development: "The fetus practices breathing movements. The fingernails reach the fingertips.",
    experience: "Many people have less room for the stomach and bladder. Heartburn and trouble sleeping are common." },
  { from: 34, to: 35, thing: "a cantaloupe melon",
    development: "The lungs and the nervous system keep maturing. Most fetuses lie head down by now.",
    experience: "Many people feel pressure in the pelvis and tire fast. Some notice swelling in the hands and feet." },
  { from: 36, to: 37, thing: "a honeydew melon",
    development: "The fetus may sink lower into the pelvis. Most organs are ready for life outside the womb.",
    experience: "Many people breathe easier once the baby sinks, but feel more pressure on the bladder. Practice contractions are common." },
  { from: 38, to: 40, thing: "a small pumpkin",
    development: "From week 37 a baby counts as term. It keeps gaining fat and the lungs finish maturing.",
    experience: "Many people feel ready and tired at the same time. Only a small share of babies arrive on the due date." },
];

export interface WeekContent {
  week: number;
  cm: number;
  g: number;
  thing: string;
  development: string;
  experience: string;
}

/** Texts for a completed pregnancy week, or null outside weeks 4 to 40. */
export function weekContent(week: number): WeekContent | null {
  if (!Number.isInteger(week) || week < WEEK_MIN || week > WEEK_MAX) return null;
  const grp = GROUPS.find((x) => week >= x.from && week <= x.to);
  const size = SIZES[week];
  if (!grp || !size) return null;
  return { week, cm: size[0], g: size[1], thing: grp.thing, development: grp.development, experience: grp.experience };
}

/** Keeps a week inside the range that has texts. */
export function clampWeek(week: number): number {
  return Math.min(WEEK_MAX, Math.max(WEEK_MIN, Math.trunc(week)));
}

/** Every English text of the groups. Used by tests to check the German file. */
export function allGroupStrings(): string[] {
  return GROUPS.flatMap((x) => [x.thing, x.development, x.experience]);
}
