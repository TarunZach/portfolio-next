import { animate, eases } from "animejs";
import { useEffect, useRef } from "react";
import { contactStop, lastGear, projectsStop, shiftHeight, shifts } from "./experience";
import type { createRenderer } from "./ascii";

type StageProps = {
  dark: boolean;
  project: number;
  windowDown: boolean;
  onWindowChange: (down: boolean) => void;
  onLive: (active: boolean) => void;
  onReading: (position: { section: number; role: number }) => void;
};

const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const fraction = (value: number, start: number, end: number) => clamp((value - start) / Math.max(1, end - start));

export function Stage({ dark, project, windowDown, onWindowChange, onLive, onReading }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const options = useRef({ dark, project, windowDown });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    options.current = { dark, project, windowDown };
    redraw.current();
  }, [dark, project, windowDown]);

  useEffect(() => {
    const surface = canvas.current!;
    const root = surface.parentElement!;
    const sections = Array.from(root.querySelectorAll("section"));
    const handle = root.querySelector<HTMLElement>(".drag-area")!;
    const leaders = Array.from(root.querySelectorAll<SVGSVGElement>(".leader"));
    const motion = matchMedia("(prefers-reduced-motion: reduce), (max-height: 530px)");
    let renderer: ReturnType<typeof createRenderer> | undefined;
    let disposed = false, frame = 0, revision = 0;
    let position = 0, drag = 0, selected = -1, current = -1;
    let windowTravel = 0;
    let pointer: { id: number; x: number; y: number; initial: number; tappedGlass: boolean } | undefined;
    let lastDraw = 0, slow = 0, coarse = navigator.hardwareConcurrency < 4;
    const light = { strength: 0 };
    const pulse = animate(light, {
      strength: [1, 0], ease: "outQuad", duration: 880, autoplay: false,
      onUpdate: () => requestDraw(),
    });

    function requestDraw() {
      if (!frame && !disposed) frame = requestAnimationFrame(update);
    }

    function resize() {
      if (renderer) renderer.resize(surface.clientWidth, surface.clientHeight, coarse);
      requestDraw();
    }

    // Use actual section positions so anchors, resizing and reverse scroll
    // always lead to exactly the same camera, text and selector positions.
    function update(time: number) {
      frame = 0;
      const live = root.classList.contains("live");
      const y = Math.max(0, window.scrollY);
      const tops = sections.map(section => section.getBoundingClientRect().top + y);
      const [, stack, work, projects, contact] = tops;
      const unit = sections[0].offsetHeight;
      const shift = Math.min(shifts, Math.max(0, (y - work) / (unit * shiftHeight / 100)));
      const progress = fraction(y, 0, stack) + fraction(y, work - unit, work) + shift
        + fraction(y, projects - unit, projects)
        + fraction(y, contact - unit, Math.min(contact, document.documentElement.scrollHeight - innerHeight));
      const active = live ? [0, .55, 1.55, projectsStop - .45, contactStop - .45].filter(stop => progress >= stop).length - 1
        : tops.filter(top => top <= y + innerHeight * .45).length - 1;
      const role = Math.round(shift);
      if (selected !== role || current !== active) {
        selected = role;
        current = active;
        onReading({ section: active, role });
      }
      if (!renderer || !live) return;

      if (progress >= contactStop - .04 && position < contactStop - .04) pulse.restart();
      if (progress < contactStop - .04 && position >= contactStop - .04) {
        pulse.pause();
        light.strength = 0;
      }
      if (progress >= .38) {
        drag = 0;
        windowTravel = 0;
        if (options.current.windowDown) onWindowChange(false);
      }
      position = progress;
      const distances = [progress, Math.abs(1 - progress), Math.max(2 - progress, progress - lastGear), Math.abs(projectsStop - progress), contactStop - progress];
      const interval = time - lastDraw;
      lastDraw = time;
      if (!coarse && interval < 90) {
        slow = interval > 26 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 9) {
          coarse = true;
          resize();
        }
      }
      // Reversing the switch changes direction from the current position.
      const target = options.current.windowDown && progress < .38 ? 1 : 0;
      if (windowTravel !== target) {
        windowTravel = clamp(windowTravel + (target ? 1 : -1) * Math.min(42, interval) / 1150);
        if (windowTravel !== target) requestDraw();
      }
      surface.style.setProperty("--inspect", String(eases.outQuad(clamp(windowTravel / .35)) * clamp(1 - progress / .38)));
      renderer.draw(progress, drag, options.current.dark, options.current.project,
        progress >= contactStop - .04 ? light.strength : 0, windowTravel);

      if (distances[1] < .3 && innerWidth > 760) {
        const starts = leaders.map(line => line.getBoundingClientRect());
        for (const [i, line] of leaders.entries()) {
          const point = renderer.projectAnchor(i);
          const x = point.x - starts[i].left, y = point.y - starts[i].top;
          const elbow = x - Math.sign(x) * Math.min(Math.abs(y), Math.abs(x * .6));
          line.children[0].setAttribute("d", `M0 0 H${elbow} L${x} ${y}`);
          line.children[1].setAttribute("cx", String(x));
          line.children[1].setAttribute("cy", String(y));
        }
      }
      sections.forEach((section, i) => {
        const duration = i === 1 ? .2 : i === 0 ? .25 : .35;
        const visible = eases.outQuad(clamp(1 - (distances[i] - .055) / duration));
        section.style.setProperty("--reveal", String(visible));
      });
    }

    function start(event: PointerEvent) {
      if (event.button || !event.isPrimary || position > .12) return;
      pointer = {
        id: event.pointerId, x: event.clientX, y: event.clientY, initial: drag,
        tappedGlass: renderer?.overWindow(event.clientX, event.clientY) ?? false,
      };
      handle.setPointerCapture(pointer.id);
    }
    function move(event: PointerEvent) {
      if (!pointer) {
        handle.classList.toggle("over-window", !!renderer?.overWindow(event.clientX, event.clientY));
        return;
      }
      if (pointer.id !== event.pointerId || position > .12) return;
      if (pointer.tappedGlass && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 6) return;
      pointer.tappedGlass = false;
      const delta = (event.clientX - pointer.x) / handle.offsetWidth;
      drag = Math.max(-.42, Math.min(.49, pointer.initial + delta * 1.65));
      requestDraw();
    }
    function release(event: PointerEvent) {
      if (pointer?.id === event.pointerId && pointer.tappedGlass && position <= .12) {
        onWindowChange(!options.current.windowDown);
      }
      end();
    }
    function end() { pointer = undefined; }

    function fallback() {
      revision++;
      pulse.pause();
      renderer?.dispose();
      renderer = undefined;
      onLive(false);
      requestDraw();
    }

    async function setup() {
      if (motion.matches) return fallback();
      const version = ++revision;
      try {
        const context = surface.getContext("webgl2", { alpha: true, premultipliedAlpha: false, antialias: false });
        if (!context) return fallback();
        const [{ createRenderer }] = await Promise.all([import("./ascii"), document.fonts.ready]);
        if (disposed || version !== revision) return;
        renderer = createRenderer(surface, context);
        onLive(true);
        resize();
      } catch (error) {
        console.warn("Using static portfolio illustrations.", error);
        fallback();
      }
    }

    redraw.current = requestDraw;
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    observer.observe(surface);
    handle.addEventListener("pointerdown", start);
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", release);
    handle.addEventListener("lostpointercapture", end);
    window.addEventListener("scroll", requestDraw, { passive: true });
    window.addEventListener("resize", resize);
    motion.addEventListener("change", setup);
    surface.addEventListener("webglcontextlost", fallback);
    setup();
    return () => {
      disposed = true;
      pulse.cancel();
      renderer?.dispose();
      observer.disconnect();
      cancelAnimationFrame(frame);
      handle.removeEventListener("pointerdown", start);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", release);
      handle.removeEventListener("lostpointercapture", end);
      window.removeEventListener("scroll", requestDraw);
      window.removeEventListener("resize", resize);
      motion.removeEventListener("change", setup);
      surface.removeEventListener("webglcontextlost", fallback);
    };
  }, [onLive, onReading, onWindowChange]);

  return (
    <>
      <canvas aria-hidden ref={canvas} />
      <div className="drag-area" aria-hidden />
    </>
  );
}
