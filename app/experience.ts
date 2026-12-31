export const roles = [
  {
    id: "sl-consulting",
    year: "2021",
    employer: "SL Consulting",
    title: "Web Developer Intern",
    text: "I built a responsive storefront template and used CSS animations to show shoppers each step of a mock Razorpay checkout.",
    tools: "HTML, CSS, JavaScript",
  },
  {
    id: "tata-elxsi",
    year: "2022",
    employer: "Tata Elxsi",
    title: "Frontend Developer Intern",
    text: "I built React forms and an internal tool that turned Excel data into PDFs and PowerPoint slides, saving the team from copying entries by hand.",
    tools: "React, JavaScript, CSS",
  },
  {
    id: "ink-in-caps",
    year: "2023",
    employer: "Ink In Caps",
    title: "Software Developer Intern",
    text: "I built an Electron app so artists could drag and drop 3D assets into AWS. I also created 15+ reusable components for the team.",
    tools: "Electron, Next.js, TypeScript, AWS",
  },
  {
    id: "freelance",
    year: "2024",
    employer: "Freelance",
    title: "Full-Stack Software Developer",
    text: "I designed and launched a real estate site where visitors could browse listings, send enquiries and book viewings. Photos loaded as people scrolled.",
    tools: "Next.js, Calendly, Web3Forms, Vercel",
  },
  {
    id: "allright",
    year: "2025–2026",
    employer: "Allright",
    position: "Working student",
    title: "Working Student Software Engineer",
    text: "I improved OCR for a legal document portal, integrated Stripe payments and built a tool that transcribed calls for internal review.",
    tools: "Next.js, Spring Boot, AWS Transcribe, Cypress",
  },
  {
    id: "allright-fte",
    year: "2026–now",
    employer: "Allright",
    position: "Full-time",
    title: "Software Engineer · Full-time",
    text: "I was promoted to a full-time role at Allright. I build web interfaces and backend services for Kanzlei Chevalier in Berlin.",
    tools: "Next.js, TypeScript, AWS, Java, Camunda, Python",
  },
];

// One scroll stop per gear. The two following scenes move with the last role.
export const shiftHeight = 50;
export const shifts = roles.length - 1;
export const lastGear = 2 + shifts;
export const projectsStop = lastGear + 1;
export const contactStop = projectsStop + 1;
