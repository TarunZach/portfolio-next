import { ExtrudeGeometry, Shape } from "three";
import { roles, shifts } from "./experience";
import { Part, type Point, sides } from "./mesh";

export const motorCenter: Point = [-1.42, .55, 0];

export function makeEngine() {
  const v8 = new Part();
  v8.box(.79, [0, -.085, 0], [.85, .384, .452]);
  v8.box(.39, [0, -.244, 0], [.801, .101, .338]);
  for (const s of sides) {
    const tilt: Point = [s * .65, 0, 0];
    v8.box(.58, [0, .024, s * .266], [.955, .282, .247], tilt);
    v8.box(.1, [0, .167, s * .37], [.994, .112, .228], tilt);
    v8.box(.64, [0, .204, s * .408], [.81, .078, .144], tilt);
    for (let rib = -2; rib <= 2; rib++) {
      v8.box(.09, [0, .237 - rib * .018, s * (.43 + rib * .024)], [.746, .013, .014], tilt);
    }
    for (let i = 0; i < 4; i++) {
      const x = -.337 + i * .225;
      v8.cylinder(.18, [x, .116, s * .184], .077, .31, "z");
      v8.line(.35 + i * .1, .05, [
        [x, .025, s * .443], [x, -.033, s * .54],
        [x + .078, -.181, s * (.603 - i * .043)], [.535, -.23, s * .377],
      ]);
      v8.line(.88, .014, [
        [-.4, .182, s * .071], [x, .243, s * .26], [x + .05, .235, s * .341],
        [x + .073, .095, s * .464],
      ]);
      v8.cylinder(.13, [x, .124, s * .495], .022, .046, "z");
    }
  }

  // Stacked air cleaner, pleated filter, retaining ring and wing nut.
  v8.cylinder(.83, [0, .168, 0], .18, .159, "y");
  v8.cylinder(.18, [0, .237, 0], .339, .093, "y");
  for (let i = 0; i < 54; i++) {
    const a = i * Math.PI / 27;
    v8.cylinder(.72, [.34 * Math.cos(a), .236, .34 * Math.sin(a)], .012, .081, "y");
  }
  v8.cylinder(.4, [0, .292, 0], .356, .042, "y");
  v8.ring(.06, [0, .31, 0], .333, .018, "y");
  v8.ring(.85, [0, .318, 0], .254, .02, "y", 1);
  v8.cylinder(.14, [0, .314, 0], .172, .027, "y");
  v8.cylinder(.8, [0, .34, 0], .034, .052, "y");
  v8.box(.32, [0, .361, 0], [.032, .022, .117]);

  for (const [y, z, r] of [[-.127, 0, .152], [.11, 0, .093], [-.04, .295, .092], [-.04, -.295, .092]]) {
    v8.cylinder(.18, [-.521, y, z], r, .155, "x");
    v8.cylinder(.87, [-.598, y, z], r * .92, .04, "x");
    v8.cylinder(.17, [-.634, y, z], .038, .043, "x");
    v8.ring(.55, [-.627, y, z], r * .64, .013, "x");
  }
  v8.line(.92, .022, [[-.562, -.249, -.082], [-.562, -.121, -.331], [-.562, .038, -.352],
    [-.562, .203, 0], [-.562, .038, .352], [-.562, -.121, .331], [-.562, -.249, .082]]);
  v8.cylinder(.48, [.727, -.105, 0], .066, .711, "x");
  v8.cylinder(.25, [.508, -.105, 0], .252, .084, "x");
  return v8.build();
}

// All pairs have the same module and tooth-count sum, hence a common
// shaft spacing. Each tooth spans a pitch of 2π / count radians.
export const gearTeeth = roles.map((_, i) => 22 - 2 * Math.round(5 * i / shifts));
export const gearX = (index: number) => (index / shifts - .5) * 1.54;
export const spacing = .432;

export function makeGear(count: number) {
  const gear = new Part();
  const profile = new Shape();
  const radius = count * .012;
  const pitch = Math.PI * 2 / count;
  for (let tooth = 0; tooth < count; tooth++) {
    for (const [fraction, offset] of [[-.34, -.022], [-.16, .021], [.16, .021], [.34, -.022]]) {
      const a = pitch * (tooth + fraction);
      const x = (radius + offset) * Math.cos(a), y = (radius + offset) * Math.sin(a);
      if (!tooth && fraction === -.34) profile.moveTo(x, y);
      else profile.lineTo(x, y);
    }
  }
  profile.closePath();
  const plate = new ExtrudeGeometry(profile, {
    depth: .09, bevelThickness: .005, bevelSize: .004, bevelSegments: 1,
  }).center();
  gear.add(plate, .66, undefined, [0, Math.PI / 2, 0]);
  for (const s of sides) {
    gear.ring(.09, [s * .05, 0, 0], radius - .038, .008, "x");
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI * i / 3;
      const d = radius * .56;
      gear.cylinder(.95, [s * .051, Math.cos(angle) * d, Math.sin(angle) * d], radius * .11, .008, "x");
    }
  }
  gear.cylinder(.28, [0, 0, 0], .081, .144, "x");
  return gear.build();
}

export function makeGearbox() {
  const frame = new Part(), casing = new Part(), selector = new Part();
  for (const s of sides) {
    const z = s * spacing / 2;
    frame.cylinder(.48, [0, 0, z], .048, 2.06, "x");
    for (const end of sides) {
      frame.cylinder(.77, [end * .891, 0, z], .12, .114, "x");
      frame.ring(.13, [end * .951, 0, z], .078, .016, "x");
      frame.cylinder(.32, [end * 1.017, 0, z], .066, .074, "x");
    }
    selector.ring(.77, [-.096, 0, z], .078, .031, "x");
    selector.line(.67, .027, [[-.096, .068, z], [-.096, .317, z], [-.096, .338, 0]]);
  }
  frame.cylinder(.44, [0, .349, 0], .021, 1.945, "x");
  selector.cylinder(.85, [-.096, .347, 0], .058, .157, "x");
  selector.line(.78, .034, [[-.092, .362, 0], [-.047, .494, 0], [.07, .545, 0]]);
  selector.oval(.94, [.082, .55, 0], [.063, .061, .054]);
  casing.box(.35, [0, 0, .302], [1.877, .689, .548]);
  for (let x = -.92; x < 1; x += .23) casing.box(.2, [x, 0, .304], [.036, .728, .571]);
  casing.box(.76, [0, 0, .566], [1.961, .053, .053]);
  return { frame: frame.build(), casing: casing.build(), selector: selector.build() };
}
