// ============================================================
// AI Hub content — edit this file to update the site.
// Step 1: content is hand-written here.
// Step 2 (APIs): parts of this will be replaced by live data
// fetched from external feeds and your own API.
// ============================================================

window.HUB_CONTENT = {
  lastUpdated: "2026-12-07",

  // ---- Latest trends: keep 3–6, newest first ----
  trends: [
    {
      date: "2026-12-01",
      title: "'Slopaganda' named Oxford Word of the Year",
      summary:
        "Oxford University Press picked a blend of 'AI slop' and 'propaganda' as its 2026 word, a sign of how much low-quality AI content is now in circulation. Worth remembering when sharing anything online.",
      tag: "Culture",
      link: "https://aiweekly.co/ai-news-today/edition/2026-12-01",
    },
    {
      date: "2026-12-04",
      title: "Google expands Search Console reporting for AI visibility",
      summary:
        "Site owners can see more about how their pages appear in Google's generative AI results. Relevant for any club web content, retail or ticketing pages.",
      tag: "Marketing",
      link: "https://www.marketingprofs.com/opinions/2026/56500/ai-update-december-4-2026-ai-news-and-views-from-the-past-two-weeks",
    },
    {
      date: "2026-11-13",
      title: "ChatGPT launches business profiles in beta",
      summary:
        "Organisations can claim and verify how they appear inside ChatGPT, with visibility metrics. An early sign that 'AI search' presence is becoming something brands manage.",
      tag: "Commercial",
      link: "https://www.marketingprofs.com/opinions/2026/56258/ai-update-november-13-2026-ai-news-and-views-from-the-past-week",
    },
    {
      date: "2026-11-13",
      title: "Study: about 1 in 9 AI Overview statements unsupported",
      summary:
        "Research across tens of thousands of Google searches found a meaningful share of AI Overview claims weren't backed by their cited sources. Always check AI answers before relying on them.",
      tag: "Accuracy",
      link: "https://www.marketingprofs.com/opinions/2026/56258/ai-update-november-13-2026-ai-news-and-views-from-the-past-week",
    },
  ],

  // ---- Quiz bank: the site picks 3 per day automatically ----
  // answer = index of the correct option (0-based)
  quiz: [
    { q: "What does 'LLM' stand for?", options: ["Large Language Model", "Linked Learning Machine", "Live Logic Module", "Language Licence Manager"], answer: 0, why: "LLMs are the models behind tools like Claude, ChatGPT and Gemini." },
    { q: "An AI tool confidently gives you a fact that turns out to be false. What's this called?", options: ["A bug", "A hallucination", "An overfit", "A prompt leak"], answer: 1, why: "Models can produce fluent but wrong answers, so check facts that matter." },
    { q: "Which of these is SAFE to paste into a public, unapproved AI chatbot?", options: ["A season-ticket holder's name and address", "A draft of a public news story", "Staff salary data", "A customer's card details"], answer: 1, why: "Never put personal, financial or confidential data into tools that haven't been approved." },
    { q: "What is a 'prompt'?", options: ["The AI's training data", "The instruction or question you give an AI", "A type of AI chip", "An error message"], answer: 1, why: "Clear, specific prompts with context and examples get better results." },
    { q: "What does MFA add to a login?", options: ["A longer password", "A second proof of identity, like a code on your phone", "Faster sign-in", "Encryption of your files"], answer: 1, why: "Multi-factor authentication means a stolen password alone isn't enough." },
    { q: "What is an API?", options: ["A way for one piece of software to request data or actions from another", "A type of database", "An AI model", "A web browser"], answer: 0, why: "APIs are how apps talk to each other, e.g. a site fetching the latest news." },
    { q: "Under UK GDPR, which principle means 'only collect the data you actually need'?", options: ["Accuracy", "Data minimisation", "Accountability", "Storage limitation"], answer: 1, why: "Collecting less data means less to protect and less risk." },
    { q: "What's an 'AI agent'?", options: ["A person who sells AI software", "An AI that can take multi-step actions using tools, not just answer", "A chatbot avatar", "An antivirus product"], answer: 1, why: "Agents can search, read files and complete tasks, which is why guardrails matter." },
    { q: "Which is the best way to get a useful summary from an AI tool?", options: ["'Summarise this'", "'Summarise this for the commercial team in 5 bullets, focusing on revenue impact'", "Paste the document twice", "Use all capitals"], answer: 1, why: "Audience, format and focus make the output far more usable." },
    { q: "What does 'role-based access' mean?", options: ["Everyone sees everything", "What you can see or do depends on your role (e.g. admin, editor, viewer)", "Access only during working hours", "Logging in with your job title"], answer: 1, why: "Least privilege: give people only the access their role needs." },
    { q: "Where should API keys and passwords for an app be kept?", options: ["In the website's code", "In a shared spreadsheet", "In environment variables or a secrets manager", "In an email to yourself"], answer: 2, why: "Anything in front-end code can be read by anyone who visits the site." },
    { q: "What is 'training data'?", options: ["Examples a model learned from", "Data from staff training sessions", "The prompt you type", "A model's output"], answer: 0, why: "A model's knowledge and biases come from what it was trained on." },
    { q: "Why does it matter which country an app's data is stored in?", options: ["It doesn't", "Different laws apply, and UK GDPR restricts some transfers abroad", "Storage is cheaper abroad", "It changes the website's speed only"], answer: 1, why: "Data location affects legal obligations, so check where a provider stores data." },
    { q: "Which is a good habit when using AI-generated text externally?", options: ["Publish it straight away", "Review it, fact-check it and make it sound like the club", "Remove all punctuation", "Only use it on weekends"], answer: 1, why: "A human review catches errors, tone problems and anything sensitive." },
    { q: "What does HTTPS (the padlock in your browser) protect?", options: ["Data travelling between your browser and the website", "Your computer from viruses", "Your password from being weak", "The website from going down"], answer: 0, why: "It encrypts data in transit so others on the network can't read it." },
  ],

  // ---- Best practices ----
  bestPractices: [
    { title: "Keep personal data out", text: "Don't paste supporter, staff or payment details into AI tools unless IT has approved that tool for that data." },
    { title: "Give context, get quality", text: "Say who it's for, what format you want and what good looks like. Paste an example if you have one." },
    { title: "Check before you share", text: "AI can be confidently wrong. Verify numbers, names, dates and quotes against the source." },
    { title: "Be open about AI use", text: "If AI drafted something significant, say so to your manager or team. It builds trust." },
    { title: "Start small, save time", text: "Good first uses: summarising long emails, first drafts, tidying spreadsheets, meeting notes." },
    { title: "Report anything odd", text: "If a tool asks for odd permissions or outputs something inappropriate, flag it to IT." },
  ],

  // ---- Upcoming events: remove once passed ----
  events: [
    { date: "2027-02-03", end: "2027-02-04", name: "AI & Big Data Expo Global", place: "London", link: "https://infosec-conferences.com/event/20270203-ai-and-big-data-expo-global-2027/" },
    { date: "2027-03-10", end: "2027-03-11", name: "Big Data & AI World", place: "London", link: "https://www.clocate.com/conferences-on+artificial-intelligence-ai+in+uk/c3UtMTQ4K2NvLWdi/" },
    { date: "2027-04-28", end: "2027-04-29", name: "Digital Transformation Expo (DTX)", place: "Manchester", link: "https://www.clocate.com/conferences-on+artificial-intelligence-ai+in+glasgow/c3UtMTQ4K2NpLTY4MjM=/h/" },
    { date: "2027-05-10", end: "2027-05-11", name: "SuperIntelligence Summit: AI LIVE", place: "QEII Centre, London", link: "https://energydigital.com/events/tech-and-ai-live/supercompute-london-ai-live" },
    { date: "2027-06-09", end: "2027-06-10", name: "The AI Summit London", place: "Tobacco Dock, London", link: "https://createwith.com/event/london-the-ai-summit-london-2027-jun-2027" },
  ],

  // ---- Suggested reads ----
  reads: [
    { title: "Elements of AI (free course)", source: "University of Helsinki", why: "Plain-English intro to how AI works. No maths needed.", link: "https://www.elementsofai.com/" },
    { title: "Guidance on AI and data protection", source: "ICO", why: "The UK regulator's view on using AI with personal data.", link: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/" },
    { title: "Guidelines for secure AI system development", source: "NCSC", why: "UK security agency guidance. Useful when building anything with AI.", link: "https://www.ncsc.gov.uk/collection/guidelines-secure-ai-system-development" },
    { title: "Prompt engineering overview", source: "Anthropic", why: "Practical techniques for writing better prompts.", link: "https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/overview" },
  ],
};
