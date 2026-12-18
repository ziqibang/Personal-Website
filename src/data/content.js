// Edit this file to update all the text on the site.
// In project and sketch descriptions, **double asterisks** highlight a phrase. One or two each, a few words long.
export const profile = {
  name: 'Abby Xiong',
  role: 'Computer Science and Arts',
  role_additional: 'Additional major in HCI',
  minor: 'Minor in Philosophy',
  school: 'Carnegie Mellon University',
  school_url: 'https://www.cmu.edu',
  location: 'Pittsburgh, PA',
  tagline: "I'm an undergraduate at Carnegie Mellon University studying Computer Science and Arts, with an additional major in Human-Computer Interaction and a minor in Philosophy.",
  about: [
    'My research is in human-AI interaction and AI governance: how people evaluate, contest, and govern AI systems, especially where AI meets creative work, creators\' rights, and privacy.',
  ],
  // A square photo in public/images. It shows as a halftone, and plain on hover and on touchscreens.
  // Leave it empty ('') to show the live pattern instead.
  photo: '/images/abby-xiong.jpg',
  interests: ['Human-AI interaction', 'AI governance', 'Creative work and creators\' rights', 'Privacy'],
  links: [
    { label: 'GitHub', url: 'https://github.com/ziqibang' },
    { label: 'OpenProcessing', url: 'https://openprocessing.org/@abbyx' },
  ],
  skills: ['JavaScript', 'React', 'HTML', 'CSS', 'Git'],
  email: 'abbyx@andrew.cmu.edu',
}

export const research = [
  {
    role: 'Undergraduate Research Assistant (SURA Fellow)',
    org: 'PeeX Lab, Heinz College, CMU',
    detail: 'Advisor: Prof. Alessandro Acquisti',
    dates: 'May 2026 – Present',
    description: 'Contribute to the Internet Behavior Experiment, a large-scale randomized field experiment testing whether behavioral ad tracking causally changes consumer purchase behavior. Built data pipelines for 20K+ participants and a hybrid purchase-detection pipeline (rule-based and LLM-based) that reached 95.9% accuracy.',
  },
  {
    role: 'Research Assistant',
    org: 'School of Computing and Information, University of Pittsburgh',
    dates: 'Sep 2026 – Present',
    description: 'Research on how small community nonprofits adopt, adapt, and are affected by AI tools, and what support they need to use them responsibly with limited staff, budgets, and technical capacity.',
  },
  {
    role: 'AI & Society Fellow',
    org: 'Block Center for Technology and Society, CMU',
    dates: 'Oct 2026 – Present',
    description: 'Year-long interdisciplinary fellowship on the societal impacts of AI. Examining how public debate over AI divides along technical fluency and whose livelihoods are at stake.',
  },
  {
    role: 'Research Assistant',
    org: 'Human-Computer Interaction Institute, CMU',
    dates: 'Jan 2026 – May 2026',
    description: 'Literature reviews on LLM-as-a-judge evaluation and AI policy evaluation frameworks. Co-designed prototypes of an AI-based rubric deliberation tool that helps experts surface and reconcile disagreements when evaluating AI systems.',
  },
]

// courses: newest first. A number or semester left as '' just isn't shown.
export const teaching = [
  {
    org: 'Carnegie Mellon University',
    role: 'Teaching Assistant',
    courses: [
      { number: '17-214', name: 'Agentic Software Development', semester: 'Spring 2027' },
      { number: '36-225', name: 'Intro to Probability Theory', semester: 'Fall 2026 – Spring 2027' },
      { number: '85-211', name: 'Cognitive Psychology', semester: 'Spring 2026' },
    ],
    description: 'Lead weekly recitations and office hours for 30+ students; grade assignments, quizzes, and exams with constructive feedback.',
  },
]

export const honors = [
  { title: 'AI & Society Fellowship, Block Center for Technology and Society, CMU', year: '2026–2027' },
  { title: 'Summer Undergraduate Research Award (SURA), CMU', year: '2026' },
  { title: 'Film-Making and Post-Production Fellowship, The Andy Warhol Museum', year: '2026' },
]

// url is optional: leave it out and the title just won't be a link
// demo is optional: 'ourhouse' and 'cmu-fence' show the live previews in components/
export const projects = [
  {
    title: 'OurHouse',
    description: 'Full-stack web app deployed on AWS EC2 (Nginx, Gunicorn, MySQL). **Led frontend design** and development for a team of four.',
    tags: ['Django', 'React', 'AWS'],
    url: 'https://github.com/ziqibang/OurHouse',
    demo: 'ourhouse',
  },
  {
    title: 'CMU Fence',
    description: "Real-time collaborative pixel canvas inspired by CMU's Fence: enter a room code and **paint alongside everyone** else in the room. Made at HackCMU Fall 2025 by a team of four.",
    tags: ['React', 'Firebase'],
    url: 'https://github.com/cjin3/CMU_Fence',
    demo: 'cmu-fence',
  },
]

// p5.js sketches. Each one's files go in public/sketches/<id>/, starting from its index.html.
// id: the name of that folder
// width, height: the size passed to createCanvas() (any size works if it uses windowWidth/windowHeight)
// Optional: camera / microphone (asks for a click before starting),
// heavy (runs apart from the page so it can't slow it down; only for sketches that load no files),
// loadingNote (shown until the sketch draws its first picture),
// credit (for forks; url links to the original)
export const sketches = [
  {
    id: 3044477,
    title: 'Shader Composition',
    description: 'A kaleidoscopic pattern of flowers and stars, drawn by a **fragment shader**.',
    width: 960,
    height: 540,
    credit: { title: 'Shader Template (p5.js 2.3)', author: 'Golan Levin', url: 'https://openprocessing.org/@golan/3038198' },
  },
  {
    id: 3016769,
    title: 'Spider',
    description: 'Your left **hand becomes a puppet** with fingers for legs. Open your mouth or shake your hand to change its face, and click it to **give it your voice**, pitched up (wear headphones).',
    width: 640,
    height: 480,
    camera: true,
    microphone: true,
    loadingNote: 'Loading, this can take 15 seconds',
    credit: { title: 'MediaPipe_2026!', author: 'Golan Levin', url: 'https://openprocessing.org/@golan/2760298' },
  },
  {
    id: 3040201,
    title: 'Custom Pixel',
    description: 'Your webcam image, redrawn by about a thousand **spiraling pixel stars** and their trails.',
    width: 640,
    height: 480,
    camera: true,
  },
  {
    id: 3000016,
    title: 'Freestyle Rhythm Loop',
    description: 'A **15-second loop** of shooting stars over grass and rippling water.',
    width: 640,
    height: 640,
  },
  {
    id: 3051810,
    title: 'Feedback Loop',
    description: 'A drawing that **reads itself** before each new burst, then grows spikes into its emptiest spot. Click it, then **press R** for a new drawing or Space to pause.',
    width: 816,
    height: 1056,
    heavy: true,
  },
]
