import { eases } from "animejs";
import {
  type BufferGeometry, DoubleSide, Group, Mesh, PerspectiveCamera, PlaneGeometry,
  Scene, ShaderMaterial, Vector3, MathUtils,
} from "three";
import { makeDriver } from "./driver";
import { axles, hinge, makeBody, makeHood, makeWheel } from "./mustang";
import { gearTeeth, gearX, makeEngine, makeGear, makeGearbox, motorCenter, spacing } from "./powertrain";
import { lastGear } from "./experience";
import { sides } from "./mesh";

const { lerp, clamp } = MathUtils;
const ramp = (x: number, a: number, b: number) => eases.inOutSine(clamp((x - a) / (b - a), 0, 1));

function surface(geometry: BufferGeometry) {
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      glassTop: { value: 10 }, fade: { value: 0 }, opacity: { value: 1 }, accent: { value: 0 }, front: { value: 0 },
    },
    vertexShader: `
      attribute vec2 paint;
      varying vec2 vPaint;
      varying vec3 vNormal;
      varying float localY;
      uniform float front;
      void main() {
        localY = position.y;
        vPaint = paint;
        vNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_Position.z -= front * gl_Position.w;
      }
    `,
    fragmentShader: `
      varying vec2 vPaint;
      varying vec3 vNormal;
      varying float localY;
      uniform float fade, accent, opacity, glassTop;
      void main() {
        if (localY > glassTop) discard;
        vec3 n = normalize(vNormal);
        if (n.z < 0.) n = -n;
        float light = dot(n, vec3(-.36, .84, .37));
        float tone = vPaint.x + (.46 - light) * .32;
        if (localY > glassTop - .014) tone = .06;
        gl_FragColor = vec4(clamp(tone, .015, 1.), max(vPaint.y, accent) * .5, fade, opacity);
      }
    `,
  });
  return new Mesh(geometry, material);
}

function ground() {
  const shadow = new Mesh(new PlaneGeometry(6.2, 2.88), new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { opacity: { value: 1 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float opacity;
      void main() {
        vec2 p = abs(vUv * 2. - 1.);
        float f = 1. - smoothstep(.42, 1., pow(pow(p.x, 4.) + pow(p.y, 4.), .25));
        gl_FragColor = vec4(.85 * f, 0., 0., f * opacity);
      }
    `,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -.014;
  return shadow;
}

export function makeScene() {
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, .05, 50);
  const parts = makeBody();
  const shell = surface(parts.shell);
  const lamps = surface(parts.lamps);
  const pane = surface(parts.windowPane);
  const driver = makeDriver();
  const cabin = surface(driver.cabin);
  const head = surface(driver.head);
  const hand = surface(driver.hand);
  head.position.set(.204, 1.075, .532);
  head.scale.setScalar(.93);
  hand.position.set(...driver.wrist);
  scene.add(pane, cabin, head, hand);
  const hood = surface(makeHood());
  const engine = surface(makeEngine());
  const shadow = ground();
  scene.add(shell, lamps, hood, engine, shadow);
  const tire = makeWheel();
  const wheels = axles.flatMap(x => sides.map(side => {
    const wheel = surface(tire);
    wheel.position.set(x, .362, side * .808);
    wheel.rotation.y = side === 1 ? 0 : Math.PI;
    scene.add(wheel);
    return wheel;
  }));

  const gearbox = new Group();
  const transmission = makeGearbox();
  const frame = surface(transmission.frame);
  const selector = surface(transmission.selector);
  const covers = sides.map(() => surface(transmission.casing));
  covers[0].rotation.x = Math.PI;
  const pairs = gearTeeth.map((teeth, i) => sides.map((side, j) => {
    const count = j ? 36 - teeth : teeth;
    const gear = surface(makeGear(count));
    gear.position.set(gearX(i), 0, side * spacing / 2);
    return { gear, count, side };
  }));
  const gears = pairs.flat().map(({ gear }) => gear);
  gearbox.add(frame, selector, ...covers, ...gears);
  scene.add(gearbox);
  const body = [shell, lamps, hood, pane, ...wheels];
  const drive = [selector, ...gears, frame];
  const projectParts = [[hood], drive, [engine], [shell, lamps, pane], wheels];

  // All gear changes hold the same camera. The pullback starts after the last shift.
  function pose(progress: number, width: number, height: number, drag: number, project = -1, windowTravel = 0) {
    const mobile = width <= 760;
    const inspect = windowTravel * (1 - ramp(progress, 0, .38));
    const approach = ramp(inspect, 0, .82);
    const lower = ramp(inspect, .19, .9);
    const rise = ramp(progress, 0, 1);
    const follow = ramp(progress, 1, 2);
    const afterDrive = progress - lastGear;
    const pull = ramp(afterDrive, 0, 1);
    const rear = ramp(afterDrive, 1, 2);
    const explode = ramp(afterDrive, .07, .96) * (1 - ramp(afterDrive, 1, 1.78));
    const open = ramp(progress, .08, .77) * (1 - pull);
    const cutaway = ramp(progress, .48, .95) * (1 - pull);
    const inside = ramp(progress, 1.05, 1.78) * (1 - pull);
    hood.position.set(...hinge);
    hood.position.y += explode * 1.45;
    hood.rotation.z = -open * 1.22 - explode * .14;
    engine.position.set(...motorCenter);
    engine.position.y += explode * .93;
    engine.material.uniforms.front.value = .04 * (cutaway - inside);
    engine.material.uniforms.opacity.value = 1 - inside;
    engine.visible = inside < 1;
    for (const part of body) {
      part.visible = inside < 1;
      part.material.uniforms.fade.value = cutaway * .994;
      part.material.uniforms.opacity.value = 1 - inside;
    }
    // Keep the pane on its inclined runners. Its visible upper edge travels
    // from the roof down behind the beltline, revealing the seated driver.
    pane.material.uniforms.glassTop.value = lerp(1.27, .89, lower);
    pane.visible = pane.visible && lower < 1;
    cabin.visible = head.visible = hand.visible = lower > 0;
    head.rotation.y = lerp(-1.16, -.21, ramp(inspect, .39, .88));
    hand.rotation.z = .23 + Math.sin(ramp(inspect, .49, 1) * Math.PI * 3) * .32;

    for (const wheel of wheels) wheel.position.z = Math.sign(wheel.position.z) * (.808 + .82 * explode);
    shadow.material.uniforms.opacity.value = 1 - ramp(progress, .22, .6) + ramp(afterDrive, 1.65, 1.98);
    shadow.visible = shadow.material.uniforms.opacity.value > 0;

    const reveal = ramp(progress, 1.1, 1.63) * (1 - ramp(afterDrive, 1.36, 1.78));
    const split = ramp(progress, 1.42, 1.94) * (1 - ramp(afterDrive, 1, 1.41));
    gearbox.visible = reveal > 0;
    gearbox.position.set(.05, .445 + 1.36 * explode, 0);
    if (gearbox.visible) {
      const shift = clamp(progress - 2, 0, gearTeeth.length - 1);
      const selected = Math.round(shift);
      const index = Math.floor(shift);
      const slide = index + ramp(shift - index, .19, .81);
      selector.position.x = gearX(slide);
      selector.material.uniforms.accent.value = 1;
      for (const part of [frame, selector, ...gears]) {
        part.material.uniforms.opacity.value = reveal;
        part.material.uniforms.front.value = .058 * inside;
      }
      covers.forEach((cover, i) => {
        cover.position.z = sides[i] * split * .884;
        cover.visible = split < 1;
        cover.material.uniforms.opacity.value = reveal * (1 - split);
        cover.material.uniforms.front.value = .058 * inside;
      });
      pairs.forEach((pair, i) => pair.forEach(({ gear, side, count }) => {
        // Both gears advance the same number of teeth in opposite directions.
        const phase = side > 0 ? .5 : 0;
        gear.rotation.x = side * (shift * 5 + phase) * 2 * Math.PI / count;
        gear.material.uniforms.accent.value = i === selected ? 1 - pull : 0;
      }));
    }
    // During Experience the active gear controls the transmission highlight.
    for (const [i, assembly] of projectParts.entries()) {
      if (assembly === drive && !explode) continue;
      for (const part of assembly) {
        part.material.uniforms.accent.value = project === i ? explode : 0;
        if (part.material.uniforms.accent.value < .5) part.material.uniforms.opacity.value *= 1 - .43 * explode;
      }
    }

    const path = (intro: number, motor: number, drive: number, exploded: number, tail: number) =>
      lerp(lerp(lerp(lerp(intro, motor, rise), drive, follow), exploded, pull), tail, rear);
    const turn = drag * (1 - ramp(progress, 0, .38));
    const angle = lerp(path(-.934, -1.05, -.55, -.51, 1.23), -.205, approach) + turn * (1 - .42 * approach);
    const pitch = lerp(path(.188, .826, .795, .401, .19), .063, approach);
    const distance = lerp(path(8.65, 3.6, 4.3, 11.3, 9.6), 3.2, approach);
    const focus = new Vector3(
      path(-.31, motorCenter[0], .05, -.08, .92),
      path(.64, motorCenter[1], .5, 1.18, .682), 0,
    ).lerp(new Vector3(.106, 1.014, .595), approach);
    const fit = (w: number, h: number, units: number) => Math.min(width * w, height * h) / units;
    const size = lerp(path(
      fit(mobile ? 1.024 - Math.max(turn, 0) * .32 : .777, 1.37, 5.08),
      fit(mobile ? .78 : .45, mobile ? .31 : .65, 1.55),
      fit(mobile ? .94 : .5, mobile ? .315 : .76, 2.34),
      fit(mobile ? .955 : .515, mobile ? .36 : .89, 5.75),
      fit(mobile ? .933 : .508, mobile ? .51 : .876, 3.19),
    ), Math.min(width * (mobile ? .84 : .54), height * .715), approach);
    const centerX = (mobile ? path(.533, .5, .522, .51, .506) : path(.532, .5, .718, .705, .709)) - turn * .104;
    const centerY = mobile
      ? path(.536, .285, height < 621 ? .211 : .23, height < 621 ? .205 : .235, .33)
      : lerp(path(.543, .53, .52, .516, .513), .576, approach);
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - pitch, angle).add(focus);
    camera.lookAt(focus);
    camera.fov = 2 * Math.atan(height / (2 * size * distance)) * 180 / Math.PI;
    camera.setViewOffset(width, height, width * (.5 - lerp(centerX, .5, approach)), height * (.5 - centerY), width, height);
    camera.updateMatrixWorld();
  }

  return { scene, camera, engine, pose, pane };
}
