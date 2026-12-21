/**
 * YOUR PORTFOLIO CONTENT
 * Edit this file to update the site. No markup or component changes needed.
 * Publication links: replace `url: null` with the eventual DOI/arXiv URL.
 * Only add a conference when it is confirmed. Status labels are independent.
 * The hero "Venues" stat counts distinct conferences across all papers.
 */
export const profile = {
  name: "Riyan Bhargava",
  role: "AI researcher & aspiring AI engineer",
  location: "Dubai, UAE",
  timezone: "Asia/Dubai",
  typedPrefix: "I work on",
  typedPhrases: [
    "persistent agent memory.",
    "trustworthy AI systems.",
    "production RAG pipelines.",
    "multi-agent applications.",
  ],
  email: "f20230115@dubai.bits-pilani.ac.in",
  phone: "+971 56 867 1639",
  phoneHref: "+971568671639",
  github: "https://github.com/RiyanBhargava",
  linkedin: "https://www.linkedin.com/in/riyan-bhargava/",
  status: "Open to research collaborations, AI & ML engineering roles",
  // Hero portrait (4:5, 880×1100). The face-scan overlay in index.html is drawn
  // for this exact crop, so re-tune its landmark points if you swap the photo.
  photo: "./assets/riyan-hero.jpg",
  photoAlt: "Riyan Bhargava at the BITS Pilani, Dubai Campus atrium",
  // The "Field log" photo deck in About (4:5 images work best).
  gallery: [
    { src: "./assets/riyan-stage.jpg", tag: "On stage", caption: "Presenting ideas to a live audience", alt: "Riyan speaking at a lectern" },
    { src: "./assets/riyan-alibaba.jpg", tag: "GenAI Hackathon", caption: "Alibaba Cloud certificate · UAE GenAI Hackathon 2024", alt: "Riyan holding an Alibaba Cloud certificate for the UAE GenAI Hackathon 2024" },
    { src: "./assets/riyan-acm.jpg", tag: "ACM Council", caption: "Leading technical sessions with ACM", alt: "Riyan in an ACM Council jacket at a podium, giving a thumbs-up" },
  ],
  coordinates: "25.1316°N 55.4205°E",
  intro:
    "Exploring how intelligent systems remember, reason, and earn our trust. Turning research into AI that works in the real world.",
  about:
    "I’m a Computer Science undergraduate at BITS Pilani, Dubai, working at the intersection of AI research and engineering. My research explores persistent agent memory, trustworthy tool use, and fair deep learning. I also build the systems around the models—from retrieval pipelines to multi-agent applications.",
  education: {
    institution: "BITS Pilani, Dubai",
    logo: "./assets/bits-logo.jpg",
    banner: "./assets/bits-campus.jpg",
    bannerAlt: "Riyan in the atrium of BITS Pilani, Dubai Campus, beside the illuminated campus sign",
    degree: "B.E. in Computer Science",
    period: "September 2023 — Present",
    cgpa: "9.12",
    coursework: [
      "Machine Learning",
      "Natural Language Processing",
      "Deep Learning",
      "Data Science",
      "Data Structures & Algorithms",
      "DBMS",
      "Object Oriented Programming",
      "Operating Systems",
      "Computer Vision",
    ],
  },
};

/** The 3D reactor is a symbolic map of these research directions. */
export const researchDomains = [
  {
    id: "memory",
    code: "01",
    label: "Agent memory",
    title: "Intelligence that remembers.",
    symbol: "∞",
    color: "#bba1ff",
    meaning:
      "Interlocking loops represent context carried across steps and sessions.",
    description:
      "Exploring bounded memory, exact-text recall, and secure retrieval for long-horizon agents.",
    papers: ["lalm", "krex"],
    projects: [],
  },
  {
    id: "trust",
    code: "02",
    label: "Trustworthy AI",
    title: "Capability, with safeguards.",
    symbol: "◇",
    color: "#81dcf3",
    meaning:
      "A protective lattice represents the evaluation and safeguards around an intelligent system.",
    description:
      "Studying agent monitoring, memory security, and fair learning across institutions.",
    papers: ["tripwire", "krex", "federated"],
    projects: [],
  },
  {
    id: "engineering",
    code: "03",
    label: "AI engineering",
    title: "Ideas become working systems.",
    symbol: "⌘",
    color: "#efba87",
    meaning:
      "Connected modules represent the components that turn an idea into a working application.",
    description:
      "Building agent workflows and retrieval systems, and investigating software maintenance risk.",
    papers: ["patchmorrow"],
    projects: ["agentic", "rag"],
  },
];

export const publications = [
  {
    id: "lalm",
    name: "LALM",
    category: "agents",
    title: "Lexically Augmented Liquid Memory for Long-Horizon LLM Agents",
    description:
      "Exploring lexically augmented memory to help LLM agents retain and retrieve useful information over long horizons.",
    details:
      "LALM combines a compact recurrent state with a bounded exact-text sidecar, balancing semantic memory with the ability to reproduce names, dates, and corrected values. The study examines the accuracy–storage trade-off through synthetic long-horizon streams and local evaluations on LongMemEval and LoCoMo.",
    venue: "IEEE ICTAI 2026",
    ranking: "CORE B",
    status: "Accepted · to appear",
    tags: ["Agent memory", "Long-horizon reasoning"],
    url: null,
  },
  {
    id: "krex",
    name: "K-REX",
    category: "agents",
    title:
      "Keyed Retrieval-Exposure Control with Conditional Lineage Recovery for Persistent LLM-Agent Memory",
    description:
      "Controlling retrieval exposure in persistent agent memory, with conditional recovery of information lineage.",
    details:
      "K-REX checks candidate memories against private keyed retrieval probes and protected anchors before admission. Conflicting or risky entries are quarantined. A conditional action-time audit can recover a safe decision by tracing and quarantining the responsible untrusted lineage. The findings come from controlled local evaluations.",
    venue: "CINS 2026",
    ranking: null,
    status: "Accepted · to appear",
    tags: ["Memory security", "Retrieval control"],
    url: null,
  },
  {
    id: "tripwire",
    name: "AgentTripWire",
    category: "agents",
    title:
      "A Leakage-Audited Protocol and Baseline for Prefix-Based Monitoring of Tool-Using Agents",
    description:
      "A leakage-audited approach to monitoring tool-using agents from partial execution traces.",
    details:
      "AgentTripWire defines a prefix-only evaluation protocol that excludes post-decision information, audits split overlap, and calibrates thresholds using validation data. Its contribution is a transparent monitoring protocol and baseline, with explicit limits on what short-horizon risk signals establish.",
    venue: "CINS 2026",
    ranking: null,
    status: "Accepted · to appear",
    tags: ["Agent safety", "Monitoring"],
    url: null,
  },
  {
    id: "federated",
    name: "Fairness-constrained FL",
    category: "vision",
    title:
      "Towards Equitable Multi-Center Skin Lesion Classification via Fairness-Constrained Federated Deep Learning",
    description:
      "Investigating fairness-constrained federated learning for more equitable skin lesion classification across medical centers.",
    details:
      "This work integrates demographic, performance, and collaboration fairness into federated model aggregation. The aim is to balance classification performance and equitable participation across centers while allowing the underlying patient data to remain local.",
    venue: "AICCSA 2026",
    ranking: "CORE C",
    status: "Accepted · to appear",
    tags: ["Federated learning", "Fairness", "Medical AI"],
    url: null,
  },
  {
    id: "patchmorrow",
    name: "PatchMorrow",
    category: "systems",
    title: "Forecasting Long-Horizon Maintenance Risk from Patch-Time Signals",
    description:
      "Forecasting future software maintenance risk using the signals available when a patch is introduced.",
    details:
      "A pilot-scale, forward-only forecasting study using patch-time signals from nine public Python repositories. Repository holdouts and temporal validation evaluate the prediction of excess future rework. The intended application is review prioritization, with exploratory analyses kept separate from primary results.",
    venue: "CINS 2026",
    ranking: null,
    status: "Accepted · to appear",
    tags: ["Software intelligence", "Risk forecasting"],
    url: null,
  },
  {
    id: "sepranext",
    name: "SepraNeXt",
    category: "vision",
    title:
      "Optimized Hybrid Deep Learning Architecture with Attention Mechanisms for ISIC 2019 Multiclass Skin Lesion Classification",
    description:
      "A hybrid deep learning architecture with attention mechanisms for multiclass dermoscopic image classification.",
    details:
      "SepraNeXt combines ConvNeXtV2 blocks with latent-token separable self-attention, placing attention in later stages for a compact architecture. The ISIC 2019 study investigates an accuracy–parameter trade-off, supported by parallel data loading and mixed-precision training.",
    venue: null,
    ranking: null,
    status: "Under publication",
    tags: ["Computer vision", "Attention", "Medical AI"],
    url: null,
  },
];

export const projects = [
  {
    id: "agentic",
    number: "01",
    name: "AgenticStudio",
    category: "Multi-agent systems",
    tagline: "An idea in. An application out.",
    description:
      "A LangGraph-powered application generator that coordinates planner, architect, and coder agents to turn natural-language prompts into complete project files.",
    details:
      "The local studio supports prompting, inspecting generated files, and previewing browser apps. Pydantic models structure the plan and implementation tasks, while file tools keep generated output inside the project workspace.",
    tags: ["LangGraph", "LangChain", "Pydantic", "Groq", "Python"],
    github: "https://github.com/RiyanBhargava/AgenticStudio-using-Langgraph",
    features: [
      "Planner → architect → coder workflow",
      "Structured agent state with Pydantic",
      "Generated file inspection and browser previews",
    ],
    workflow: [
      {
        name: "Planner",
        description:
          "Turns a natural-language request into a structured plan, identifying what the application needs to do.",
        output: "Structured application plan",
      },
      {
        name: "Architect",
        description:
          "Breaks the plan into implementation tasks and a project structure for the coding agent to follow.",
        output: "Implementation tasks and file structure",
      },
      {
        name: "Coder",
        description:
          "Uses the plan and tasks to create project files in the generated workspace. The local studio lets users inspect files and preview browser applications.",
        output: "Generated project files",
      },
    ],
  },
  {
    id: "rag",
    number: "02",
    name: "Production RAG",
    category: "Retrieval & infrastructure",
    tagline: "Answers with evidence. Systems with observability.",
    description:
      "A retrieval-augmented generation system with hybrid search, grounded responses, agentic retrieval workflows, and API-based serving.",
    details:
      "Combines keyword and vector retrieval with reranking, source excerpts, conditional search rewriting, and local model routing. PostgreSQL/PGVector supports persistent document storage, while LangSmith traces and health metrics make execution inspectable.",
    tags: ["FastAPI", "LangGraph", "PGVector", "LangSmith", "Docker"],
    github: "https://github.com/RiyanBhargava/production-rag",
    features: [
      "Hybrid retrieval and reranking",
      "Source-grounded answers and retrieval retries",
      "Persistent storage, tracing, and evaluation",
    ],
    workflow: [
      {
        name: "Ingest",
        description:
          "Parses uploaded documents into searchable passages and stores text, metadata, and vectors persistently.",
        output: "Indexed passages and metadata",
      },
      {
        name: "Retrieve",
        description:
          "Combines keyword and vector retrieval, reranks candidate passages, and can conditionally rewrite a search when the evidence is insufficient.",
        output: "Ranked source excerpts",
      },
      {
        name: "Ground",
        description:
          "Uses the selected evidence to generate a supported response with source references, refusing requests that lack sufficient evidence.",
        output: "Source-grounded answer",
      },
      {
        name: "Observe",
        description:
          "Makes execution inspectable through LangSmith traces, health endpoints, metrics, and retrieval evaluation.",
        output: "Traces, metrics, and evaluation signals",
      },
    ],
  },
];

export const learning = [
  {
    name: "The 1,000-question journey",
    subtitle: "LeetCode · Data structures & algorithms",
    status: "In progress",
    description:
      "Building stronger problem-solving foundations, one pattern at a time.",
    url: "https://github.com/RiyanBhargava/leetcode",
    icon: "code",
  },
  {
    name: "ML, explained from the ground up",
    subtitle: "Machine learning · An open learning resource",
    status: "Coming soon",
    description:
      "A planned collection of intuitive explanations and implementations of ML algorithms.",
    url: "https://github.com/RiyanBhargava/machine-learning-algorithms-explained",
    icon: "layers",
  },
];

export const experience = [
  {
    company: "Emirates",
    logo: "./assets/emirates-logo.webp",
    role: "Software Engineering Intern",
    department: "Automation Department",
    location: "Dubai, UAE",
    period: "June — August 2025",
    summary: "Software engineering in Emirates' Automation Department, bringing applied AI to aviation at scale.",
    points: [
      {
        title: "Intelligent developer workflows",
        text: "Integrated GitLab Duo with VS Code for AI-assisted code generation, merge request reviews, and unit test generation.",
      },
      {
        title: "Production NLP pipelines",
        text: "Built aviation text extraction pipelines with Hugging Face Transformers, normalization, tokenization, BIO tagging, and BERT + CRF named entity recognition.",
      },
      {
        title: "Transformer-based PNR processing",
        text: "Designed and benchmarked PyTorch and Keras models, optimizing architecture, training performance, and memory efficiency.",
      },
    ],
  },
];

export const skillGroups = [
  {
    title: "AI, ML & data",
    number: "01",
    skills: [
      "PyTorch",
      "TensorFlow",
      "Keras",
      "Scikit-learn",
      "Hugging Face",
      "NLTK",
      "spaCy",
      "OpenCV",
      "Pandas",
      "NumPy",
      "Matplotlib",
      "Seaborn",
      "Plotly",
    ],
  },
  {
    title: "Systems & applications",
    number: "02",
    skills: [
      "LangChain",
      "LangGraph",
      "FastAPI",
      "Flask",
      "Node.js",
      "React",
      "Streamlit",
      "PostgreSQL",
      "Supabase",
    ],
  },
  {
    title: "Languages",
    number: "03",
    skills: ["Python", "C++", "Java", "SQL", "JavaScript", "HTML", "CSS"],
  },
  {
    title: "Cloud & infrastructure",
    number: "04",
    skills: ["Microsoft Azure", "AWS", "Docker", "Kubernetes", "Power BI"],
  },
];

export const awards = [
  {
    title: "ReachSci Hackathon",
    result: "UAE winner · Global silver",
    context: "Research & innovation",
  },
  {
    title: "RTA × Alibaba Hackathon",
    result: "Efficiency Champions Award",
    context: "Applied technology",
  },
  {
    title: "ResearchX 2.0",
    result: "Best Research Paper Abstract",
    context: "IEEE · 2026",
  },
  {
    title: "URIC 2026",
    result: "2nd Place · AI & Machine Learning",
    context: "Undergraduate research",
  },
];

export const leadership = [
  {
    organization: "ACM",
    role: "Co-Events Secretary · Technical Head & Executive",
  },
  {
    organization: "Institute of Engineers (India), BPDC",
    role: "Computer Science Head",
  },
  { organization: "IEEE", role: "Events Executive" },
  { organization: "Flummoxed", role: "Technical Head" },
];
