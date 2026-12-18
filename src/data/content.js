// Edit this file to update all the text on the site.
// In the About text and in project and sketch descriptions, **double asterisks** highlight a phrase. One or two each, a few words long.
export const profile = {
  name: 'Abby Xiong',
  role: 'Computer Science and Arts',
  role_additional: 'Additional major in HCI',
  minor: 'Minor in Philosophy',
  school: 'Carnegie Mellon University',
  school_url: 'https://www.cmu.edu',
  location: 'Pittsburgh, PA',
  tagline: "I'm an undergraduate at Carnegie Mellon University studying Computer Science and Arts, with an additional major in Human-Computer Interaction.",
  about: [
    'Currently, my research interest lies in **how people and AI systems make judgments together**, and I design tools that make technology feel more thoughtful, fair and human.',
  ],
  // A square photo in public/images. It shows as a halftone, and plain on hover and on touchscreens.
  // Leave it empty ('') to show the live pattern instead.
  photo: '/images/abby-xiong.jpg',
  interests: [
    'Human-AI Collaboration',
    'Social Computing',
    'Responsible AI & AI Policy',
    'AI Evaluation',
    'Creative Computing',
    'Data Management',
  ],
  links: [
    { label: 'GitHub', url: 'https://github.com/ziqibang' },
    { label: 'OpenProcessing', url: 'https://openprocessing.org/@abbyx' },
  ],
  languages: ['Python', 'C', 'Java', 'JavaScript', 'SQL', 'HTML/CSS'],
  tools: ['React', 'Django', 'REST APIs', 'AWS', 'Git'],
  email: 'abbyx@andrew.cmu.edu',
}

export const research = [
  {
    role: 'Undergraduate Researcher',
    org: 'School of Computing and Information, University of Pittsburgh',
    dates: 'Sep 2026 – Present',
    description: 'Research on how small community nonprofits adopt, adapt, and are affected by AI tools, and what support they need to use them responsibly with limited staff, budgets, and technical capacity.',
  },
  {
    role: 'Research Assistant',
    org: 'Heinz College, Carnegie Mellon University',
    dates: 'May 2026 – Present',
    description: 'Contribute to the Internet Behavior Experiment, a large-scale randomized field experiment testing whether behavioral ad tracking causally changes consumer purchase behavior. Built data pipelines for 20K+ participants and a hybrid purchase-detection pipeline (rule-based and LLM-based) that reached 95.9% accuracy.',
  },
  {
    role: 'Research Assistant',
    org: 'Human-Computer Interaction Institute, Carnegie Mellon University',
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

// description is optional: leave it out and only the title, organisation and year show
export const honors = [
  {
    title: '2nd Place, CMU Student IronViz Data Visualization Challenge',
    org: 'Carnegie Mellon University',
    year: '2026',
    description: 'Analyzed campus data on AI usage at CMU and turned the findings into visualizations that surface trends and patterns for university leadership.',
  },
  {
    title: 'AI & Society Fellow',
    org: 'Block Center for Technology and Society, Carnegie Mellon University',
    year: '2026–2027',
    description: 'Year-long interdisciplinary fellowship on the societal impacts of AI. My work looks at how public debate over AI splits along lines of technical fluency and whose livelihoods are at stake.',
  },
  {
    title: 'Filmmaking & Post-Production Fellow',
    org: 'The Warhol Academy, The Andy Warhol Museum',
    year: '2026',
    description: 'Worked on client productions as a production assistant and camera operator while developing independent creative projects. Clients included the Carnegie Museum, Kamin Science Center, and The Andy Warhol Museum.',
  },
  {
    title: "Dean's List",
    org: 'Carnegie Mellon University',
    year: 'Fall 2024, Fall 2025, Spring 2026, Fall 2026',
  },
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
