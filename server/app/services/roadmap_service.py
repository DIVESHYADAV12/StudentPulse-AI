from typing import Dict, Any, List, Set

INDUSTRY_ROADMAPS: List[Dict[str, Any]] = [
    {
        "id": "fullstack-engineer",
        "title": "Full-Stack Software Engineer",
        "category": "Software Engineering",
        "demand_level": "Top Global Demand",
        "avg_timeline": "16–24 Weeks",
        "summary": "End-to-end web engineering across modern React UIs, REST/GraphQL backends, relational/NoSQL databases, and containerized deployments.",
        "tools_to_master": [
            {"name": "Git", "purpose": "Branching, PR reviews & rebase workflows", "url": "https://learngitbranching.js.org/"},
            {"name": "Postman", "purpose": "API collection testing & auth debugging", "url": "https://learning.postman.com/"},
            {"name": "Docker", "purpose": "Local dev containers & multi-stage builds", "url": "https://docs.docker.com/get-started/"},
            {"name": "VS Code & Chrome DevTools", "purpose": "Network profiling, breakpoints & performance", "url": "https://developer.chrome.com/docs/devtools/"},
        ],
        "certifications": [
            {"name": "Meta Full-Stack / Front-End Developer", "provider": "Coursera", "url": "https://www.coursera.org/meta"},
            {"name": "AWS Certified Cloud Practitioner", "provider": "AWS", "url": "https://aws.amazon.com/certification/certified-cloud-practitioner/"},
        ],
        "phases": [
            {
                "phase": "Phase 1: Web & Programming Foundations",
                "items": [
                    {
                        "name": "HTML5 & CSS3",
                        "what_to_learn": "Semantic HTML, Flexbox, CSS Grid, responsive breakpoints & WCAG accessibility",
                        "where_to_learn": {"label": "MDN Web Docs", "url": "https://developer.mozilla.org/en-US/docs/Learn"},
                        "practice_tool": "Chrome DevTools",
                    },
                    {
                        "name": "JavaScript",
                        "what_to_learn": "ES6+, closures, async/await, event loop, Fetch API & DOM state",
                        "where_to_learn": {"label": "JavaScript.info", "url": "https://javascript.info/"},
                        "practice_tool": "Node.js REPL",
                    },
                    {
                        "name": "Git",
                        "what_to_learn": "Commit hygiene, feature branching, rebasing, resolving merge conflicts & PRs",
                        "where_to_learn": {"label": "Learn Git Branching", "url": "https://learngitbranching.js.org/"},
                        "practice_tool": "GitHub CLI",
                    },
                ],
            },
            {
                "phase": "Phase 2: Frontend & Backend Core",
                "items": [
                    {
                        "name": "React",
                        "what_to_learn": "Hooks, state lifting, custom hooks, React Router & performance memoization",
                        "where_to_learn": {"label": "React Official Docs", "url": "https://react.dev/learn"},
                        "practice_tool": "Vite + React DevTools",
                    },
                    {
                        "name": "Python",
                        "what_to_learn": "Clean OOP/modules, typing, virtualenvs & async I/O patterns",
                        "where_to_learn": {"label": "Python Official Tutorial", "url": "https://docs.python.org/3/tutorial/"},
                        "practice_tool": "PyTest",
                    },
                    {
                        "name": "FastAPI",
                        "what_to_learn": "Pydantic validation, dependency injection, JWT auth & OpenAPI docs",
                        "where_to_learn": {"label": "FastAPI Docs", "url": "https://fastapi.tiangolo.com/tutorial/"},
                        "practice_tool": "Postman / Swagger UI",
                    },
                    {
                        "name": "REST APIs",
                        "what_to_learn": "HTTP semantics, status codes, pagination, rate limiting & CORS",
                        "where_to_learn": {"label": "roadmap.sh API Design", "url": "https://roadmap.sh/backend"},
                        "practice_tool": "Postman",
                    },
                ],
            },
            {
                "phase": "Phase 3: Data, Containers & Production",
                "items": [
                    {
                        "name": "SQL",
                        "what_to_learn": "JOINs, CTEs, window functions, B-Tree indexes & EXPLAIN query plans",
                        "where_to_learn": {"label": "SQLBolt + Mode SQL", "url": "https://sqlbolt.com/"},
                        "practice_tool": "pgAdmin / DBeaver",
                    },
                    {
                        "name": "MongoDB",
                        "what_to_learn": "Document modeling, aggregation pipelines & Motor async queries",
                        "where_to_learn": {"label": "MongoDB University", "url": "https://learn.mongodb.com/"},
                        "practice_tool": "MongoDB Compass",
                    },
                    {
                        "name": "Docker",
                        "what_to_learn": "Dockerfiles, multi-stage builds, Docker Compose & persistent volumes",
                        "where_to_learn": {"label": "Docker Get Started", "url": "https://docs.docker.com/get-started/"},
                        "practice_tool": "Docker Desktop / CLI",
                    },
                ],
            },
        ],
    },
    {
        "id": "backend-systems",
        "title": "Backend & Distributed Systems Engineer",
        "category": "Software Engineering",
        "demand_level": "Core Enterprise Demand",
        "avg_timeline": "16–22 Weeks",
        "summary": "Design high-throughput APIs, transactional databases, Redis caching layers, and fault-tolerant microservices.",
        "tools_to_master": [
            {"name": "PostgreSQL", "purpose": "Relational modeling, transactions & query tuning", "url": "https://www.postgresql.org/docs/"},
            {"name": "Redis", "purpose": "Sub-millisecond caching & rate-limiting queues", "url": "https://redis.io/docs/latest/"},
            {"name": "Docker", "purpose": "Reproducible service orchestration", "url": "https://docs.docker.com/"},
            {"name": "PyTest", "purpose": "Automated API & integration testing", "url": "https://docs.pytest.org/"},
        ],
        "certifications": [
            {"name": "AWS Certified Developer – Associate", "provider": "AWS", "url": "https://aws.amazon.com/certification/certified-developer-associate/"},
            {"name": "PostgreSQL Associate Certification", "provider": "EDB / Oracle SQL", "url": "https://www.postgresql.org/docs/"},
        ],
        "phases": [
            {
                "phase": "Phase 1: Language & Core CS",
                "items": [
                    {
                        "name": "Python",
                        "what_to_learn": "Asyncio concurrency, context managers, decorators & clean architecture",
                        "where_to_learn": {"label": "Real Python", "url": "https://realpython.com/"},
                        "practice_tool": "PyTest",
                    },
                    {
                        "name": "Data Structures & Algorithms",
                        "what_to_learn": "Trees, graphs, hash maps, sliding window & time/space trade-offs",
                        "where_to_learn": {"label": "NeetCode Roadmap", "url": "https://neetcode.io/roadmap"},
                        "practice_tool": "LeetCode / HackerRank",
                    },
                    {
                        "name": "Git",
                        "what_to_learn": "Interactive rebase, bisect debugging & release tagging",
                        "where_to_learn": {"label": "Pro Git Book", "url": "https://git-scm.com/book/en/v2"},
                        "practice_tool": "Git CLI",
                    },
                ],
            },
            {
                "phase": "Phase 2: APIs, Databases & Caching",
                "items": [
                    {
                        "name": "FastAPI",
                        "what_to_learn": "Async endpoints, background workers, RBAC & middleware",
                        "where_to_learn": {"label": "FastAPI Tutorial", "url": "https://fastapi.tiangolo.com/"},
                        "practice_tool": "Postman",
                    },
                    {
                        "name": "PostgreSQL",
                        "what_to_learn": "ACID isolation levels, B-Tree/GIN indexes, locks & migrations",
                        "where_to_learn": {"label": "PostgreSQL Tutorial", "url": "https://www.postgresqltutorial.com/"},
                        "practice_tool": "DBeaver / psql",
                    },
                    {
                        "name": "Redis",
                        "what_to_learn": "Cache-aside pattern, TTL eviction, pub/sub & distributed locks",
                        "where_to_learn": {"label": "Redis University", "url": "https://redis.io/learn/"},
                        "practice_tool": "Redis Insight",
                    },
                ],
            },
            {
                "phase": "Phase 3: Scale, Containers & System Design",
                "items": [
                    {
                        "name": "System Design",
                        "what_to_learn": "Load balancing, sharding, idempotency, message queues & circuit breakers",
                        "where_to_learn": {"label": "System Design Primer", "url": "https://github.com/donnemartin/system-design-primer"},
                        "practice_tool": "Excalidraw",
                    },
                    {
                        "name": "Docker",
                        "what_to_learn": "Multi-container networking, healthchecks & slim images",
                        "where_to_learn": {"label": "Docker Compose Docs", "url": "https://docs.docker.com/compose/"},
                        "practice_tool": "Docker Compose",
                    },
                ],
            },
        ],
    },
    {
        "id": "frontend-engineer",
        "title": "Frontend & UI Systems Engineer",
        "category": "Software Engineering",
        "demand_level": "High Global Demand",
        "avg_timeline": "14–18 Weeks",
        "summary": "Build accessible, fast, responsive web apps with TypeScript, React, modern CSS design systems, and Web Vitals optimization.",
        "tools_to_master": [
            {"name": "TypeScript", "purpose": "Strict compile-time UI & API type safety", "url": "https://www.typescriptlang.org/docs/"},
            {"name": "Tailwind CSS", "purpose": "Tokenized responsive styling & design systems", "url": "https://tailwindcss.com/docs"},
            {"name": "Jest", "purpose": "Unit & component interaction testing", "url": "https://jestjs.io/docs/getting-started"},
            {"name": "Git", "purpose": "Feature branches & code review workflows", "url": "https://git-scm.com/"},
        ],
        "certifications": [
            {"name": "Meta Front-End Developer Certificate", "provider": "Coursera", "url": "https://www.coursera.org/professional-certificates/meta-front-end-developer"},
            {"name": "Responsive Web Design & JS Algorithms", "provider": "freeCodeCamp", "url": "https://www.freecodecamp.org/learn/"},
        ],
        "phases": [
            {
                "phase": "Phase 1: Browser & Language Mastery",
                "items": [
                    {
                        "name": "HTML5 & CSS3",
                        "what_to_learn": "Semantic landmarks, ARIA roles, Grid, Flexbox & CSS variables",
                        "where_to_learn": {"label": "web.dev Learn CSS", "url": "https://web.dev/learn/css/"},
                        "practice_tool": "Lighthouse / Axe DevTools",
                    },
                    {
                        "name": "JavaScript",
                        "what_to_learn": "Closures, prototypes, promises, modules & browser storage",
                        "where_to_learn": {"label": "JavaScript.info", "url": "https://javascript.info/"},
                        "practice_tool": "Browser Console",
                    },
                    {
                        "name": "TypeScript",
                        "what_to_learn": "Interfaces, union types, generics & typed React props",
                        "where_to_learn": {"label": "TypeScript Handbook", "url": "https://www.typescriptlang.org/docs/handbook/intro.html"},
                        "practice_tool": "TS Playground",
                    },
                ],
            },
            {
                "phase": "Phase 2: Frameworks, Styling & APIs",
                "items": [
                    {
                        "name": "React",
                        "what_to_learn": "Component composition, Context, custom hooks & error boundaries",
                        "where_to_learn": {"label": "React.dev", "url": "https://react.dev/learn"},
                        "practice_tool": "React DevTools",
                    },
                    {
                        "name": "Tailwind CSS",
                        "what_to_learn": "Design tokens, responsive utilities, dark mode & component patterns",
                        "where_to_learn": {"label": "Tailwind CSS Docs", "url": "https://tailwindcss.com/docs"},
                        "practice_tool": "Tailwind Play",
                    },
                    {
                        "name": "REST APIs",
                        "what_to_learn": "Optimistic UI updates, error states, caching & debounced search",
                        "where_to_learn": {"label": "TanStack Query / MDN", "url": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API"},
                        "practice_tool": "Network Inspector",
                    },
                ],
            },
        ],
    },
    {
        "id": "ai-ml-genai",
        "title": "AI / ML & GenAI Engineer",
        "category": "AI & Data",
        "demand_level": "Fastest Growing",
        "avg_timeline": "16–24 Weeks",
        "summary": "Engineer production LLM apps, RAG pipelines, embeddings, evaluation harnesses, and low-latency FastAPI inference services.",
        "tools_to_master": [
            {"name": "Python", "purpose": "Async model orchestration & data pipelines", "url": "https://docs.python.org/3/"},
            {"name": "FastAPI", "purpose": "Streaming inference & tool-calling APIs", "url": "https://fastapi.tiangolo.com/"},
            {"name": "Vector Databases", "purpose": "Semantic chunking & hybrid vector search", "url": "https://www.pinecone.io/learn/"},
            {"name": "Docker", "purpose": "Reproducible model & API packaging", "url": "https://docs.docker.com/"},
        ],
        "certifications": [
            {"name": "Generative AI / Deep Learning Specialization", "provider": "DeepLearning.AI", "url": "https://www.deeplearning.ai/"},
            {"name": "AWS Certified AI Practitioner", "provider": "AWS", "url": "https://aws.amazon.com/certification/certified-ai-practitioner/"},
        ],
        "phases": [
            {
                "phase": "Phase 1: Python & ML Foundations",
                "items": [
                    {
                        "name": "Python",
                        "what_to_learn": "Async I/O, structured JSON parsing, Pydantic schemas & clean tooling",
                        "where_to_learn": {"label": "Python Docs", "url": "https://docs.python.org/3/tutorial/"},
                        "practice_tool": "Jupyter / VS Code",
                    },
                    {
                        "name": "Machine Learning",
                        "what_to_learn": "Embeddings, cosine similarity, train/eval splits & model metrics",
                        "where_to_learn": {"label": "Scikit-Learn + Fast.ai", "url": "https://course.fast.ai/"},
                        "practice_tool": "Google Colab",
                    },
                ],
            },
            {
                "phase": "Phase 2: LLM Systems, RAG & Serving",
                "items": [
                    {
                        "name": "LLMs & Prompt Engineering",
                        "what_to_learn": "Structured JSON outputs, function/tool calling, evals & guardrails",
                        "where_to_learn": {"label": "Prompting Guide + DeepLearning.AI", "url": "https://www.promptingguide.ai/"},
                        "practice_tool": "Groq / Google AI Studio",
                    },
                    {
                        "name": "Vector Databases",
                        "what_to_learn": "Document chunking, HNSW indexing & retrieval evaluation",
                        "where_to_learn": {"label": "Pinecone Learn", "url": "https://www.pinecone.io/learn/vector-database/"},
                        "practice_tool": "Chroma / FAISS",
                    },
                    {
                        "name": "FastAPI",
                        "what_to_learn": "Serving AI endpoints, SSE streaming & fallback resilience",
                        "where_to_learn": {"label": "FastAPI Docs", "url": "https://fastapi.tiangolo.com/"},
                        "practice_tool": "Postman",
                    },
                    {
                        "name": "Docker",
                        "what_to_learn": "Containerizing AI microservices & environment secrets",
                        "where_to_learn": {"label": "Docker Docs", "url": "https://docs.docker.com/get-started/"},
                        "practice_tool": "Docker CLI",
                    },
                ],
            },
        ],
    },
    {
        "id": "data-scientist",
        "title": "Data Scientist & Analytics",
        "category": "AI & Data",
        "demand_level": "Strong Global Demand",
        "avg_timeline": "16–20 Weeks",
        "summary": "Turn raw data into business decisions with SQL analytics, statistical A/B testing, predictive ML models, and visual storytelling.",
        "tools_to_master": [
            {"name": "Python", "purpose": "NumPy, Pandas & Scikit-Learn workflows", "url": "https://pandas.pydata.org/docs/"},
            {"name": "SQL", "purpose": "Window functions, cohorts & funnel queries", "url": "https://mode.com/sql-tutorial/"},
            {"name": "Data Visualization", "purpose": "Executive charts with Plotly/Seaborn/Tableau", "url": "https://python-graph-gallery.com/"},
            {"name": "Git", "purpose": "Reproducible notebooks & experiment versioning", "url": "https://git-scm.com/"},
        ],
        "certifications": [
            {"name": "Google Data Analytics Certificate", "provider": "Coursera / Google", "url": "https://www.coursera.org/professional-certificates/google-data-analytics"},
            {"name": "Machine Learning Specialization", "provider": "DeepLearning.AI / Stanford", "url": "https://www.coursera.org/specializations/machine-learning-introduction"},
        ],
        "phases": [
            {
                "phase": "Phase 1: Data Wrangling & Math",
                "items": [
                    {
                        "name": "Python",
                        "what_to_learn": "Pandas DataFrames, vectorized NumPy operations & data cleaning",
                        "where_to_learn": {"label": "Kaggle Learn Python & Pandas", "url": "https://www.kaggle.com/learn"},
                        "practice_tool": "JupyterLab",
                    },
                    {
                        "name": "SQL",
                        "what_to_learn": "CTEs, window functions (ROW_NUMBER, LAG), joins & aggregations",
                        "where_to_learn": {"label": "Mode SQL Tutorial", "url": "https://mode.com/sql-tutorial/"},
                        "practice_tool": "DuckDB / PostgreSQL",
                    },
                    {
                        "name": "Statistics & Probability",
                        "what_to_learn": "Confidence intervals, p-values, A/B testing & Bayes theorem",
                        "where_to_learn": {"label": "Seeing Theory + StatQuest", "url": "https://seeing-theory.brown.edu/"},
                        "practice_tool": "SciPy Stats",
                    },
                ],
            },
            {
                "phase": "Phase 2: Modeling & Insights",
                "items": [
                    {
                        "name": "Machine Learning",
                        "what_to_learn": "Regression, trees/XGBoost, precision/recall & cross-validation",
                        "where_to_learn": {"label": "Scikit-Learn User Guide", "url": "https://scikit-learn.org/stable/user_guide.html"},
                        "practice_tool": "Kaggle Notebooks",
                    },
                    {
                        "name": "Data Visualization",
                        "what_to_learn": "Clear storytelling charts, feature importance & cohort dashboards",
                        "where_to_learn": {"label": "Python Graph Gallery", "url": "https://python-graph-gallery.com/"},
                        "practice_tool": "Plotly / Matplotlib",
                    },
                    {
                        "name": "Git",
                        "what_to_learn": "Clean repo structure for reproducible DS projects",
                        "where_to_learn": {"label": "Pro Git", "url": "https://git-scm.com/book/en/v2"},
                        "practice_tool": "GitHub",
                    },
                ],
            },
        ],
    },
    {
        "id": "cloud-devops-sre",
        "title": "Cloud, DevOps & SRE Engineer",
        "category": "Cloud & Infrastructure",
        "demand_level": "High Global Demand",
        "avg_timeline": "16–22 Weeks",
        "summary": "Automate CI/CD pipelines, manage Linux & Kubernetes clusters, provision cloud infrastructure as code, and monitor reliability.",
        "tools_to_master": [
            {"name": "Linux", "purpose": "Bash scripting, systemd, networking & troubleshooting", "url": "https://linuxjourney.com/"},
            {"name": "Docker", "purpose": "Container builds, registries & security scanning", "url": "https://docs.docker.com/"},
            {"name": "Kubernetes", "purpose": "Deployments, ingress, probes & autoscaling", "url": "https://kubernetes.io/docs/tutorials/"},
            {"name": "Terraform", "purpose": "Infrastructure as Code across cloud providers", "url": "https://developer.hashicorp.com/terraform/tutorials"},
        ],
        "certifications": [
            {"name": "AWS Certified Solutions Architect – Associate", "provider": "AWS", "url": "https://aws.amazon.com/certification/certified-solutions-architect-associate/"},
            {"name": "Certified Kubernetes Administrator (CKA)", "provider": "CNCF", "url": "https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/"},
        ],
        "phases": [
            {
                "phase": "Phase 1: OS, Git & Networking",
                "items": [
                    {
                        "name": "Linux",
                        "what_to_learn": "File permissions, SSH, DNS/TCP debugging, grep/awk & bash scripts",
                        "where_to_learn": {"label": "Linux Journey", "url": "https://linuxjourney.com/"},
                        "practice_tool": "Ubuntu / WSL2",
                    },
                    {
                        "name": "Git",
                        "what_to_learn": "GitOps workflows, tags & protected branches",
                        "where_to_learn": {"label": "Git Docs", "url": "https://git-scm.com/doc"},
                        "practice_tool": "GitHub",
                    },
                ],
            },
            {
                "phase": "Phase 2: Containers, CI/CD & Cloud",
                "items": [
                    {
                        "name": "Docker",
                        "what_to_learn": "Multi-stage Dockerfiles, networking & minimal images",
                        "where_to_learn": {"label": "Docker Docs", "url": "https://docs.docker.com/get-started/"},
                        "practice_tool": "Docker CLI",
                    },
                    {
                        "name": "CI/CD",
                        "what_to_learn": "Automated lint, test, build & zero-downtime deploy pipelines",
                        "where_to_learn": {"label": "GitHub Actions Docs", "url": "https://docs.github.com/en/actions"},
                        "practice_tool": "GitHub Actions",
                    },
                    {
                        "name": "Kubernetes",
                        "what_to_learn": "Pods, Services, ConfigMaps, Ingress & rolling updates",
                        "where_to_learn": {"label": "Kubernetes Basics", "url": "https://kubernetes.io/docs/tutorials/kubernetes-basics/"},
                        "practice_tool": "kind / minikube",
                    },
                    {
                        "name": "Cloud (AWS/GCP)",
                        "what_to_learn": "IAM least privilege, VPCs, compute, object storage & managed DBs",
                        "where_to_learn": {"label": "AWS Skill Builder", "url": "https://explore.skillbuilder.aws/"},
                        "practice_tool": "AWS CLI / Terraform",
                    },
                ],
            },
        ],
    },
    {
        "id": "data-engineer",
        "title": "Data & Analytics Engineer",
        "category": "AI & Data",
        "demand_level": "High Global Demand",
        "avg_timeline": "16–20 Weeks",
        "summary": "Build reliable ETL/ELT pipelines, dimensional data warehouses, and batch/streaming processing systems.",
        "tools_to_master": [
            {"name": "PostgreSQL", "purpose": "Partitioned warehouse tables & analytical SQL", "url": "https://www.postgresql.org/docs/"},
            {"name": "Python", "purpose": "Automated ingestion scripts & data validation", "url": "https://docs.python.org/3/"},
            {"name": "Docker", "purpose": "Reproducible pipeline orchestrators", "url": "https://docs.docker.com/"},
            {"name": "Cloud (AWS/GCP)", "purpose": "Object storage data lakes & IAM", "url": "https://cloud.google.com/learn"},
        ],
        "certifications": [
            {"name": "Google Cloud Professional Data Engineer", "provider": "Google Cloud", "url": "https://cloud.google.com/learn/certification/data-engineer"},
            {"name": "dbt Analytics Engineering Certification", "provider": "dbt Labs", "url": "https://www.getdbt.com/certifications"},
        ],
        "phases": [
            {
                "phase": "Phase 1: Warehouse & Ingestion Core",
                "items": [
                    {
                        "name": "SQL",
                        "what_to_learn": "Star/snowflake schemas, incremental models & window queries",
                        "where_to_learn": {"label": "PostgreSQL + dbt Learn", "url": "https://courses.getdbt.com/"},
                        "practice_tool": "DuckDB / Postgres",
                    },
                    {
                        "name": "Python",
                        "what_to_learn": "API/CSV/Parquet ingestion, schema checks & retry logic",
                        "where_to_learn": {"label": "Data Engineering Zoomcamp", "url": "https://github.com/DataTalksClub/data-engineering-zoomcamp"},
                        "practice_tool": "Python + PyTest",
                    },
                    {
                        "name": "Docker",
                        "what_to_learn": "Containerized Airflow/warehouse stacks",
                        "where_to_learn": {"label": "Docker Compose Docs", "url": "https://docs.docker.com/compose/"},
                        "practice_tool": "Docker Compose",
                    },
                    {
                        "name": "Cloud (AWS/GCP)",
                        "what_to_learn": "S3/GCS data lake storage, Parquet format & cost partitioning",
                        "where_to_learn": {"label": "Google Cloud Learn", "url": "https://cloud.google.com/learn"},
                        "practice_tool": "Cloud Console / CLI",
                    },
                ],
            },
        ],
    },
    {
        "id": "mobile-developer",
        "title": "Mobile App Engineer (React Native / Flutter)",
        "category": "Mobile",
        "demand_level": "Steady Global Demand",
        "avg_timeline": "14–18 Weeks",
        "summary": "Ship cross-platform iOS & Android apps with smooth 60fps navigation, offline caching, and REST API sync.",
        "tools_to_master": [
            {"name": "React Native", "purpose": "Cross-platform mobile components & native bridges", "url": "https://reactnative.dev/docs/getting-started"},
            {"name": "TypeScript", "purpose": "Typed navigation routes & API models", "url": "https://www.typescriptlang.org/docs/"},
            {"name": "Postman", "purpose": "Testing mobile backend endpoints", "url": "https://learning.postman.com/"},
            {"name": "Git", "purpose": "Release branching & app store versioning", "url": "https://git-scm.com/"},
        ],
        "certifications": [
            {"name": "Meta React Native Specialization", "provider": "Coursera", "url": "https://www.coursera.org/specializations/meta-react-native"},
        ],
        "phases": [
            {
                "phase": "Phase 1: Cross-Platform Core",
                "items": [
                    {
                        "name": "JavaScript",
                        "what_to_learn": "Async flows, hooks & state management",
                        "where_to_learn": {"label": "JavaScript.info", "url": "https://javascript.info/"},
                        "practice_tool": "Expo Snack",
                    },
                    {
                        "name": "TypeScript",
                        "what_to_learn": "Strict props & navigation parameter typing",
                        "where_to_learn": {"label": "TS Handbook", "url": "https://www.typescriptlang.org/docs/"},
                        "practice_tool": "VS Code",
                    },
                    {
                        "name": "React",
                        "what_to_learn": "Hooks, FlatList virtualization & memoized animations",
                        "where_to_learn": {"label": "React Native Docs", "url": "https://reactnative.dev/docs/getting-started"},
                        "practice_tool": "Expo Go",
                    },
                    {
                        "name": "REST APIs",
                        "what_to_learn": "JWT token refresh, offline persistence & optimistic updates",
                        "where_to_learn": {"label": "MDN Fetch Guide", "url": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API"},
                        "practice_tool": "Postman",
                    },
                ],
            },
        ],
    },
    {
        "id": "cybersecurity-appsec",
        "title": "Cybersecurity & AppSec Engineer",
        "category": "Security",
        "demand_level": "Critical Global Demand",
        "avg_timeline": "16–22 Weeks",
        "summary": "Secure web apps, APIs, cloud IAM, and containers against OWASP Top 10 vulnerabilities through hands-on threat modeling.",
        "tools_to_master": [
            {"name": "Linux", "purpose": "Permissions, networking, logs & hardening", "url": "https://linuxjourney.com/"},
            {"name": "OWASP & AppSec", "purpose": "Auditing XSS, SQLi, SSRF & broken auth", "url": "https://portswigger.net/web-security"},
            {"name": "Python", "purpose": "Security automation & log analysis scripts", "url": "https://docs.python.org/3/"},
            {"name": "Docker", "purpose": "Container isolation & vulnerability scanning", "url": "https://docs.docker.com/"},
        ],
        "certifications": [
            {"name": "CompTIA Security+", "provider": "CompTIA", "url": "https://www.comptia.org/certifications/security"},
            {"name": "PortSwigger Web Security Practitioner", "provider": "PortSwigger", "url": "https://portswigger.net/web-security/certification"},
        ],
        "phases": [
            {
                "phase": "Phase 1: Systems, Web & Security Core",
                "items": [
                    {
                        "name": "Linux",
                        "what_to_learn": "Process isolation, iptables/firewalls, TLS & SSH keys",
                        "where_to_learn": {"label": "Linux Journey", "url": "https://linuxjourney.com/"},
                        "practice_tool": "TryHackMe / Kali",
                    },
                    {
                        "name": "OWASP & AppSec",
                        "what_to_learn": "OWASP Top 10, SQL injection, XSS, CSRF, JWT security & threat modeling",
                        "where_to_learn": {"label": "PortSwigger Web Security Academy", "url": "https://portswigger.net/web-security"},
                        "practice_tool": "Burp Suite Community",
                    },
                    {
                        "name": "Python",
                        "what_to_learn": "HTTP scripting, log parsing & automated security checks",
                        "where_to_learn": {"label": "Python Docs", "url": "https://docs.python.org/3/"},
                        "practice_tool": "PyTest / Bandit",
                    },
                    {
                        "name": "CI/CD",
                        "what_to_learn": "SAST/DAST checks, secret scanning & dependency audits",
                        "where_to_learn": {"label": "GitHub Security Docs", "url": "https://docs.github.com/en/code-security"},
                        "practice_tool": "GitHub Dependabot",
                    },
                ],
            },
        ],
    },
]


def _collect_evidence_map(profile: Dict[str, Any]) -> Dict[str, List[str]]:
    """
    Builds a lowercase skill/tool -> list of evidence sources ('Profile', 'GitHub', 'Resume', 'Project')
    from the student's profile, synced GitHub repos, uploaded resume, and portfolio projects.
    """
    evidence: Dict[str, Set[str]] = {}

    def add_ev(raw_name: str, source: str):
        key = (raw_name or "").strip().lower()
        if not key:
            return
        evidence.setdefault(key, set()).add(source)

    for s in profile.get("skills", []):
        add_ev(s.get("name", ""), "Profile")

    if profile.get("github_username"):
        add_ev("Git", "GitHub")
    for repo in profile.get("github_repos", []):
        if repo.get("language"):
            add_ev(repo["language"], "GitHub")
        for t in repo.get("topics", []):
            add_ev(t, "GitHub")
        for t in repo.get("tech_stack", []):
            add_ev(t, "GitHub")

    for r_skill in profile.get("resume_skills", []):
        add_ev(r_skill, "Resume")

    for proj in profile.get("projects", []):
        for t in proj.get("tech_stack", []):
            add_ev(t, "Project")

    return {k: sorted(list(v)) for k, v in evidence.items()}


def _match_evidence(target_name: str, evidence_map: Dict[str, List[str]]) -> List[str]:
    t_low = target_name.strip().lower()
    matched_sources: Set[str] = set()

    # Exact or substring match against collected evidence tokens
    for key, sources in evidence_map.items():
        if key == t_low or (len(key) >= 3 and (key in t_low or t_low in key)):
            matched_sources.update(sources)

    # Helpful aliases
    if t_low == "html5 & css3":
        for alias in ("html", "html5", "css", "css3"):
            matched_sources.update(evidence_map.get(alias, []))
    elif t_low == "cloud (aws/gcp)":
        for alias in ("aws", "gcp", "azure", "cloud"):
            matched_sources.update(evidence_map.get(alias, []))
    elif t_low == "rest apis":
        for alias in ("fastapi", "express", "django", "flask", "rest", "rest api", "rest apis"):
            matched_sources.update(evidence_map.get(alias, []))

    return sorted(list(matched_sources))


def evaluate_roadmap(roadmap: Dict[str, Any], profile: Dict[str, Any]) -> Dict[str, Any]:
    evidence_map = _collect_evidence_map(profile)

    evaluated_phases = []
    total_items = 0
    completed_items = 0

    for phase in roadmap["phases"]:
        eval_items = []
        for item in phase["items"]:
            total_items += 1
            sources = _match_evidence(item["name"], evidence_map)
            is_done = len(sources) > 0
            if is_done:
                completed_items += 1
            eval_items.append(
                {
                    **item,
                    "completed": is_done,
                    "evidence_sources": sources,
                }
            )
        evaluated_phases.append(
            {
                "phase": phase["phase"],
                "items": eval_items,
            }
        )

    evaluated_tools = []
    tools_done = 0
    for tool in roadmap["tools_to_master"]:
        sources = _match_evidence(tool["name"], evidence_map)
        done = len(sources) > 0
        if done:
            tools_done += 1
        evaluated_tools.append(
            {
                **tool,
                "completed": done,
                "evidence_sources": sources,
            }
        )

    pct = round((completed_items / total_items) * 100, 1) if total_items > 0 else 0.0

    return {
        "id": roadmap["id"],
        "title": roadmap["title"],
        "category": roadmap["category"],
        "demand_level": roadmap["demand_level"],
        "avg_timeline": roadmap["avg_timeline"],
        "summary": roadmap["summary"],
        "completed_count": completed_items,
        "total_count": total_items,
        "completion_percentage": pct,
        "tools_completed_count": tools_done,
        "tools_total_count": len(evaluated_tools),
        "tools_to_master": evaluated_tools,
        "certifications": roadmap["certifications"],
        "phases": evaluated_phases,
    }


def get_evaluated_roadmaps(profile: Dict[str, Any]) -> Dict[str, Any]:
    roadmaps = [evaluate_roadmap(rm, profile) for rm in INDUSTRY_ROADMAPS]
    return {
        "evidence_summary": {
            "profile_skills_count": len(profile.get("skills", [])),
            "github_connected": bool(profile.get("github_username")),
            "github_username": profile.get("github_username"),
            "github_repos_count": len(profile.get("github_repos", [])),
            "resume_uploaded": bool(profile.get("resume_filename")),
            "resume_filename": profile.get("resume_filename"),
            "resume_skills_count": len(profile.get("resume_skills", [])),
            "certifications_count": len(profile.get("certifications", [])),
        },
        "roadmaps": roadmaps,
    }


def get_evaluated_roadmap_by_id(roadmap_id: str, profile: Dict[str, Any]) -> Dict[str, Any]:
    rm = next((r for r in INDUSTRY_ROADMAPS if r["id"] == roadmap_id), None)
    if not rm:
        return {}
    return evaluate_roadmap(rm, profile)
