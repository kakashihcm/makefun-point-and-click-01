// The Clockwork Lighthouse — a point-and-click night watch.
// Click to walk. Pick a verb (Look / Use / Talk), click hotspots, use inventory
// items on the world, and relight the great lamp before the Meridian Star
// reaches the rocks. Original game, art and names; no network, no assets.

import {
  drawLampRoom, drawCottage, drawDock, drawTitleScene,
  drawWren, drawItemIcon, drawPortrait,
} from './paint.js';

const W = 1280;
const H = 800;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shotMode = params.get('shot') || '';

const ITEM_NAMES = {
  key: 'Brass key',
  oil: 'Oil can',
  cloth: 'Lens cloth',
  matches: 'Matches',
  crank: 'Crank handle',
};

const SCENE_NAMES = {
  lamp: 'The Lamp Room',
  cottage: "Keeper's Cottage",
  dock: 'The Rocky Dock',
};

// Where Wren's feet rest in each scene, and how far she may walk.
const FLOORS = {
  lamp: { feetY: 648, minX: 120, maxX: 1160 },
  cottage: { feetY: 652, minX: 110, maxX: 1170 },
  dock: { feetY: 700, minX: 250, maxX: 1180 },
};

const st = {
  scene: 'lamp',
  started: false,
  ended: false,
  lit: false,
  oiled: false,
  clean: false,
  wound: false,
  crankFitted: false,
  cabinetOpen: false,
  crateOpen: false,
  tookKey: false,
  tookOil: false,
  tookCloth: false,
  tookMatches: false,
  tookCrank: false,
  maraTalks: 0,
  moves: 0,
  startedAt: 0,
};

const hero = { x: 430, facing: 1, targetX: null, walkPhase: 0, pending: null };
let inventory = [];
let selectedItem = null;
let verb = 'use';
let hover = null;
let dialogue = null;
let dialogueQueue = [];
let toast = null;
let mouse = { x: -99, y: -99 };
let simT = 0;

// ---------------------------------------------------------------- hotspots
function hotspots() {
  if (st.scene === 'lamp') {
    return [
      { id: 'lens', name: 'Great lens', x: 528, y: 178, w: 224, h: 292, walkX: 640 },
      { id: 'reservoir', name: 'Oil reservoir', x: 556, y: 492, w: 168, h: 118, walkX: 640 },
      { id: 'gears', name: 'Clockwork gears', x: 812, y: 150, w: 268, h: 300, walkX: 920 },
      { id: 'chart', name: 'Chart table', x: 92, y: 420, w: 262, h: 96, walkX: 250 },
      { id: 'window', name: 'Storm window', x: 66, y: 108, w: 196, h: 330, walkX: 230 },
      { id: 'coat', name: "Keeper's oilskin", x: 344, y: 232, w: 96, h: 224, walkX: 400 },
      { id: 'barometer', name: 'Barometer', x: 1096, y: 300, w: 96, h: 96, walkX: 1080 },
      { id: 'stairs', name: 'Stairs down', x: 36, y: 600, w: 210, h: 80, walkX: 150, exit: 'cottage', enterX: 330 },
    ];
  }
  if (st.scene === 'cottage') {
    return [
      { id: 'mara', name: 'Keeper Mara', x: 852, y: 438, w: 340, h: 150, walkX: 800 },
      { id: 'cabinet', name: st.cabinetOpen ? 'Open cabinet' : 'Locked cabinet', x: 800, y: 236, w: 196, h: 252, walkX: 850 },
      { id: 'keyhook', name: 'Key hook', x: 1030, y: 294, w: 66, h: 96, walkX: 1010 },
      { id: 'table', name: 'Supper table', x: 466, y: 404, w: 310, h: 118, walkX: 620 },
      { id: 'clothline', name: 'Drying line', x: 596, y: 188, w: 204, h: 118, walkX: 690 },
      { id: 'stove', name: 'Iron stove', x: 60, y: 392, w: 176, h: 220, walkX: 250 },
      { id: 'cat', name: 'Biscuit the cat', x: 216, y: 606, w: 170, h: 66, walkX: 340 },
      { id: 'stairsup', name: 'Stairs to the lamp', x: 248, y: 292, w: 112, h: 320, walkX: 320, exit: 'lamp', enterX: 210 },
      { id: 'door', name: 'Door to the dock', x: 1124, y: 264, w: 132, h: 352, walkX: 1090, exit: 'dock', enterX: 300 },
    ];
  }
  return [
    { id: 'crate', name: st.crateOpen ? 'Open crate' : 'Supply crate', x: 246, y: 590, w: 104, h: 86, walkX: 380 },
    { id: 'ship', name: 'Meridian Star', x: 780, y: 280, w: 330, h: 200, walkX: 760 },
    { id: 'lantern', name: 'Dock lantern', x: 1112, y: 456, w: 84, h: 100, walkX: 1080 },
    { id: 'gulls', name: 'Storm gulls', x: 520, y: 160, w: 560, h: 130, walkX: 700 },
    { id: 'rocks', name: 'The rocks', x: 880, y: 640, w: 360, h: 90, walkX: 940 },
    { id: 'towerdoor', name: 'Cottage door', x: 116, y: 552, w: 88, h: 162, walkX: 300, exit: 'cottage', enterX: 1060 },
  ];
}

// ---------------------------------------------------------------- dialogue
function say(who, text, seconds = 4.6) {
  dialogueQueue.push({ who, text, seconds });
  if (!dialogue) nextLine();
}
function nextLine() {
  dialogue = dialogueQueue.shift() || null;
  if (dialogue) {
    dialogue.until = simT + dialogue.seconds;
    statusEl.textContent = dialogue.text;
  }
}
function narrate(text) {
  say('wren', text);
}

// ---------------------------------------------------------------- sound
let audio = null;
function ensureAudio() {
  if (audio || shotMode) return;
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
  } catch { audio = null; }
}
function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  if (!audio) return;
  const t0 = audio.currentTime + when;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.05),
  step: () => tone(140, 0.05, 'sine', 0.02),
  pickup: () => { tone(784, 0.12, 'triangle', 0.07); tone(1175, 0.16, 'triangle', 0.07, 0.09); },
  unlock: () => { tone(392, 0.1, 'square', 0.04); tone(587, 0.14, 'square', 0.04, 0.1); },
  pour: () => tone(220, 0.5, 'sine', 0.05),
  wind: () => { for (let i = 0; i < 6; i++) tone(330 + i * 60, 0.09, 'triangle', 0.05, i * 0.11); },
  strike: () => tone(1560, 0.08, 'sawtooth', 0.03),
  lit: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.08, i * 0.14)); },
  thunder: () => {
    if (!audio) return;
    const len = audio.sampleRate * 1.4;
    const buf = audio.createBuffer(1, len, audio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = audio.createBufferSource();
    src.buffer = buf;
    const g = audio.createGain();
    g.gain.value = 0.16;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    src.connect(filter).connect(g).connect(audio.destination);
    src.start();
  },
};

// ---------------------------------------------------------------- objective
function objective() {
  if (st.lit) return 'The beacon burns. The Meridian Star is turning away from the rocks.';
  const missing = [];
  if (!st.oiled) missing.push('fill the reservoir with oil');
  if (!st.clean) missing.push('clean the sooty lens');
  if (!st.wound) missing.push('wind the clockwork');
  if (missing.length === 0) return 'All is ready — light the lamp with the matches!';
  return 'Relight the great lamp: oil · clean lens · wind clockwork — then a match.';
}

function give(item) {
  if (!inventory.includes(item)) inventory.push(item);
  toast = { text: `Picked up: ${ITEM_NAMES[item]}`, until: simT + 2.6 };
  sfx.pickup();
}
function take(item) {
  inventory = inventory.filter((i) => i !== item);
  if (selectedItem === item) selectedItem = null;
}
function has(item) { return inventory.includes(item); }

// ---------------------------------------------------------------- interactions
function interact(hs) {
  st.moves++;
  const item = selectedItem;
  const v = verb;
  selectedItem = null;

  if (hs.exit && !item && v === 'use') {
    st.scene = hs.exit;
    hero.x = hs.enterX;
    hero.facing = hs.enterX < 640 ? 1 : -1;
    hero.targetX = null;
    sfx.click();
    return;
  }

  const look = (text) => narrate(text);

  switch (hs.id) {
    case 'lens':
      if (item === 'cloth') {
        if (st.clean) return look('The lens already shines like bottled moonlight.');
        st.clean = true;
        narrate('Round and round with the lens cloth… there. Every prism clear. The light will carry for miles now.');
        sfx.pickup();
      } else if (item === 'matches') return lightLamp();
      else if (item) return look(`The ${ITEM_NAMES[item].toLowerCase()} won't help the lens. A soft cloth would.`);
      else if (v === 'talk') return look('"Come on, old girl. One more night." The lamp says nothing, but the gears tick.');
      else return look(st.lit
        ? 'The great lens throws the flame across the whole bay. Beautiful.'
        : st.clean
          ? 'Clean prisms, dark heart. It only needs oil, winding, and a flame.'
          : 'Soot films every prism. Even lit, this lens would only glow like a coal. It needs a proper clean.');
    case 'reservoir':
      if (item === 'oil') {
        if (st.oiled) return look('The reservoir is already brimming. Save the rest for tomorrow night.');
        st.oiled = true;
        take('oil');
        narrate('Glug, glug, glug… the gauge climbs to FULL. Lamp oil, sweet as honey.');
        sfx.pour();
      } else if (item) return look('Only lamp oil belongs in the reservoir.');
      else return look(st.oiled
        ? 'Full to the brim. The wick drinks deep.'
        : 'Bone dry. The gauge needle rests on EMPTY. Keeper Mara keeps the oil can locked in the cottage cabinet.');
    case 'gears':
      if (item === 'crank') {
        if (st.wound) return look('The clockwork is wound tight and turning sweetly.');
        st.crankFitted = true;
        st.wound = true;
        narrate('The crank fits the socket. Click… click… click-click-click! The whole tower hums as the gears take up the turning.');
        sfx.wind();
      } else if (item) return look('The gears want their crank handle, nothing else.');
      else if (v === 'use' && st.crankFitted && !st.wound) {
        st.wound = true;
        narrate('I wind the crank until the spring sings. The lens carriage begins its slow turn.');
        sfx.wind();
      } else return look(st.wound
        ? 'The clockwork turns the lens carriage, steady as a heartbeat.'
        : 'The great gears are still. Without winding, the lens cannot turn — and a still beam warns no one. The crank handle is missing…');
    case 'chart':
      return look('The chart shows the reef in angry red ink. The Meridian Star\'s course crosses it dead-on. Logbook, last entry: "Storm rising. Lamp lit at dusk. — M."');
    case 'window':
      return look(st.lit
        ? 'Through the rain: the Meridian Star, lights bright, bow swinging away from the reef. We did it.'
        : 'There she is — the Meridian Star, deck lamps blazing, steering straight for the rocks. She cannot see the reef without our light!');
    case 'coat':
      return look('Keeper Mara\'s oilskin, still damp from her last watch. She has kept this light for forty years. Tonight it is my turn.');
    case 'barometer':
      return look('The needle points at STORM, and falling. The glass trembles with every gust.');
    case 'stairs':
      return look('Down to the cottage, where Keeper Mara rests. Mind the third step — it creaks like a gull.');
    case 'mara': {
      st.maraTalks++;
      if (st.lit) {
        say('mara', 'That light through my window… you did it, Wren. Forty years I kept this lamp, and tonight you kept it for me.');
        return;
      }
      if (v === 'look') return look('Keeper Mara, feverish but smiling in her sleep. Her logbook handwriting never shakes. Mine does.');
      const lines = [
        ['mara', 'Wren? Is that you, love? The lamp… I heard the gears stop. The fever took me before I could climb.'],
        ['wren', 'Rest, Keeper. Tell me what the lamp needs and I will do it.'],
        ['mara', 'Oil from the locked cabinet — brass key hangs by the door. Clean the lens with my cloth on the line. The crank handle… I left it in the supply crate on the dock.'],
        ['mara', 'Wind her, fill her, clean her, then the matches from the table. And Wren — mind the third stair. It creaks.'],
      ];
      const idx = Math.min(st.maraTalks - 1, lines.length - 1);
      if (st.maraTalks <= lines.length) {
        const [who, text] = lines[idx];
        say(who, text, 5.4);
      } else {
        say('mara', 'Oil, cloth, crank, matches. You have got this, apprentice. I believe in you.', 4.6);
      }
      return;
    }
    case 'cabinet':
      if (item === 'key') {
        if (st.cabinetOpen) return look('Already open. Jars of pickles, lamp oil, and forty years of thrift.');
        st.cabinetOpen = true;
        narrate('The brass key turns with a satisfying clunk. Cabinet open!');
        sfx.unlock();
      } else if (st.cabinetOpen && !st.tookOil && v === 'use') {
        st.tookOil = true;
        give('oil');
        narrate('The oil can — heavy and full. Exactly what the reservoir is thirsting for.');
      } else if (st.cabinetOpen) return look('Pickles, preserves, spare wicks. The good stuff, guarded by one small lock.');
      else return look('Locked fast. Through the gap I can smell lamp oil. The brass key hangs by the door, where it always hangs.');
      return;
    case 'keyhook':
      if (!st.tookKey && v === 'use') {
        st.tookKey = true;
        give('key');
        narrate('The brass cabinet key. Mara trusts me with it. I will not let her down.');
      } else return look(st.tookKey ? 'An empty hook, and a faint outline in the dust where the key hung.' : 'The brass key to the supply cabinet, hanging by the door.');
      return;
    case 'table':
      if (!st.tookMatches && v === 'use') {
        st.tookMatches = true;
        give('matches');
        narrate('Waterproof matches, dry as kindling. One good strike is all the lamp asks.');
      } else return look('Supper gone cold: bread, tea, and Mara\'s untouched bowl. The matchbox sits by the lamp, ready for the lighting.');
      return;
    case 'clothline':
      if (!st.tookCloth && v === 'use') {
        st.tookCloth = true;
        give('cloth');
        narrate('Mara\'s lens cloth — soft as a whisper, never used for anything but glass.');
      } else return look(st.tookCloth ? 'Socks and a scarf, drying in the stove warmth.' : 'Among the socks hangs the lens cloth, white and spotless. Mara would sooner wash dishes with her logbook.');
      return;
    case 'stove':
      return look('The stove ticks and glows. Mara\'s kettle sings a low note. For a moment the storm feels far away.');
    case 'cat':
      if (v === 'talk') return look('"Biscuit. Guard the cottage." One ear twitches. The watch is in good paws.');
      return look('Biscuit the cat, asleep through the storm of the century. Nothing wakes Biscuit except the fish knife drawer.');
    case 'stairsup':
      return look('Up to the lamp room, where the great lens waits in the dark.');
    case 'door':
      return look('The dock door. Rain hammers it like it wants to come in and sit by the stove.');
    case 'crate':
      if (!st.crateOpen && v === 'use') {
        st.crateOpen = true;
        narrate('The crate lid creaks open — rope, tar, spare wicks… and something iron wrapped in sacking.');
        sfx.click();
      } else if (st.crateOpen && !st.tookCrank && v === 'use') {
        st.tookCrank = true;
        give('crank');
        narrate('The crank handle! Cold, heavy, and exactly the shape of the gear socket upstairs.');
      } else return look(st.crateOpen
        ? 'Rope, tar and spare wicks. The crank was the treasure here.'
        : 'A supply crate, stencilled KEEP DRY. Something inside clanks when the wind shoves it.');
      return;
    case 'ship':
      return look(st.lit
        ? 'The Meridian Star sounds her horn — two long blasts. Thank you, in ship language.'
        : 'The Meridian Star, too close and closing. Her lookouts stare into the dark where our light should be. Hurry, Wren.');
    case 'lantern':
      return look('The dock lantern swings and gutters, but holds. A brave little light. Ours must be braver.');
    case 'gulls':
      return look('The gulls ride the storm like it owes them money. Even they keep glancing at the dark lamp room.');
    case 'rocks':
      return look('Black teeth under white foam. One touch and the Meridian Star is firewood. Not tonight. Not on my watch.');
    case 'towerdoor':
      return look('Home: lamplight, stove warmth, and a keeper who needs me to be brave quickly.');
    default:
      return look('Nothing to do there.');
  }
}

function lightLamp() {
  if (st.lit) return narrate('She burns bright and true. No second flame needed.');
  const missing = [];
  if (!st.oiled) missing.push('the reservoir is empty');
  if (!st.clean) missing.push('the lens is filmed with soot');
  if (!st.wound) missing.push('the clockwork is unwound');
  if (missing.length) {
    sfx.strike();
    return narrate(`I strike a match… but ${missing.join(', and ')}. The flame dies. Finish the work first, Wren.`);
  }
  st.lit = true;
  sfx.strike();
  setTimeout(() => sfx.lit(), 350);
  say('wren', 'Oil full. Lens clear. Gears turning. Now — burn, old girl. BURN!', 4.2);
  say('wren', 'LIGHT! The beam sweeps the bay — and there, the Meridian Star is turning! She sees us! She is turning away from the rocks!', 5.6);
  say('mara', 'Through the speaking tube, faint and proud: "That\'s my apprentice. That\'s my light."', 5);
  st.ended = true;
  st.endedAt = simT;
  statusEl.textContent = 'The lamp is lit and the ship is safe. You win.';
}

// ---------------------------------------------------------------- input
function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}

const VERBS = [
  { id: 'look', label: 'Look', x: 24, y: 692, w: 118, h: 44 },
  { id: 'use', label: 'Use', x: 152, y: 692, w: 118, h: 44 },
  { id: 'talk', label: 'Talk', x: 24, y: 744, w: 118, h: 44 },
];
const INV_X = 316;
const INV_Y = 688;
const SLOT = 86;

function uiHit(p) {
  for (const b of VERBS) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return { kind: 'verb', id: b.id };
  }
  for (let i = 0; i < 6; i++) {
    const sx = INV_X + i * (SLOT + 8);
    if (p.x >= sx && p.x <= sx + SLOT && p.y >= INV_Y && p.y <= INV_Y + 96) {
      return { kind: 'slot', index: i };
    }
  }
  if (st.ended && p.x >= 500 && p.x <= 780 && p.y >= 700 && p.y <= 756) return { kind: 'again' };
  return null;
}

canvas.addEventListener('pointermove', (ev) => {
  mouse = toGame(ev);
  hover = null;
  if (!st.started) return;
  for (const hs of hotspots()) {
    if (mouse.x >= hs.x && mouse.x <= hs.x + hs.w && mouse.y >= hs.y && mouse.y <= hs.y + hs.h) {
      hover = hs;
      break;
    }
  }
  canvas.style.cursor = hover || uiHit(mouse) ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (ev) => {
  ensureAudio();
  const p = toGame(ev);
  mouse = p;
  if (!st.started) {
    st.started = true;
    st.startedAt = simT;
    sfx.click();
    say('wren', 'The lamp is out, Keeper Mara is feverish, and the Meridian Star is heading for the rocks. Tonight, the light is mine to keep.', 5.6);
    return;
  }
  const ui = uiHit(p);
  if (ui?.kind === 'verb') {
    verb = ui.id;
    selectedItem = null;
    sfx.click();
    return;
  }
  if (ui?.kind === 'slot') {
    const item = inventory[ui.index];
    if (item) {
      selectedItem = selectedItem === item ? null : item;
      if (selectedItem) {
        verb = 'use';
        toast = { text: `Use the ${ITEM_NAMES[item]} on…`, until: simT + 2.2 };
      }
      sfx.click();
    }
    return;
  }
  if (ui?.kind === 'again') {
    location.search = '';
    return;
  }
  if (p.y > 664) return; // bottom bar, not the world
  // world click: hotspot or walk
  let hs = null;
  for (const h of hotspots()) {
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) { hs = h; break; }
  }
  const floor = FLOORS[st.scene];
  if (hs) {
    hero.pending = hs;
    hero.targetX = Math.max(floor.minX, Math.min(floor.maxX, hs.walkX));
    if (Math.abs(hero.x - hero.targetX) < 14) {
      hero.pending = null;
      hero.targetX = null;
      hero.facing = hs.x + hs.w / 2 >= hero.x ? 1 : -1;
      interact(hs);
    }
  } else {
    hero.pending = null;
    hero.targetX = Math.max(floor.minX, Math.min(floor.maxX, p.x));
  }
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === '1') verb = 'look';
  if (ev.key === '2') verb = 'use';
  if (ev.key === '3') verb = 'talk';
  if (ev.key === ' ' || ev.key === 'Enter') {
    if (!st.started) canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: 0, clientY: 0 }));
    else if (dialogue) nextLine();
  }
});

// ---------------------------------------------------------------- drawing HUD
function pill(ctx2, x, y, text, fill, ink) {
  ctx2.font = 'bold 19px Georgia, serif';
  const w = ctx2.measureText(text).width + 30;
  ctx2.fillStyle = fill;
  ctx2.beginPath();
  ctx2.roundRect(x - w / 2, y - 17, w, 34, 17);
  ctx2.fill();
  ctx2.strokeStyle = 'rgba(201,162,77,0.9)';
  ctx2.lineWidth = 2;
  ctx2.stroke();
  ctx2.fillStyle = ink;
  ctx2.textAlign = 'center';
  ctx2.fillText(text, x, y + 7);
  return w;
}

function drawHud(t) {
  // top objective ribbon
  ctx.fillStyle = 'rgba(10,16,32,0.82)';
  ctx.fillRect(0, 0, W, 48);
  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(0, 48, W, 3);
  ctx.fillStyle = '#f3e5c3';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('⚓ ' + objective(), 22, 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#bcd6ea';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(`${SCENE_NAMES[st.scene]} · 11:47 PM`, W - 22, 32);

  // bottom bar
  const barGrad = ctx.createLinearGradient(0, 664, 0, 800);
  barGrad.addColorStop(0, 'rgba(16,22,40,0.94)');
  barGrad.addColorStop(1, 'rgba(8,12,26,0.97)');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 664, W, 136);
  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(0, 664, W, 3);

  // verb buttons
  for (const b of VERBS) {
    const active = verb === b.id && !selectedItem;
    ctx.fillStyle = active ? '#c9a24d' : '#232f4a';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffe9a8' : '#46536c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = active ? '#241a08' : '#dbe7f5';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 29);
  }
  ctx.fillStyle = '#8fa5c0';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('keys 1·2·3', 152, 772);

  // inventory strip
  ctx.fillStyle = '#bcd6ea';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('INVENTORY', INV_X + 2, INV_Y - 8);
  for (let i = 0; i < 6; i++) {
    const sx = INV_X + i * (SLOT + 8);
    const item = inventory[i];
    ctx.fillStyle = item && selectedItem === item ? '#4a3a18' : '#182238';
    ctx.beginPath();
    ctx.roundRect(sx, INV_Y, SLOT, 96, 12);
    ctx.fill();
    ctx.strokeStyle = item && selectedItem === item ? '#ffd76e' : '#3d4c68';
    ctx.lineWidth = item && selectedItem === item ? 3.4 : 2;
    ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, sx + SLOT / 2, INV_Y + 40, 0.95);
      ctx.fillStyle = '#f3e5c3';
      ctx.font = 'bold 14.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEM_NAMES[item], sx + SLOT / 2, INV_Y + 86);
    }
  }

  // lamp checklist, right side of the bar
  const checks = [
    ['Oil filled', st.oiled],
    ['Lens cleaned', st.clean],
    ['Clockwork wound', st.wound],
    ['Lamp lit', st.lit],
  ];
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bcd6ea';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('THE LIGHTING', 896, INV_Y - 8);
  checks.forEach(([label, done], i) => {
    const cx = 896 + (i % 2) * 194;
    const cy = INV_Y + 26 + Math.floor(i / 2) * 44;
    ctx.strokeStyle = done ? '#ffd76e' : '#5d6e8c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(cx, cy - 17, 24, 24, 5);
    ctx.stroke();
    if (done) {
      ctx.strokeStyle = '#ffd76e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy - 5);
      ctx.lineTo(cx + 10, cy + 3);
      ctx.lineTo(cx + 21, cy - 13);
      ctx.stroke();
    }
    ctx.fillStyle = done ? '#ffe9a8' : '#aebfd6';
    ctx.font = 'bold 17.5px Georgia, serif';
    ctx.fillText(label, cx + 34, cy + 2);
  });

  // dialogue panel above the bar, offset right so the character stays visible
  if (dialogue) {
    const dx = 424, dy = 540, dw = 832, dh = 112;
    ctx.fillStyle = 'rgba(10,16,32,0.9)';
    ctx.beginPath();
    ctx.roundRect(dx, dy, dw, dh, 16);
    ctx.fill();
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    drawPortrait(ctx, dialogue.who, dx + 62, dy + dh / 2, 88);
    ctx.fillStyle = '#ffd76e';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(dialogue.who === 'mara' ? 'KEEPER MARA' : 'WREN, THE APPRENTICE', dx + 126, dy + 34);
    ctx.fillStyle = '#f3ecd8';
    ctx.font = '21px Georgia, serif';
    wrapText(dialogue.text, dx + 126, dy + 66, dw - 156, 26);
  }

  // toast
  if (toast && simT < toast.until) {
    pill(ctx, 640, 96, toast.text, 'rgba(36,26,8,0.92)', '#ffe9a8');
  }

  // hotspot hover: glow + label
  if (hover && st.started) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,215,110,${0.65 + Math.sin(t * 6) * 0.3})`;
    ctx.lineWidth = 3.4;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.roundRect(hover.x, hover.y, hover.w, hover.h, 14);
    ctx.stroke();
    ctx.restore();
    const label = selectedItem
      ? `Use ${ITEM_NAMES[selectedItem]} on ${hover.name}`
      : `${verb === 'look' ? 'Look at' : verb === 'talk' ? 'Talk to' : 'Use'} ${hover.name}`;
    pill(ctx, Math.max(150, Math.min(1130, hover.x + hover.w / 2)), Math.max(84, hover.y - 26), label, 'rgba(10,16,32,0.92)', '#ffe9a8');
  }
}

function wrapText(text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineH;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, ly);
}

function drawTitle(t) {
  drawTitleScene(ctx, st, t, seed);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,10,24,0.55)';
  ctx.beginPath();
  ctx.roundRect(290, 118, 700, 252, 22);
  ctx.fill();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd76e';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('✦  A POINT-AND-CLICK NIGHT WATCH  ✦', 640, 176);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('The Clockwork', 640, 248);
  ctx.fillText('Lighthouse', 640, 318);
  ctx.fillStyle = '#dbe7f5';
  ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText('The lamp is out. The storm is up. A ship is coming for the rocks.', 640, 412);
  // begin button
  const pulse = 0.5 + Math.sin(t * 3.4) * 0.5;
  ctx.fillStyle = `rgba(201,162,77,${0.88 + pulse * 0.12})`;
  ctx.beginPath();
  ctx.roundRect(470, 452, 340, 66, 16);
  ctx.fill();
  ctx.fillStyle = '#241a08';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('Begin the night watch', 640, 494);
  ctx.fillStyle = '#bcd6ea';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Click to walk · Look / Use / Talk · use inventory items on the world', 640, 566);
  ctx.fillText('Relight the great lamp before the Meridian Star reaches the reef.', 640, 598);
}

function drawEndingRibbon() {
  if (!st.lit) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(36,26,8,0.88)';
  ctx.beginPath();
  ctx.roundRect(390, 62, 500, 56, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd76e';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('✦ THE SHIP IS SAFE ✦', 640, 100);
  ctx.restore();
}

// ---------------------------------------------------------------- shot staging
function stageShot(name) {
  st.started = true;
  simT = 12.35;
  if (name === 'cover') {
    st.scene = 'lamp';
    inventory = ['key', 'oil', 'matches'];
    hero.x = 322;
    hero.facing = 1;
    dialogue = {
      who: 'wren',
      text: 'The lamp is out and the Meridian Star is heading for the rocks. Oil, cloth, crank, matches — hold on, ship, I am coming.',
      until: Infinity,
    };
    hover = hotspots().find((h) => h.id === 'lens');
  } else if (name === 'workshop') {
    st.scene = 'cottage';
    st.cabinetOpen = true;
    st.tookKey = true;
    inventory = ['key', 'cloth'];
    hero.x = 560;
    hero.facing = 1;
    dialogue = {
      who: 'mara',
      text: 'Oil from the locked cabinet, love. Clean the lens, wind the gears, then the matches. You have got this, apprentice.',
      until: Infinity,
    };
    hover = hotspots().find((h) => h.id === 'cabinet');
  } else if (name === 'dock') {
    st.scene = 'dock';
    st.crateOpen = true;
    st.tookCrank = true;
    inventory = ['crank', 'matches'];
    hero.x = 392;
    hero.facing = 1;
    dialogue = {
      who: 'wren',
      text: 'The crank handle, wrapped in sacking! Now back up the tower — the Meridian Star is nearly on the reef.',
      until: Infinity,
    };
    hover = hotspots().find((h) => h.id === 'ship');
  } else if (name === 'ending') {
    st.scene = 'lamp';
    st.oiled = true;
    st.clean = true;
    st.wound = true;
    st.crankFitted = true;
    st.lit = true;
    st.ended = true;
    inventory = ['matches', 'cloth'];
    hero.x = 322;
    hero.facing = 1;
    dialogue = {
      who: 'wren',
      text: 'LIGHT! The beam sweeps the bay — and there, the Meridian Star is turning away from the rocks. We did it, Keeper.',
      until: Infinity,
    };
    hover = hotspots().find((h) => h.id === 'lens');
  }
}

// ---------------------------------------------------------------- main loop
let lastNow = performance.now();
let thunderAt = 9;

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (!shotMode) simT += dt;
  const t = simT;

  // dialogue timing
  if (dialogue && !shotMode && simT > dialogue.until) nextLine();
  if (toast && simT > toast.until) toast = null;

  // occasional thunder while the lamp is out
  if (!shotMode && st.started && !st.lit && simT > thunderAt) {
    thunderAt = simT + 11 + Math.random() * 14;
    sfx.thunder();
  }

  // walking
  if (hero.targetX !== null && st.started) {
    const dx = hero.targetX - hero.x;
    const step = 340 * dt;
    if (Math.abs(dx) <= step) {
      hero.x = hero.targetX;
      hero.targetX = null;
      hero.walkPhase = 0;
      if (hero.pending) {
        const hs = hero.pending;
        hero.pending = null;
        hero.facing = hs.x + hs.w / 2 >= hero.x ? 1 : -1;
        interact(hs);
      }
    } else {
      hero.facing = dx > 0 ? 1 : -1;
      hero.x += Math.sign(dx) * step;
      hero.walkPhase += dt * 11;
      if (((hero.walkPhase / Math.PI) | 0) !== (((hero.walkPhase - dt * 11) / Math.PI) | 0)) sfx.step();
    }
  }

  // paint
  ctx.clearRect(0, 0, W, H);
  if (!st.started) {
    drawTitle(t);
  } else {
    if (st.scene === 'lamp') drawLampRoom(ctx, st, t, seed);
    else if (st.scene === 'cottage') drawCottage(ctx, st, t, seed);
    else drawDock(ctx, st, t, seed);
    const floor = FLOORS[st.scene];
    drawWren(ctx, hero.x, floor.feetY, hero.facing, hero.targetX !== null ? hero.walkPhase : 0, t);
    drawEndingRibbon();
    drawHud(t);
  }
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (shotMode) stageShot(shotMode);
requestAnimationFrame(frame);

// Exposed for headless verification of the puzzle chain.
window.__lighthouse = { st, interact, hotspots, give, has, lightLamp, get inventory() { return inventory; } };
