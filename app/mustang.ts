import { Part, type Point, sides } from "./mesh";

// Metres, with the nose at -X, Y up and the driver on the +Z side.
export const axles = [-1.47, 1.34];
export const hinge: Point = [-.47, .923, 0];
const silver = .16, chrome = .045, rubber = .95, glass = .82;

// Stations along the shoulder line: x, height, half-width.
const stations = [
  [-2.39, .799, .81], [-2.26, .85, .887], [-1.91, .9, .936],
  [-1.51, .92, .95], [-1.13, .928, .937], [-.47, .923, .9],
  [.39, .895, .9], [.78, .923, .944], [1.19, .963, .968],
  [1.62, .952, .958], [2.24, .91, .913], [2.35, .937, .888],
];

function station(x: number) {
  const i = Math.max(1, stations.findIndex(row => row[0] >= x));
  const a = stations[i - 1], b = stations[i];
  const t = (x - a[0]) / (b[0] - a[0]);
  return [a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
}

function arch(x: number) {
  const distance = Math.min(...axles.map(center => Math.abs(center - x)));
  return distance > .408 ? .19 : .34 + Math.sqrt(.408 ** 2 - distance ** 2);
}

function bodywork(body: Part, side: number) {
  const edge = (x: number, y: number, offset = 0): Point => [x, y, side * (station(x)[1] + offset)];
  const samples = [...stations.map(row => row[0])];
  for (const x of axles) {
    for (let i = 0; i <= 24; i++) samples.push(x + .408 * Math.cos(i * Math.PI / 24));
    samples.push(x - .415, x + .415);
  }
  samples.sort((a, b) => a - b);
  const sections = samples.map((x): Point[] => {
    const [y, width] = station(x);
    const low = arch(x);
    return [
      [x, y - .016, side * .63], edge(x, y, -.104), edge(x, y - .024, -.04),
      edge(x, y - .085), edge(x, Math.max(low, .55), .004),
      [x, low, side * (width - (low < .34 ? .08 : 0))],
      [x, low, side * .62],
    ];
  });
  [silver, .24, .4, .155, .41, .95].forEach((ink, i) =>
    body.loft(ink, sections.map(row => row.slice(i, i + 2))));
  body.line(.1, .012, sections.map(row => row[2]));
  for (const x of axles) {
    const archPath = Array.from({ length: 25 }, (_, i) => {
      const angle = i * Math.PI / 24;
      return edge(x + .412 * Math.cos(angle), .34 + .412 * Math.sin(angle), .008);
    });
    body.line(chrome, .022, archPath);
    body.line(.65, .009, archPath.map(([x, y, z]) => [x, y + .024, z]));
  }

  // Mach 1 rocker stripe and the recessed scoop behind the door.
  for (const [from, to] of [[-2.32, -1.89], [-1.04, .91], [1.76, 2.29]]) {
    const xs = [from, ...stations.map(row => row[0]).filter(x => x > from && x < to), to];
    body.loft(.94, xs.map(x => [edge(x, .313, -.044), edge(x, .415, -.019)]));
    body.loft(.85, xs.map(x => [edge(x, .35, -.017), edge(x, .39, -.009)]), 1);
    body.line(.06, .008, xs.map(x => edge(x, .428, -.019)));
    body.line(.04, .013, xs.map(x => edge(x, .2, -.063)));
  }
  for (const x of [-.6, .685]) {
    body.line(.91, .008, [edge(x, .244, -.06), edge(x + .035, .552, .012), edge(x, station(x)[0] - .04, -.025)]);
  }
  body.loft(.93, [[edge(.757, .762, .018), edge(.735, .546, .029)], [edge(1.175, .816, .018), edge(.954, .738, .025)]]);
  body.line(.07, .013, [edge(.734, .55, .036), edge(.758, .768, .028), edge(1.17, .819, .021)]);
  body.box(.84, edge(.502, .761, .016), [.162, .039, .024]);
  body.box(chrome, edge(.493, .775, .033), [.128, .019, .029]);
  body.line(.23, .019, [edge(-.382, .884, -.071), edge(-.411, .963, .063)]);
  body.oval(.4, edge(-.419, .984, .085), [.085, .05, .101]);
  body.oval(.91, edge(-.374, .985, .089), [.05, .041, .084]);
  body.line(.35, .013, [edge(-2.32, .525), edge(-2.29, .76, -.012), edge(-2.365, .809, -.07)]);
  body.box(.9, edge(-2.12, .426, -.009), [.114, .037, .017], undefined, 1);
}

function cabin(body: Part, windowPane: Part) {
  // Curved windshield, roof crown, rear glass and long sloping sail panels.
  const roof = [
    [-.096, 1.263, .678], [.028, 1.322, .67], [.265, 1.35, .674],
    [.604, 1.34, .686], [.782, 1.28, .694],
  ];
  const crown = ([x, y, w]: number[]): Point[] =>
    [[x, y - .033, -w], [x, y, -.52], [x, y + .009, 0], [x, y, .52], [x, y - .033, w]];
  body.loft(.23, roof.map(crown));
  for (const side of sides) {
    body.line(.47, .014, roof.map(([x, y, w]) => [x, y - .024, side * w]));
  }
  body.loft(.23, [[-.47, .923, .802], [2.35, .937, .82]].map(([x, y, w]) => [[x, y - .018, -w], [x, y - .018, w]]));
  const panes = [-1, -.91, -.72, -.44, -.34, .27, .52, .88, 1].map((t): Point[] => [
    [-.595 + .12 * t ** 2, .925, .801 * t], [-.096 + .039 * t ** 2, 1.265 - .026 * t ** 2, .674 * t],
  ]);
  [.94, .86, .77, .38, .67, .78, .87, .93].forEach((ink, i) => body.loft(ink, panes.slice(i, i + 2)));
  for (const i of [0, 1]) {
    body.line(.95, .021, panes.map(row => row[i]));
    body.line(.08, .009, panes.map(row => [row[i][0] - .019, row[i][1], row[i][2]]));
  }
  body.loft(.84, [crown(roof[4]), crown([1.909, .96, .701])]);
  for (let i = 1; i < 9; i++) {
    body.box(.59, [.782 + i * .125, 1.299 - i * .036, 0], [.044, .018, 1.21], [0, 0, -.264]);
  }
  for (const side of sides) {
    const a: Point = [-.47, .918, .805 * side], b: Point = [-.048, 1.223, .682 * side];
    const c: Point = [.559, 1.246, .707 * side], d: Point = [.663, .908, .816 * side];
    const e: Point = [1.183, .958, .833 * side];
    (side > 0 ? windowPane : body).loft(glass, [[a, b], [d, c]]);
    body.loft(.9, [[d, c], [e, e]]);
    body.loft(.27, [[c, e], [[.77, 1.255, .703 * side], [1.44, .956, .846 * side]], [[1.922, .956, .705 * side], [1.93, .949, .821 * side]]]);
    body.line(.13, .027, [e, d, a, b, c, e]);
    body.line(.04, .012, [d, c]);
    body.line(.55, .018, [b, c, [.799, 1.249, .71 * side], [1.949, .946, .83 * side]]);
    body.line(.2, .012, [[-.482, .944, .43 * side], [-.506, .951, -.02 + .023 * side]]);
  }
}

function nose(body: Part) {
  // Recessed grille, headlight buckets, chrome bumper, lower valance and splitter.
  const sections = [-1, -.92, -.687, -.5, 0, .5, .687, .92, 1].map((t): Point[] => {
    const x = -2.442 + Math.abs(t) * .089, z = t * .89;
    return [[x + .09, .798, z * .93], [x, .77, z * .985], [x + .036, .502, z],
      [x - .042, .485, z * 1.008], [x - .026, .414, z], [x + .101, .346, z * .96],
      [x + .131, .224, z * .932], [x + .034, .173, z * .978]];
  });
  [.23, .98, .16, .35, .85, .39, .91].forEach((ink, i) => body.loft(ink, sections.map(row => row.slice(i, i + 2))));
  for (const i of [1, 3, 4, 7]) body.line(i === 7 ? .8 : .035, .013, sections.map(row => row[i]));
  for (let i = 1; i < 7; i++) {
    body.line(.75, .005, [[-2.39, .489 + i * .037, -.58], [-2.457, .494 + i * .037, 0], [-2.39, .489 + i * .037, .58]]);
  }
  for (const side of sides) {
    for (const outer of [true, false]) {
      const z = side * (outer ? .736 : .466), x = outer ? -2.38 : -2.413;
      const r = outer ? .111 : .099;
      body.cylinder(.99, [x, .637, z], r + .039, .069, "x");
      body.ring(.42, [x - .038, .637, z], r + .014, .016, "x");
      body.cylinder(.83, [x - .043, .637, z], r, .023, "x");
      body.oval(.02, [x - .055, .637, z], [.032, r * .855, r * .855]);
      body.ring(.02, [x - .062, .637, z], r * .694, .012, "x");
    }
    body.line(.18, .018, [[-2.378, .767, side * .632], [-2.359, .502, side * .574]]);
    body.box(.98, [-2.318, .308, side * .235], [.088, .103, .46]);
    body.box(.81, [-2.323, .307, side * .653], [.058, .06, .14], undefined, 1);
    body.box(.22, [-2.357, .454, side * .884], [.196, .076, .053]);
  }
  // Galloping pony in the grille.
  body.oval(.055, [-2.478, .642, 0], [.018, .03, .079]);
  body.line(.07, .017, [[-2.48, .643, .04], [-2.48, .689, .076], [-2.48, .675, .118]]);
  body.line(.07, .009, [[-2.48, .621, .042], [-2.48, .604, .095], [-2.48, .58, .119]]);
  body.line(.07, .01, [[-2.48, .648, -.051], [-2.48, .63, -.1], [-2.48, .592, -.147]]);
  body.line(.09, .012, [[-2.48, .664, -.04], [-2.48, .669, -.136]]);
}

export function makeBody() {
  const body = new Part();
  body.box(.99, [.56, .348, 0], [3.25, .292, 1.24]);
  body.box(.98, [-1.685, .264, 0], [1.174, .128, 1.285]);
  for (const side of sides) bodywork(body, side);
  nose(body);
  const windowPane = new Part();
  cabin(body, windowPane);
  body.box(.92, [2.279, .682, 0], [.132, .431, 1.746]);
  body.box(.16, [2.34, .9, 0], [.077, .07, 1.762]);
  body.box(.21, [2.331, .458, 0], [.136, .083, 1.84]);
  body.box(.53, [2.264, .322, 0], [.129, .188, 1.677]);
  body.cylinder(.12, [2.363, .692, 0], .113, .064, "x");
  body.ring(.93, [2.394, .692, 0], .08, .014, "x");
  const lamps = new Part();
  for (const s of sides) {
    for (const z of [.426, .562, .698]) {
      body.box(.26, [2.354, .688, z * s], [.067, .299, .111]);
      lamps.box(.92, [2.396, .688, z * s], [.03, .251, .081], undefined, 2);
    }
    body.cylinder(.94, [2.322, .208, s * .608], .069, .193, "x");
    body.ring(.09, [2.415, .208, s * .608], .064, .009, "x");
  }
  return { shell: body.build(), lamps: lamps.build(), windowPane: windowPane.build() };
}

export function makeHood() {
  const hood = new Part();
  for (const side of sides) {
    const rows = stations.slice(0, 6).map(([x, y]): Point[] => {
      const point = (z: number, height: number): Point =>
        [x - hinge[0] - (x === -2.39 ? .035 * (1 - z) : 0), y - hinge[1] + height, z * side];
      return [point(0, .012), point(.405, .002), point(.433, .004), point(.47, -.003), point(.676, -.014), point(.676, -.036)];
    });
    [.81, .1, .81, .16, .9].forEach((ink, i) => hood.loft(ink, rows.map(row => row.slice(i, i + 2))));
    hood.line(.83, .009, rows.map(row => row[4]));
    hood.cylinder(.03, [-1.652, -.031, side * .538], .033, .016, "y");
  }
  hood.loft(.76, [[-1.078, .008, .148, .102], [-.923, .008, .193, .13], [-.426, .008, .184, .09], [-.257, .008, .131, .013]]
    .map(([x, y, w, h]) => [[x, y, -w - .054], [x, h, -w], [x, h, w], [x, y, w + .054]]));
  hood.box(.99, [-1.071, .05, 0], [.034, .088, .315]);
  hood.box(.25, [-1.087, .101, 0], [.025, .015, .316]);
  return hood.build();
}

export function makeWheel() {
  const wheel = new Part();
  wheel.cylinder(rubber, [0, 0, 0], .346, .221, "z");
  wheel.ring(.88, [0, 0, .068], .295, .066, "z");
  wheel.ring(.7, [0, 0, .128], .276, .009, "z");
  wheel.cylinder(.95, [0, 0, .116], .226, .04, "z");
  wheel.ring(chrome, [0, 0, .138], .217, .017, "z");
  wheel.ring(.37, [0, 0, .14], .19, .011, "z");
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4;
    const spoke = (r: number, w: number, z: number): Point =>
      [r * Math.cos(a) - w * Math.sin(a), r * Math.sin(a) + w * Math.cos(a), z];
    wheel.loft(.12, [[.024, .055], [.129, .027], [.194, .048]].map(([r, w]) =>
      [spoke(r, -w, .139), spoke(r, 0, .161), spoke(r, w, .139)]));
    wheel.cylinder(.96, spoke(.071, 0, .159), .012, .02, "z");
  }
  wheel.cylinder(.28, [0, 0, .163], .058, .039, "z");
  wheel.ring(.035, [0, 0, .183], .049, .008, "z");
  return wheel.build();
}
