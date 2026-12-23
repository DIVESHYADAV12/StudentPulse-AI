from app.models.ai_responses import GeneratedQuiz
from app.services.ai_client import AIUnavailable, groq_json
import logging
import random
import uuid
from typing import Dict, Any, List, Tuple
from datetime import datetime
from app.config import settings
from app.models.quiz import QuizQuestion, QuizQuestionPublic, QuizSessionPublic

logger = logging.getLogger("studentpulse.quiz")

CURATED_QUIZ_BANK: Dict[str, List[Dict[str, Any]]] = {
    "Python": [
        {
            "question": "What does the 'with' statement (context manager) guarantee when opening a file in Python?",
            "options": [
                "The file is automatically closed even if an exception occurs",
                "The file is loaded into RAM asynchronously",
                "The file is locked against all OS processes permanently",
                "Python compiles the file contents to bytecode",
            ],
            "correct_index": 0,
            "explanation": "Context managers invoke __exit__ when leaving the block, ensuring cleanup like file.close() runs even on exceptions.",
            "fun_fact": "PEP 343 introduced the 'with' statement in Python 2.5 to replace repetitive try/finally blocks.",
        },
        {
            "question": "Which data structure provides O(1) average time complexity for membership testing ('x in collection')?",
            "options": ["list", "tuple", "set", "deque"],
            "correct_index": 2,
            "explanation": "A Python set uses a hash table under the hood, enabling O(1) average lookup compared to O(n) linear scans in lists/tuples.",
            "fun_fact": "Since Python 3.7, dicts preserve insertion order while keeping O(1) key lookups.",
        },
        {
            "question": "What is the key difference between a Python list comprehension and a generator expression '(x*2 for x in items)'?",
            "options": [
                "Generator expressions yield items lazily without allocating the full list in memory",
                "List comprehensions only work with integers",
                "Generator expressions run on multiple CPU cores automatically",
                "There is no difference; both build a list immediately",
            ],
            "correct_index": 0,
            "explanation": "Generators produce values on demand using __next__, making them ideal for large streams and pipelines.",
            "fun_fact": "Summing 10 million numbers with sum(x for x in range(10_000_000)) uses nearly zero extra memory.",
        },
        {
            "question": "In Python, why is 'def add_item(item, items=[]):' considered a classic bug?",
            "options": [
                "Default mutable arguments are evaluated once at function definition, sharing the same list across calls",
                "Lists cannot be used as function arguments in Python 3",
                "Empty lists evaluate to True in conditionals",
                "It triggers a SyntaxError in strict mode",
            ],
            "correct_index": 0,
            "explanation": "Use 'items=None' and initialize 'if items is None: items = []' inside the function body so each call gets a fresh list.",
            "fun_fact": "Even experienced Python engineers occasionally get bitten by mutable default arguments in interviews!",
        },
        {
            "question": "What does 'async def' combined with 'await' allow in Python (e.g., FastAPI)?",
            "options": [
                "Cooperative concurrency so one thread handles many waiting I/O tasks efficiently",
                "Bypassing the GIL for heavy CPU matrix multiplication",
                "Running JavaScript inside Python",
                "Automatic database indexing",
            ],
            "correct_index": 0,
            "explanation": "Asyncio suspends a coroutine at 'await' during network/DB I/O so the event loop can serve other requests.",
            "fun_fact": "FastAPI combines Starlette's async ASGI server with Pydantic validation for Node/Go-tier I/O throughput.",
        },
    ],
    "JavaScript": [
        {
            "question": "What is the output order of: console.log('A'); setTimeout(() => console.log('B'), 0); Promise.resolve().then(() => console.log('C')); console.log('D');?",
            "options": ["A, D, C, B", "A, B, C, D", "A, D, B, C", "A, C, D, B"],
            "correct_index": 0,
            "explanation": "Synchronous logs (A, D) run first, then the microtask queue (Promise C) runs before the macrotask queue (setTimeout B).",
            "fun_fact": "Understanding microtasks vs macrotasks is one of the top frontend interview favorites.",
        },
        {
            "question": "What does 'const' guarantee for an object declared as 'const user = { name: \"Alex\" }'?",
            "options": [
                "The variable binding cannot be reassigned, though object properties can still be mutated",
                "The object and all nested properties are deeply frozen",
                "The object is stored in browser localStorage",
                "The object cannot be passed into functions",
            ],
            "correct_index": 0,
            "explanation": "'const' prevents reassigning the identifier 'user', whereas Object.freeze() makes shallow properties immutable.",
            "fun_fact": "Using spread syntax '{ ...user, name: \"Sam\" }' avoids accidental mutation in React state.",
        },
        {
            "question": "Which Array method returns a NEW array containing only elements that pass a predicate?",
            "options": ["forEach()", "filter()", "find()", "reduce()"],
            "correct_index": 1,
            "explanation": "filter() returns a new array of matching elements without mutating the original array; find() returns only the first match.",
            "fun_fact": "Chaining .filter().map() is clean and declarative for transforming API payloads.",
        },
        {
            "question": "What does optional chaining 'user?.profile?.github' prevent?",
            "options": [
                "Throwing a TypeError when accessing properties on null or undefined",
                "Sending duplicate HTTP requests",
                "SQL injection in browser forms",
                "Memory leaks in closures",
            ],
            "correct_index": 0,
            "explanation": "Optional chaining short-circuits and returns undefined instead of crashing when an intermediate reference is nullish.",
            "fun_fact": "Pair '?.' with nullish coalescing '??' to provide clean fallback values without treating 0 or '' as missing.",
        },
        {
            "question": "Why is 'Promise.all([req1, req2])' often better than awaiting them sequentially?",
            "options": [
                "Independent async requests run concurrently, reducing total wait time to the slowest request",
                "It automatically retries failed requests 3 times",
                "It caches responses in IndexedDB",
                "It converts JSON responses to XML",
            ],
            "correct_index": 0,
            "explanation": "Sequential awaits add latencies together (t1 + t2); Promise.all runs them in parallel (~max(t1, t2)).",
            "fun_fact": "Use Promise.allSettled() if you want all results even when one promise rejects.",
        },
    ],
    "React": [
        {
            "question": "Why does React require a unique, stable 'key' prop when rendering lists?",
            "options": [
                "To track which items changed, were added, or removed during reconciliation",
                "To encrypt component props in the DOM",
                "To make CSS flexbox wrap automatically",
                "To enable server-side rendering",
            ],
            "correct_index": 0,
            "explanation": "Stable keys let React match DOM nodes across renders; using array indexes on reorderable lists causes state bugs.",
            "fun_fact": "React's key prop is consumed internally by React and is not passed inside props to the child component.",
        },
        {
            "question": "What happens if you omit the dependency array '[]' in 'useEffect(() => { ... })'?",
            "options": [
                "The effect runs after EVERY render",
                "The effect never runs",
                "The effect runs only once on unmount",
                "React throws a compile error",
            ],
            "correct_index": 0,
            "explanation": "No dependency array = runs after every render; '[]' = runs once on mount; '[a, b]' = runs when a or b changes.",
            "fun_fact": "Updating state unconditionally inside a dependency-less useEffect triggers an infinite re-render loop!",
        },
        {
            "question": "When is 'useMemo' genuinely useful in React?",
            "options": [
                "Caching an expensive computation or preserving reference equality for memoized children",
                "Replacing all useState hooks",
                "Fetching API data directly during render",
                "Persisting state across browser reloads",
            ],
            "correct_index": 0,
            "explanation": "useMemo avoids recomputing heavy derivations unless dependencies change, though trivial calculations don't need it.",
            "fun_fact": "React 19's compiler aims to automate most manual memoization!",
        },
        {
            "question": "What is the purpose of returning a cleanup function from 'useEffect'?",
            "options": [
                "Unsubscribing listeners, clearing timers, or aborting in-flight requests before unmount/re-run",
                "Clearing browser cookies automatically",
                "Resetting all Redux slices",
                "Compiling Tailwind classes",
            ],
            "correct_index": 0,
            "explanation": "React calls the cleanup function before re-running the effect and when the component unmounts, preventing memory leaks.",
            "fun_fact": "In React 18 StrictMode (dev), effects mount-cleanup-mount once intentionally to surface missing cleanups.",
        },
        {
            "question": "What is 'lifting state up' in React?",
            "options": [
                "Moving shared state to the closest common ancestor so sibling components stay in sync",
                "Putting every state variable in window.localStorage",
                "Converting functional components into class components",
                "Using CSS z-index on modals",
            ],
            "correct_index": 0,
            "explanation": "Having a single source of truth in a common parent keeps sibling views synchronized predictably.",
            "fun_fact": "React's one-way data flow makes debugging state mutations vastly easier than two-way binding.",
        },
    ],
    "Docker": [
        {
            "question": "What is the main advantage of a multi-stage Dockerfile?",
            "options": [
                "Smaller, safer production images by leaving build compilers behind in earlier stages",
                "Running containers without a Linux kernel",
                "Automatically scaling replicas across Kubernetes nodes",
                "Bypassing Docker Hub rate limits",
            ],
            "correct_index": 0,
            "explanation": "Multi-stage builds compile in a builder stage and copy only final artifacts into a slim runtime image like Alpine/Distroless.",
            "fun_fact": "Multi-stage builds frequently shrink Node or Go images from >1 GB down to under 50 MB!",
        },
        {
            "question": "Why should you copy 'requirements.txt' (or 'package.json') and install dependencies BEFORE 'COPY . .' in a Dockerfile?",
            "options": [
                "To leverage Docker's layer cache so dependency installs aren't re-run on every code edit",
                "Because COPY . . deletes dependency files",
                "Docker requires dependencies to be at layer 1",
                "It reduces CPU clock speed during build",
            ],
            "correct_index": 0,
            "explanation": "Docker invalidates cache for a layer and all subsequent layers when files change; putting stable manifests first speeds builds.",
            "fun_fact": "A good .dockerignore (excluding node_modules and .git) makes builds dramatically faster too.",
        },
        {
            "question": "What is the difference between a Docker Image and a Docker Container?",
            "options": [
                "An image is an immutable read-only blueprint; a container is a running instance of that image",
                "Images are only for Windows; containers are only for Linux",
                "Containers are stored on GitHub; images run in the browser",
                "They are identical terms",
            ],
            "correct_index": 0,
            "explanation": "Multiple containers can be launched from a single immutable image, each with its own writable layer and process space.",
            "fun_fact": "Think of an Image like a Class and a Container like an instantiated Object.",
        },
        {
            "question": "Why are Docker Volumes used with databases like PostgreSQL or MongoDB?",
            "options": [
                "To persist data independently of container restarts or removals",
                "To compress SQL queries in transit",
                "To automatically generate REST endpoints",
                "To encrypt container CPU instructions",
            ],
            "correct_index": 0,
            "explanation": "Container filesystems are ephemeral—without mounted volumes, deleting/recreating the container loses all database data.",
            "fun_fact": "Named volumes are managed by Docker and work consistently across macOS, Windows, and Linux.",
        },
        {
            "question": "What does 'docker compose up -d' do?",
            "options": [
                "Starts all defined multi-container services in detached background mode",
                "Deletes all unused Docker images",
                "Deploys directly to AWS EC2",
                "Runs unit tests inside Python venv",
            ],
            "correct_index": 0,
            "explanation": "Docker Compose orchestrates multiple connected services (like API + DB + Redis) with shared networks and volumes.",
            "fun_fact": "Compose files make onboarding a new teammate a single-command experience.",
        },
    ],
    "Git": [
        {
            "question": "What does 'git rebase main' do when run on a feature branch?",
            "options": [
                "Replays your feature commits on top of the latest main branch for a linear history",
                "Deletes all uncommitted files permanently",
                "Merges main without preserving commit messages",
                "Pushes your branch directly to production",
            ],
            "correct_index": 0,
            "explanation": "Rebasing moves the base of your branch to the tip of main, creating clean linear commits (never rebase shared public branches!).",
            "fun_fact": "Interactive rebase ('git rebase -i') lets you squash messy 'WIP' commits before opening a PR.",
        },
        {
            "question": "Which command safely undoes a commit that has ALREADY been pushed to a shared branch?",
            "options": ["git revert <hash>", "git reset --hard HEAD~1", "git clean -fd", "git branch -D"],
            "correct_index": 0,
            "explanation": "git revert creates a new inverse commit without rewriting shared history, avoiding conflicts for teammates.",
            "fun_fact": "Linus Torvalds wrote the first version of Git in just ~10 days in April 2005!",
        },
        {
            "question": "What is the purpose of 'git stash'?",
            "options": [
                "Temporarily shelving uncommitted changes so you can switch branches cleanly",
                "Permanently encrypting secrets in a repository",
                "Compressing .git history to save disk space",
                "Creating a new remote repository on GitHub",
            ],
            "correct_index": 0,
            "explanation": "git stash saves modified tracked files onto a stack and restores a clean working directory; 'git stash pop' brings them back.",
            "fun_fact": "Use 'git stash -u' to include untracked new files in your stash too.",
        },
        {
            "question": "What is the difference between 'git fetch' and 'git pull'?",
            "options": [
                "fetch downloads remote updates without merging; pull runs fetch followed by merge/rebase",
                "pull only downloads tags; fetch downloads branches",
                "fetch deletes local branches",
                "There is no difference",
            ],
            "correct_index": 0,
            "explanation": "git fetch lets you inspect incoming remote commits safely before integrating them into your working branch.",
            "fun_fact": "Using 'git pull --rebase' keeps local work tidy without unnecessary merge commits.",
        },
        {
            "question": "Why should '.env' files with API keys NEVER be committed to Git?",
            "options": [
                "Committed secrets remain in Git history forever even if deleted in a later commit",
                "Git cannot track files starting with a dot",
                ".env files break Vite builds",
                "GitHub deletes repositories that have .env files",
            ],
            "correct_index": 0,
            "explanation": "Because Git preserves full commit history, exposed keys must be rotated immediately—always list .env in .gitignore.",
            "fun_fact": "GitHub Secret Scanning automatically alerts maintainers within seconds if an API key is pushed publicly.",
        },
    ],
    "SQL": [
        {
            "question": "Which SQL clause filters rows AFTER aggregation (like COUNT or SUM)?",
            "options": ["HAVING", "WHERE", "ORDER BY", "DISTINCT"],
            "correct_index": 0,
            "explanation": "WHERE filters individual rows before grouping; HAVING filters grouped aggregate results after GROUP BY.",
            "fun_fact": "SQL query execution starts at FROM/JOIN, not SELECT—which is why SELECT aliases aren't visible in WHERE!",
        },
        {
            "question": "What does an INNER JOIN return compared to a LEFT JOIN?",
            "options": [
                "INNER JOIN returns only matching rows from both tables; LEFT JOIN keeps all left-table rows",
                "LEFT JOIN drops unmatched rows",
                "INNER JOIN duplicates every row 2x",
                "LEFT JOIN only works on primary keys",
            ],
            "correct_index": 0,
            "explanation": "A LEFT JOIN preserves all rows from the left table and fills NULL for right-table columns when no match exists.",
            "fun_fact": "Adding a condition on the right table inside WHERE (instead of ON) silently turns a LEFT JOIN into an INNER JOIN!",
        },
        {
            "question": "Why do database indexes speed up SELECT queries yet slightly slow down INSERT/UPDATE?",
            "options": [
                "Reads skip full table scans via the index tree, while writes must also update the index structure",
                "Indexes compress table columns with ZIP",
                "Indexes disable ACID transactions",
                "Indexes move tables to client memory",
            ],
            "correct_index": 0,
            "explanation": "Indexes maintain sorted B-Tree or hash structures for fast lookups, adding small maintenance overhead on mutations.",
            "fun_fact": "Use EXPLAIN ANALYZE in PostgreSQL to verify whether the query planner actually uses your index.",
        },
        {
            "question": "What does the 'A' (Atomicity) in ACID transactions guarantee?",
            "options": [
                "All operations in a transaction succeed together or roll back completely as one unit",
                "Data is replicated across continents",
                "Queries always run under 1 millisecond",
                "Only one user can log in at a time",
            ],
            "correct_index": 0,
            "explanation": "Atomicity prevents partial updates—e.g., debiting one bank account without crediting the destination if a crash occurs.",
            "fun_fact": "ACID stands for Atomicity, Consistency, Isolation, and Durability.",
        },
        {
            "question": "How do you prevent SQL Injection vulnerabilities in backend queries?",
            "options": [
                "Use parameterized queries / prepared statements (or ORM bindings) instead of string concatenation",
                "Convert all inputs to uppercase",
                "Hide the SQL table names in CSS",
                "Use GET requests instead of POST",
            ],
            "correct_index": 0,
            "explanation": "Parameterized queries separate SQL code from user-supplied data so malicious input cannot alter query syntax.",
            "fun_fact": "SQL injection has remained on the OWASP Top 10 web security risks list for over two decades.",
        },
    ],
    "REST APIs": [
        {
            "question": "Which HTTP status code is most appropriate when a client sends invalid JSON or fails field validation?",
            "options": ["400 / 422 (Client Error)", "200 OK", "500 Internal Server Error", "301 Moved Permanently"],
            "correct_index": 0,
            "explanation": "400 Bad Request or 422 Unprocessable Entity signals a client validation issue; 500 is reserved for unexpected server crashes.",
            "fun_fact": "FastAPI + Pydantic automatically returns detailed 422 JSON errors when request schemas fail validation.",
        },
        {
            "question": "Which HTTP methods are expected to be idempotent?",
            "options": ["GET, PUT, DELETE", "POST only", "POST and PATCH", "CONNECT only"],
            "correct_index": 0,
            "explanation": "Idempotent means calling the operation multiple times yields the same server state (PUT/DELETE/GET), whereas POST creates new resources.",
            "fun_fact": "Payment APIs like Stripe use an 'Idempotency-Key' header so network retries never charge a user twice.",
        },
        {
            "question": "What is the difference between 401 Unauthorized and 403 Forbidden?",
            "options": [
                "401 means unauthenticated (missing/invalid credentials); 403 means authenticated but lacking permission",
                "401 is for server timeouts; 403 is for broken DNS",
                "They mean the exact same thing",
                "403 redirects to /login automatically",
            ],
            "correct_index": 0,
            "explanation": "401 = who are you?; 403 = I know who you are, but you don't have access to this resource.",
            "fun_fact": "HTTP 418 'I'm a teapot' is a real RFC 2324 April Fools status code still preserved in many frameworks!",
        },
        {
            "question": "Why should paginated list endpoints return metadata (like total, page, limit) or cursors?",
            "options": [
                "To avoid loading huge datasets into memory or sending megabytes of JSON in a single response",
                "Because browsers limit JSON arrays to 10 items",
                "To bypass CORS restrictions",
                "To disable HTTPS encryption",
            ],
            "correct_index": 0,
            "explanation": "Pagination bounds DB queries, memory, and network payload sizes, keeping API latency fast as data grows.",
            "fun_fact": "Cursor-based pagination outperforms OFFSET pagination on tables with millions of rows.",
        },
        {
            "question": "What problem does CORS (Cross-Origin Resource Sharing) solve?",
            "options": [
                "Lets servers explicitly allow trusted frontend origins to read responses across different ports/domains",
                "Compresses PNG images automatically",
                "Replaces JWT tokens with cookies",
                "Routes traffic between MongoDB shards",
            ],
            "correct_index": 0,
            "explanation": "Browsers enforce the Same-Origin Policy by default; CORS headers tell the browser which external origins are permitted.",
            "fun_fact": "CORS is enforced by web browsers—tools like curl or server-to-server calls ignore CORS headers.",
        },
    ],
    "MongoDB": [
        {
            "question": "In MongoDB, what is the equivalent of a relational database table and row?",
            "options": [
                "Collection and Document",
                "Schema and Tuple",
                "Bucket and Key",
                "Cluster and Shard",
            ],
            "correct_index": 0,
            "explanation": "MongoDB groups BSON documents into collections, allowing flexible nested structures alongside optional schema validation.",
            "fun_fact": "MongoDB stores documents internally as BSON (Binary JSON), supporting native types like Date and ObjectId.",
        },
        {
            "question": "When should you EMBED related data inside a MongoDB document vs. REFERENCING another collection?",
            "options": [
                "Embed tightly coupled 1-to-few data read together; reference unbounded 1-to-many or shared entities",
                "Always embed everything in one 100MB document",
                "Never embed arrays in MongoDB",
                "Referencing is forbidden in NoSQL",
            ],
            "correct_index": 0,
            "explanation": "Embedding enables single-query reads, while referencing avoids hitting the 16MB document limit and keeps updates localized.",
            "fun_fact": "In MongoDB, a single BSON document has a hard maximum size of 16 megabytes.",
        },
        {
            "question": "What does Motor provide in a Python FastAPI + MongoDB backend?",
            "options": [
                "An asynchronous driver so MongoDB queries don't block FastAPI's event loop",
                "A React UI component library",
                "Automatic CSS generation",
                "Docker container orchestration",
            ],
            "correct_index": 0,
            "explanation": "Motor wraps PyMongo for asyncio, allowing concurrent request handling with 'await collection.find_one(...)'.",
            "fun_fact": "StudentPulse AI uses Motor in server/app/database.py with an automatic in-memory fallback!",
        },
    ],
}


def _to_public_question(q: QuizQuestion) -> QuizQuestionPublic:
    revealed = q.user_answer_index is not None
    return QuizQuestionPublic(
        id=q.id,
        topic=q.topic,
        question=q.question,
        options=q.options,
        user_answer_index=q.user_answer_index,
        is_correct=q.is_correct,
        correct_index=q.correct_index if revealed else None,
        explanation=q.explanation if revealed else None,
        fun_fact=q.fun_fact if revealed else None,
    )


def to_public_session(session_dict: Dict[str, Any]) -> QuizSessionPublic:
    questions = [
        _to_public_question(QuizQuestion(**q)) for q in session_dict.get("questions", [])
    ]
    return QuizSessionPublic(
        id=session_dict["id"],
        user_id=session_dict["user_id"],
        topic=session_dict["topic"],
        difficulty=session_dict["difficulty"],
        status=session_dict.get("status", "in_progress"),
        questions=questions,
        current_index=session_dict.get("current_index", 0),
        correct_count=session_dict.get("correct_count", 0),
        score_percent=session_dict.get("score_percent", 0.0),
        xp_earned=session_dict.get("xp_earned", 0),
        current_streak=session_dict.get("current_streak", 0),
        streak_best=session_dict.get("streak_best", 0),
        badge_earned=session_dict.get("badge_earned"),
        ai_generated=session_dict.get("ai_generated", False),
        created_at=session_dict.get("created_at", datetime.utcnow()),
    )


def _match_bank_topic(topic: str) -> str:
    t = topic.strip().lower()
    for key in CURATED_QUIZ_BANK:
        if key.lower() == t or t in key.lower() or key.lower() in t:
            return key
    if "fast" in t or "api" in t:
        return "REST APIs"
    if "node" in t or "ts" in t or "type" in t:
        return "JavaScript"
    return ""


async def generate_quiz_questions(
    topic: str,
    difficulty: str,
    question_count: int,
    target_role: str,
) -> Tuple[List[QuizQuestion], bool]:
    """
    Generates engaging, practical quiz questions using Groq AI with an instant
    curated fallback bank so quizzes always launch cleanly.
    """
    if settings.GROQ_API_KEY and len(settings.GROQ_API_KEY) > 5:
        try:
            prompt = f"""Create {question_count} fun, practical, interview-relevant multiple-choice quiz questions on "{topic}" at "{difficulty}" level for a college student targeting "{target_role}".

Rules:
- Exactly 4 distinct options per question (no "A)" prefixes).
- Exactly ONE objectively correct option; the other three must be clearly incorrect under the stated assumptions.
- Never use equivalent SQL queries as competing options (for example, adding OFFSET 0 does not change a query). Avoid ambiguous "most efficient" comparisons that depend on unspecified indexes, execution plans or database engines.
- Match the requested difficulty. For beginners use clear basic concepts and small examples; do not require unexplained query-plan assumptions.
- For beginners, use direct questions about basic concepts and small examples. Reserve architecture, execution plans and difficult debugging for higher levels.
- Use precise SQL semantics: COUNT returning zero is different from a query returning no rows; an unspecified tie order is not a promise of random selection.
- Include a crisp 1-2 sentence "explanation". Include a factual "fun_fact" only if certain; otherwise use null.
- Return ONLY raw JSON matching this schema:
{{
  "questions": [
    {{
      "topic": "{topic}",
      "question": "...",
      "options": ["opt0", "opt1", "opt2", "opt3"],
      "correct_index": 0,
      "explanation": "...",
      "fun_fact": "..."
    }}
  ]
}}"""

            generated = await groq_json([
                {"role": "system", "content": "You are a CS educator. Return strict JSON with accurate, distinct answer options."},
                {"role": "user", "content": prompt},
            ], GeneratedQuiz, temperature=.2, max_tokens=min(3600, question_count * 600 + 200))
            if len(generated.questions) != question_count:
                raise AIUnavailable('ai_invalid_response')
            questions = [QuizQuestion(id=i, **q.model_dump()) for i, q in enumerate(generated.questions, 1)]
            return questions, True
        except AIUnavailable as exc:
            # Curated quizzes are an explicitly labelled offline practice mode.
            logger.warning("Using curated quiz questions: %s", exc.code)

    # Curated bank fallback (shuffled options so answers aren't always index 0!)
    matched_key = _match_bank_topic(topic)
    pool: List[Tuple[str, Dict[str, Any]]] = []

    if topic.lower() == "surprise mix" or not matched_key:
        for k, qlist in CURATED_QUIZ_BANK.items():
            for q in qlist:
                pool.append((k, q))
    else:
        for q in CURATED_QUIZ_BANK[matched_key]:
            pool.append((matched_key, q))
        if len(pool) < question_count:
            for k, qlist in CURATED_QUIZ_BANK.items():
                if k != matched_key:
                    for q in qlist:
                        pool.append((k, q))

    random.shuffle(pool)
    selected = pool[:question_count]
    questions: List[QuizQuestion] = []

    for idx, (q_topic, item) in enumerate(selected, 1):
        correct_text = item["options"][item["correct_index"]]
        shuffled_opts = list(item["options"])
        random.shuffle(shuffled_opts)
        new_correct_idx = shuffled_opts.index(correct_text)

        questions.append(
            QuizQuestion(
                id=idx,
                topic=q_topic,
                question=item["question"],
                options=shuffled_opts,
                correct_index=new_correct_idx,
                explanation=item["explanation"],
                fun_fact=item.get("fun_fact"),
            )
        )

    return questions, False


def compute_quiz_badge(score_percent: float, streak_best: int) -> str:
    if score_percent == 100:
        return "Flawless Mastery"
    if streak_best >= 4:
        return "Hot Streak"
    if score_percent >= 80:
        return "Role Ready"
    if score_percent >= 60:
        return "Skill Verified"
    return "Practice Explorer"
