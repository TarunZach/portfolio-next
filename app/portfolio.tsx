"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { roles, shiftHeight, shifts } from "./experience";
import { Stage } from "./stage";

const github = "https://github.com/TarunZach";
const email = "tarunz.atwork@gmail.com";
const linkedin = "https://www.linkedin.com/in/tarun-zacharias2206/";
const sections = ["Intro", "Stack", "Experience", "Projects", "Contact"];

const skills = [
  ["Interface", "React, Next.js, Electron, TypeScript, HTML, CSS"],
  ["Backend", "Node.js, Java, Spring Boot, Camunda"],
  ["Infrastructure", "AWS, Docker, CI/CD, Github Actions, Terraform"],
];

const projects = [
  {
    name: "Autonomous driving in CARLA",
    href: `${github}/autonomous-driving-module-carla`,
    text: "I built a Python module for CARLA to test lane keeping and emergency braking in fog, on icy roads and around pedestrians.",
  },
  {
    name: "Open Learn",
    href: `${github}/open-learn`,
    text: "Open Learn uses AI to turn a topic into short lessons. Read and take quizzes, or listen to the course like a podcast.",
  },
  {
    name: "OpenCL video compressor",
    href: `${github}/video_compression_opencl`,
    text: "I used OpenCL and OpenCV to compress video on the GPU. A Qt dashboard shows CPU and memory usage while the video encodes.",
  },
  {
    name: "Password analyzer",
    href: `${github}/pw-cracking-analysis-tool`,
    text: "I built a Python desktop app with Tkinter to illustrate why predictable passwords are easier to guess.",
  },
  {
    name: "MusicGen bot",
    href: `${github}/Music-Generation_MusicGen`,
    text: "Describe a mood or an instrument and the bot turns your prompt into an audio clip using Meta’s pretrained MusicGen model.",
  },
];

function Arrow({
  direction = "out",
}: {
  direction?: "down" | "up" | "out" | "both";
}) {
  return (
    <svg
      className={`arrow ${direction}`}
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M12 1v21m-7-7 7 7 7-7" />
      {direction === "both" && <path d="M5 8l7-7 7 7" />}
    </svg>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <h2>
      <span>
        {children}
        <b>.</b>
      </span>
    </h2>
  );
}

function Still({ art }: { art: string }) {
  return (
    <div className="still" aria-hidden>
      <pre>{art}</pre>
    </div>
  );
}

export default function Portfolio({ views }: { views: string[] }) {
  const [live, setLive] = useState<boolean | null>(null);
  const [windowDown, setWindowDown] = useState(false);
  const [dark, setDark] = useState(false);
  const [{ section, role }, setReading] = useState({ section: 0, role: 0 });
  const [hover, setHover] = useState(-1);
  const [focus, setFocus] = useState(-1);
  const [expanded, setExpanded] = useState(-1);

  useEffect(() => {
    try {
      setDark(localStorage.getItem("theme") === "dark");
    } catch {}
  }, []);

  // The exported document is shorter than the scroll-driven layout. Resolve
  // a direct visit again once the sticky panels and job markers exist.
  useLayoutEffect(() => {
    if (live && location.hash) {
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "instant" });
    }
  }, [live]);

  function toggleTheme() {
    setDark(!dark);
    try {
      localStorage.setItem("theme", dark ? "light" : "dark");
    } catch {}
  }

  return (
    <div
      className={`portfolio${live ? " live" : ""}${dark ? " dark" : ""}`}
      data-ready={live !== null}
    >
      <header>
        <a
          className="monogram"
          href="#intro"
          aria-label="Tarun Zacharias, back to top"
        >
          <svg
            width="58"
            height="26"
            viewBox="0 0 60 26"
            fill="currentColor"
            aria-hidden
          >
            <path d="M3 2h21l-2 5.5h-7L9 24H2l6-16.5H1Zm23 0h21l-2 5-16.5 11.5h13L39.5 24h-22l1.8-5L36 7.5H24Z" />
            <path d="M50 2h3L45 24h-3zm5 0h3L50 24h-3z" className="stripes" />
          </svg>
        </a>
        <nav aria-label="Sections">
          {sections.slice(1).map((name, i) => (
            <a
              key={name}
              href={"#" + name.toLowerCase()}
              aria-current={section === i + 1 ? "location" : undefined}
            >
              {name}
            </a>
          ))}
        </nav>
        <button
          className="theme"
          type="button"
          aria-label="Dark mode"
          aria-pressed={dark}
          onClick={toggleTheme}
          title={dark ? "Use light mode" : "Use dark mode"}
        >
          <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden>
            <circle
              cx="12"
              cy="12"
              r="9.4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <path d="M12 2.6a9.4 9.4 0 0 0 0 18.8Z" fill="currentColor" />
          </svg>
        </button>
      </header>
      <Stage
        dark={dark}
        windowDown={windowDown}
        onWindowChange={setWindowDown}
        project={hover >= 0 ? hover : focus >= 0 ? focus : expanded}
        onLive={setLive}
        onReading={setReading}
      />
      <main>
        <section id="intro" aria-label="Intro">
          <div className="panel">
            <div className="identity">
              <h1>
                Tarun Zacharias<b>.</b>
              </h1>
              <p>Full-stack developer based in Berlin</p>
            </div>
            <Still art={windowDown ? views[5] : views[0]} />
            <div className="intro-foot">
              <a href="#stack">
                <Arrow direction="down" />
                Scroll to explore
              </a>
              <div className="car-controls">
                <span className="drag-hint">
                  <Arrow direction="both" />
                  Drag to rotate
                </span>
                <button
                  type="button"
                  className="window-toggle"
                  data-open={windowDown}
                  onClick={() => setWindowDown((down) => !down)}
                  aria-label={
                    windowDown
                      ? "Roll driver’s window up"
                      : "Roll driver’s window down"
                  }
                >
                  <svg
                    width="21"
                    height="18"
                    viewBox="0 0 24 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden
                  >
                    <path d="M2 17V9l7-6h12v14Z" />
                    <path
                      className="window-arrow"
                      d="M14 6v8m-3.5-3.5L14 14l3.5-3.5"
                    />
                  </svg>
                  {windowDown ? "Roll window up" : "Roll window down"}
                </button>
                <span className="sr-only" role="status">
                  {windowDown && "Tarun waves from the driver’s seat."}
                </span>
              </div>
              <span className="caption">
                <span>1969</span> Mustang Mach 1
              </span>
            </div>
          </div>
        </section>

        <section id="stack" aria-label="Tech stack">
          <div className="panel">
            <Still art={views[1]} />
            <div className="content">
              <Heading>Tech stack</Heading>
              <ol>
                {skills.map(([name, tools], i) => (
                  <li key={name}>
                    <span className="number">0{i + 1}</span>
                    <div>
                      <h3>{name}</h3>
                      <p>{tools}</p>
                    </div>
                    <svg className="leader" width="1" height="1" aria-hidden>
                      <path />
                      <circle r="5" />
                    </svg>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section
          id="experience"
          aria-label="Experience"
          style={
            live ? { minHeight: 120 + shifts * shiftHeight + "svh" } : undefined
          }
        >
          {live &&
            roles.map(({ id }, i) => (
              <span
                className="stop"
                key={id}
                id={id}
                style={{ top: i * shiftHeight + "svh" }}
                aria-hidden
              />
            ))}
          <div className="panel">
            <Still art={views[2]} />
            <div className="content">
              <Heading>Experience</Heading>
              <nav className="role-index" aria-label="Employers">
                {roles.map(({ id, year, employer, position }, i) => (
                  <a
                    href={"#" + id}
                    key={id}
                    aria-current={role === i ? "step" : undefined}
                  >
                    <span>{year}</span>
                    {employer}
                    {position && <small>{position}</small>}
                    <Arrow />
                  </a>
                ))}
              </nav>
              <div className="details" aria-live="polite">
                {roles.map(({ id, year, employer, title, text, tools }, i) => (
                  <article
                    key={id}
                    id={live ? undefined : id}
                    hidden={live === true && role !== i}
                  >
                    <p className="employer">
                      {year} · {employer}
                    </p>
                    <h3>{title}</h3>
                    <p>{text}</p>
                    <p className="tools">{tools}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="projects" aria-label="Projects">
          <div className="panel">
            <Still art={views[3]} />
            <div className="content">
              <Heading>Projects</Heading>
              {projects.map(({ name, text, href }, i) => (
                <details
                  key={name}
                  name="projects"
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setHover(i);
                  }}
                  onPointerLeave={() => setHover(-1)}
                  onFocus={() => {
                    setHover(-1);
                    setFocus(i);
                  }}
                  onBlur={() => setFocus(-1)}
                  onToggle={(event) => {
                    const open = event.currentTarget.open;
                    setExpanded((current) =>
                      open ? i : current === i ? -1 : current,
                    );
                  }}
                >
                  <summary>
                    <span className="number">0{i + 1}</span>
                    {name}
                    <span className="plus" aria-hidden />
                  </summary>
                  <div className="project-description">
                    <p>{text}</p>
                    <a className="project-link" href={href}>
                      View on GitHub<span className="sr-only"> for {name}</span> <Arrow />
                    </a>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" aria-label="Contact">
          <div className="panel">
            <Still art={views[4]} />
            <div className="content">
              <Heading>Let’s talk</Heading>
              <a className="email" href={"mailto:" + email}>
                {email} <Arrow />
              </a>
              <div className="social">
                <a href={github}>
                  GitHub <Arrow />
                </a>
                <a href={linkedin}>
                  LinkedIn <Arrow />
                </a>
              </div>
            </div>
            <a className="back" href="#intro">
              <Arrow direction="up" />
              Back to top
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
