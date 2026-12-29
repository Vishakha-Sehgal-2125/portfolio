// All project, tool and review content lives here.
// The versions of her that step out on scroll, in order. `side` is where she lands; the words take the other side.
export const cast = [
  { who: 'lead', title: 'I build AI agents that take repeated work off your team.', text: 'AI/ML engineer and published IEEE researcher. Open to Applied AI and Agentic AI roles, and to freelance projects.' },
  { who: 'dev', side: -1, title: 'I write the code.', text: 'Design, build, test, ship. I stay with a system from the first sketch until it runs without me.', tags: ['Python', 'FastAPI', 'Postgres', 'PyTorch'] },
  { who: 'robot', side: 1, title: 'I build the agents.', text: 'They answer, sort, log and follow up. When one is not sure, it hands over to a person.', tags: ['Claude', 'n8n', 'LangChain', 'Vapi'] },
  { who: 'boss', side: 1, title: 'I talk business.', text: 'I join the client call, find the work that eats your week, and plan what to automate first.', tags: ['Client calls', 'Proposals', 'CRM pipelines'] },
  { who: 'biker', side: 1, title: 'I ride.', text: 'Helmet on, eyes on the road. I work the same way: full focus, and I check the gear before I go.' },
  { who: 'nerd', side: -1, title: 'I do the homework.', text: 'Primary author of a paper on how neural networks get fooled, at the 4th IEEE International Conference ICTBIG-2024.', tags: ['Research', 'Evaluation', 'Testing'] },
  { who: 'all', title: 'You hire one person. All of them show up.', text: '' },
];
export const projects = [
  { need: 'Your website should answer people at 2 am.', name: 'AI front desk for small businesses',
    what: 'Give it a website and visitors get answers from that business’s own pages, with links to the source. When it is not sure, it hands over to a person.',
    did: 'Designed and built all of it: crawler, hybrid search, citations, lead capture, dashboard, and the tests that measure it.',
    proof: 'In my own tests on two demo businesses, it declined all 16 questions the pages could not answer.',
    tools: ['Python', 'FastAPI', 'Postgres + pgvector', 'Supabase', 'Gemini'],
    video: 'deskmate', alt: 'A cafe website chat answers a question about Friday evening and links its sources',
    links: [['Try it on a demo cafe', 'https://vishakha-sehgal-2125.github.io/deskmate-demo-sites/cafe/'], ['Try it on a demo clinic', 'https://vishakha-sehgal-2125.github.io/deskmate-demo-sites/clinic/']],
    note: 'The demo runs on free hosting, so the first answer can take a minute or two.', hue: 'crimson' },
  { need: 'Your phone rings in two languages.', name: 'AI voice receptionist for a clinic',
    what: 'A demo receptionist that takes patient calls in Spanish and Basque.',
    did: 'Designed the call flows and chose the tool stack.',
    flow: ['Caller speaks', 'Deepgram listens', 'Vapi runs the call', 'n8n does the task', 'Azure TTS or ElevenLabs replies'],
    tools: ['Vapi', 'Deepgram', 'Azure TTS', 'ElevenLabs', 'n8n'], hue: 'blue' },
  { need: 'Your meetings mix languages.', name: 'Live meeting captions and translation',
    what: 'A Chrome extension captions a meeting as it happens and translates it. A local app keeps every meeting searchable and summarised. Nothing leaves the computer.',
    did: 'Built the extension, the history app and the accuracy tests in English, Hindi and Hinglish.',
    tools: ['Whisper', 'NLLB', 'Flask', 'SQLite', 'Ollama', 'Chrome extension'],
    video: 'dubhashi-dash', alt: 'Dashboard with saved meetings, a summary and a searchable transcript', hue: 'cyan' },
  { need: 'You need to know if a story is worth sharing.', name: 'Misinformation checker',
    what: 'Paste text, a link or a screenshot. It says whether the writing reads as reliable or misleading and shows the words that tipped it.',
    did: 'Rebuilt my earlier fake news detector (TF-IDF with Naive Bayes, then BERT) with explanations, a feedback loop and tests of what breaks it.',
    tools: ['PyTorch', 'DistilBERT', 'scikit-learn', 'Tesseract OCR', 'Flask'],
    image: 'kasauti', alt: 'Result screen saying a post reads like a misleading story, with the deciding words highlighted', hue: 'violet' },
];
export const more = [
  { need: 'You can’t see where the week went', name: 'Trackly, an in-house time and productivity tracker', what: 'Weekly task planning, separate admin and employee access, reporting dashboards and automated task management. I later moved its data from Google Sheets to Postgres.', tools: ['Google Apps Script', 'Google Sheets', 'JavaScript', 'Supabase'] },
  { need: 'Leads slip through the cracks', name: 'CRM and automations for home-service businesses', what: 'Sales pipeline, booking calendar, tag-driven workflows, and email authentication so messages reach the inbox.', tools: ['GoHighLevel', 'SPF, DKIM, DMARC'] },
  { need: 'You don’t know which calls you missed', name: 'Call tracking and reporting for a service business', what: 'Call tracking and reports set up inside the CRM the team already uses.', tools: ['GoHighLevel'] },
  { need: 'Your proposals live in ten places', name: 'Lead-pipeline CRM in a spreadsheet', what: 'Follows each lead from first invitation to hired, in a sheet the team already knows.', tools: ['Google Sheets', 'Google Apps Script'] },
  { need: 'You have hours of audio and no notes', name: 'AI media processing pipeline', what: 'Turns video and audio into transcripts in several languages, with optional summaries and translation.', tools: ['OpenAI Whisper', 'Flask'] },
  { need: 'You need a website that means business', name: 'Websites for agencies, consultants and insurers', what: 'A Next.js company website, a WordPress site for a tech consulting firm with its project tracker, executive dashboard and CRM, and a landing page for an AI consultancy. A WordPress site for an insurance agency is in progress.', tools: ['Next.js', 'WordPress', 'ClickUp', 'HubSpot', 'GoHighLevel'] },
  { need: 'Your team asks AI the same thing daily', name: 'Reusable Claude skills and projects', what: 'Shared setups for business development, client communication, SEO and content, so good results do not depend on who writes the prompt.', tools: ['Claude Projects', 'Claude skills', 'Claude Code'] },
  // Candidate onboarding: add { need, name, what, tools, link: ['Label', 'https://...'] } when the link is ready.
];
export const combos = [
  ['Automate a workflow', ['Claude', 'n8n', 'REST APIs', 'Google Apps Script']],
  ['Answer from your documents', ['LangChain', 'FAISS', 'Vector search', 'Postgres / Supabase']],
  ['Pick up the phone', ['Vapi', 'Deepgram', 'Azure TTS', 'ElevenLabs']],
  ['Teach a model your labels', ['PyTorch', 'HuggingFace Transformers', 'BERT', 'scikit-learn']],
  ['Read, watch and listen', ['OpenAI Whisper', 'Tesseract OCR', 'Newspaper3k', 'Flask']],
  ['Keep every lead', ['GoHighLevel', 'HubSpot', 'ClickUp', 'Google Sheets']],
  ['Launch a website', ['Next.js', 'WordPress', 'HTML', 'CSS', 'JavaScript']],
  ['Make it move', ['Google Flow', 'Higgsfield', 'CapCut', 'Blender', 'Loom']],
];
export const others = ['Python', 'C++', 'C', 'SQL', 'MongoDB', 'FastAPI', 'Git', 'GitHub', 'Codex', 'Power BI'];
export const skills = [
  ['robot', 'cyan', 'Build AI that acts', ['AI agent development', 'Workflow automation', 'Voice agent call flows', 'Human approval steps', 'Reusable Claude skills']],
  ['nerd', 'violet', 'Make models useful', ['Transformer fine-tuning', 'Retrieval (RAG)', 'Text classification', 'Speech to text and OCR', 'Evaluation and testing']],
  ['dev', 'blue', 'Connect the business', ['CRM pipelines and calendars', 'API integration', 'Spreadsheet automation', 'Dashboards and reporting', 'Email authentication']],
  ['boss', 'amber', 'Bring people along', ['Client calls', 'Proposals', 'Loom walkthroughs', 'Visual growth plans', 'AI video and content']],
];
export const extras = [
  { t: 'Published at an IEEE conference', d: 'Primary author of “Adversarial Threats and Protections in Deep Neural Networks”, 4th IEEE International Conference ICTBIG-2024. It looks at how small changes to an image fool a model, and how to defend it.', link: ['See the experiments', 'https://github.com/Vishakha-Sehgal-2125/Adversarial_Attackks-Defences_in_DNN'], big: true, hue: 'amber' },
  { t: 'A sofa in your room', d: 'A concept demo that lets shoppers place a 3D sofa in their own space.', link: ['Open the demo', 'https://vishakha-sehgal-2125.github.io/sofa-ar-demo/'], hue: 'crimson' },
  { t: 'AI video', d: 'Ads, creator content and an online gallery that fills itself from a spreadsheet.', hue: 'violet' },
  { t: 'A bottle flip judge', d: 'Computer vision that tracks a bottle, counts its flips and judges the landing. Built, and waiting for real footage to be tested on.', hue: 'cyan' },
  { t: 'Certifications', d: 'Python (IIT Mumbai Symposium), SQL (Oracle DevGym), Power BI (Be10x), Modern Frontend (Udemy).', hue: 'blue' },
];
// Add reviews as { quote, who } or { image: 'review-1.webp', alt }. Files go in public/media.
export const reviews = [];
