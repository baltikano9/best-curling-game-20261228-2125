// Granite & Frost: shared constants. Sheet geometry, colours, physics tuning, shot bands, difficulty.

export const W = 1280;
export const H = 800;

// The sheet runs vertically: hack at the bottom, house near the top. Units are design pixels.
export const SHEET = {
  cx: 440,
  half: 200,
  left: 240,
  right: 640,
  top: 8,
  bottom: 792,
  teeY: 180,
  backY: 30,
  hogY: 440,
  nearHogY: 640,
  hackY: 720,
};

export const HOUSE = { outer: 150, mid: 100, inner: 50, button: 14 };
export const STONE_R = 15;
export const STONES_PER_TEAM = 8;

export const TEAMS = {
  red: { id: 'red', name: 'Lantern Red', short: 'Red', main: '#d8342f', dark: '#8f1f1f', light: '#ff7a6b' },
  teal: { id: 'teal', name: 'Harbour Teal', short: 'Teal', main: '#17a5a3', dark: '#0b6468', light: '#6fe0d8' },
};

export const COLORS = {
  ice1: '#f1f8fc',
  ice2: '#d6e9f5',
  ringBlue: '#2e6db4',
  ringWhite: '#f7fbff',
  ringRed: '#c9312e',
  line: 'rgba(40,70,110,0.55)',
  wood: '#7a4f2d',
  woodDark: '#4d2f1a',
  woodLight: '#a7733f',
  ink: '#2a1a0e',
  paper: '#f3e6c8',
  gold: '#ffc83a',
  navy: '#12263a',
};

export const PANEL = { x: 864, y: 0, w: 416, h: 800 };

export const PHYS = {
  dt: 1 / 120,
  friction: 40, // px/s^2 deceleration on bare ice
  restSpeed: 4,
  curlK: 16, // lateral px/s^2 at full curl (stone almost stopped)
  curlRef: 230, // speed above which a stone barely curls
  sweepFriction: 0.62, // friction multiplier at full sweep effectiveness
  sweepCurl: 0.3, // curl multiplier at full sweep effectiveness
  restitution: 0.92,
  spinRate: 1.1, // rad/s, decays with speed
};

// Weight meter value (0..1) -> intended stopping distance from the hack, in px.
export const WEIGHT_TABLE = [
  [0, 290],
  [0.2, 400],
  [0.45, 560],
  [0.55, 650],
  [0.7, 790],
  [1, 1100],
];

export const SHOT_TYPES = {
  draw: { id: 'draw', label: 'Draw', key: '1', band: [0.3, 0.5], nominal: 0.41, hint: 'Weight to the rings' },
  guard: { id: 'guard', label: 'Guard', key: '2', band: [0.06, 0.18], nominal: 0.115, hint: 'Stop in front of the house' },
  takeout: { id: 'takeout', label: 'Takeout', key: '3', band: [0.62, 0.85], nominal: 0.74, hint: 'Hit it hard' },
  freeze: { id: 'freeze', label: 'Freeze', key: '4', band: [0.34, 0.46], nominal: 0.385, hint: 'Touch the target stone' },
};
export const SHOT_ORDER = ['draw', 'guard', 'takeout', 'freeze'];

// AI error: gaussian sigma in px for aim, in meter units for weight.
export const DIFFICULTY = [
  { name: 'Club', aim: 24, weight: 0.055 },
  { name: 'Provincial', aim: 11, weight: 0.028 },
  { name: 'World', aim: 4, weight: 0.011 },
];

export const MATCH_ENDS = [4, 8];
