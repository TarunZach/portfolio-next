import { Part, type Point, sides } from "./mesh";

// Face the side window. Keep the features broad enough to read in the
// character grid, including the gaps between the fingers of the waving hand.
export function makeDriver() {
  const cabin = new Part(), head = new Part(), hand = new Part();
  const hair = .99, skin = .12;

  cabin.loft(.49, [
    [[-.468, .903, .12], [-.034, 1.247, .12]],
    [[.846, .903, .12], [.751, 1.247, .12]],
  ]);
  cabin.oval(.61, [.427, 1.021, .43], [.102, .189, .191]);
  cabin.line(.15, .012, [[.38, 1.163, .545], [.407, 1.113, .608], [.394, .9, .629]]);
  cabin.ring(.14, [-.252, .917, .403], .15, .017, "x");
  cabin.line(.3, .022, [[-.252, .921, .403], [-.25, .962, .54]]);

  // Shirt, collar, neck and shoulder belt.
  cabin.loft(.72, [
    [[-.028, .835, .643], [.122, .84, .686], [.239, .848, .688], [.422, .835, .634]],
    [[.017, .955, .619], [.117, .975, .657], [.235, .983, .66], [.373, .961, .631]],
    [[.093, .983, .532], [.143, .997, .549], [.253, .997, .56], [.306, .988, .526]],
  ], 1);
  cabin.cylinder(.29, [.203, .999, .529], .061, .142, "y");
  cabin.line(.95, .016, [[.11, .986, .57], [.186, .961, .666], [.281, .99, .586]]);
  cabin.line(.97, .022, [[.405, 1.034, .616], [.245, .887, .71]]);

  // The head pivots separately so a turn towards the viewer keeps the
  // sunglasses, nose and smile together.
  head.oval(skin, [0, .008, 0], [.104, .119, .097]);
  head.oval(.15, [0, -.041, .019], [.089, .076, .081]);
  for (const s of sides) {
    head.oval(.22, [s * .1, -.009, 0], [.021, .036, .021]);
    head.oval(hair, [s * .084, .045, .012], [.022, .051, .06]);
  }
  head.oval(hair, [0, .084, -.008], [.112, .064, .103]);
  for (const [x, y, z, r] of [
    [-.078, .082, .061, .039], [-.046, .108, .062, .039], [-.016, .093, .077, .04],
    [.022, .103, .075, .046], [.066, .088, .048, .045], [.08, .108, -.005, .034],
  ]) head.oval(hair, [x, y, z], [r, r, r]);
  for (const s of sides) {
    head.oval(.98, [s * .05, .003, .091], [.043, .028, .015]);
    head.line(.95, .008, [[s * .082, .017, .089], [s * .107, .012, .002]]);
    head.line(.04, .005, [[s * .048, .022, .104], [s * .063, .007, .106]]);
    head.line(.94, .006, [[s * .023, .042, .092], [s * .062, .049, .076]]);
  }
  head.line(.95, .008, [[-.088, .024, .093], [0, .016, .098], [.088, .024, .093]]);
  head.oval(.27, [0, -.027, .1], [.014, .019, .016]);
  head.line(.93, .007, [[-.041, -.052, .092], [-.021, -.065, .095], [.006, -.069, .096], [.034, -.055, .092]]);

  const wrist: Point = [-.023, .99, .64];
  cabin.line(.22, .032, [[-.044, .89, .673], wrist]);
  hand.oval(skin, [0, .047, 0], [.047, .06, .022]);
  for (const [x, y] of [[-.065, .135], [-.022, .163], [.021, .154], [.057, .126], [.081, .071]]) {
    const tip: Point = [x, y, 0];
    hand.line(skin, .011, [[x * .45, y > .1 ? .077 : .025, 0], tip]);
    hand.oval(skin, tip, [.011, .011, .011]);
  }
  return { cabin: cabin.build(), head: head.build(), hand: hand.build(), wrist };
}
