import io
import re
import logging
from typing import Dict, Any, List, Tuple

logger = logging.getLogger("studentpulse.resume")

# Canonical skills & tools mapped to profile category
CANONICAL_TECH_CATALOG: List[Tuple[str, str, List[str]]] = [
    # Languages
    ("Python", "languages", [r"\bpython\b"]),
    ("JavaScript", "languages", [r"\bjavascript\b", r"\bjs\b", r"\bes6\b"]),
    ("TypeScript", "languages", [r"\btypescript\b", r"\bts\b"]),
    ("Java", "languages", [r"\bjava\b"]),
    ("C++", "languages", [r"c\+\+"]),
    ("Go", "languages", [r"\bgolang\b", r"\bgo\b"]),
    ("Rust", "languages", [r"\brust\b"]),
    ("HTML5 & CSS3", "languages", [r"\bhtml5?\b", r"\bcss3?\b"]),
    ("SQL", "databases", [r"\bsql\b"]),
    # Frameworks
    ("React", "frameworks", [r"\breact(?:\.js|js)?\b"]),
    ("Next.js", "frameworks", [r"\bnext(?:\.js|js)?\b"]),
    ("Vue", "frameworks", [r"\bvue(?:\.js|js)?\b"]),
    ("Angular", "frameworks", [r"\bangular\b"]),
    ("Tailwind CSS", "frameworks", [r"\btailwind(?:\s*css)?\b"]),
    ("Node.js", "frameworks", [r"\bnode(?:\.js|js)?\b"]),
    ("Express", "frameworks", [r"\bexpress(?:\.js|js)?\b"]),
    ("FastAPI", "frameworks", [r"\bfastapi\b"]),
    ("Django", "frameworks", [r"\bdjango\b"]),
    ("Flask", "frameworks", [r"\bflask\b"]),
    ("Spring Boot", "frameworks", [r"\bspring\s*boot\b"]),
    ("Flutter", "frameworks", [r"\bflutter\b"]),
    ("React Native", "frameworks", [r"\breact\s*native\b"]),
    # Databases
    ("PostgreSQL", "databases", [r"\bpostgres(?:ql)?\b"]),
    ("MySQL", "databases", [r"\bmysql\b"]),
    ("MongoDB", "databases", [r"\bmongo(?:db)?\b"]),
    ("Redis", "databases", [r"\bredis\b"]),
    ("SQLite", "databases", [r"\bsqlite\b"]),
    ("Prisma", "databases", [r"\bprisma\b"]),
    ("Vector Databases", "databases", [r"\bpinecone\b", r"\bchroma\b", r"\bfaiss\b", r"\bqdrant\b", r"\bvector\s*database"]),
    # Tools & DevOps
    ("Git", "tools", [r"\bgit\b", r"\bgithub\b", r"\bgitlab\b"]),
    ("Docker", "tools", [r"\bdocker\b", r"\bcontainer"]),
    ("Kubernetes", "tools", [r"\bkubernetes\b", r"\bk8s\b"]),
    ("CI/CD", "tools", [r"\bci/cd\b", r"\bgithub\s*actions\b", r"\bjenkins\b", r"\bgitlab\s*ci\b"]),
    ("Linux", "tools", [r"\blinux\b", r"\bubuntu\b", r"\bbash\b"]),
    ("Cloud (AWS/GCP)", "tools", [r"\baws\b", r"\bgcp\b", r"\bgoogle\s*cloud\b", r"\bazure\b"]),
    ("Terraform", "tools", [r"\bterraform\b"]),
    ("Postman", "tools", [r"\bpostman\b"]),
    ("PyTest", "tools", [r"\bpytest\b"]),
    ("Jest", "tools", [r"\bjest\b"]),
    ("Data Visualization", "tools", [r"\bmatplotlib\b", r"\bseaborn\b", r"\bplotly\b", r"\bpower\s*bi\b", r"\btableau\b"]),
    # Core CS & AI/Security
    ("REST APIs", "core_cs", [r"\brest\s*api", r"\brestful\b"]),
    ("GraphQL", "core_cs", [r"\bgraphql\b"]),
    ("System Design", "core_cs", [r"\bsystem\s*design\b", r"\bmicroservices?\b"]),
    ("Data Structures & Algorithms", "core_cs", [r"\bdata\s*structures?\b", r"\balgorithms?\b", r"\bdsa\b", r"\bleetcode\b"]),
    ("Machine Learning", "core_cs", [r"\bmachine\s*learning\b", r"\bscikit-learn\b", r"\bpytorch\b", r"\btensorflow\b"]),
    ("Statistics & Probability", "core_cs", [r"\bstatistics\b", r"\bprobability\b", r"\bhypothesis\s*testing\b"]),
    ("LLMs & Prompt Engineering", "core_cs", [r"\bllm", r"\blangchain\b", r"\brag\b", r"\bprompt\s*engineering\b", r"\bopenai\b", r"\bgemini\b"]),
    ("OWASP & AppSec", "core_cs", [r"\bowasp\b", r"\bcybersecurity\b", r"\bpenetration\s*testing\b", r"\bburp\s*suite\b"]),
]

CERTIFICATION_PATTERNS: List[Tuple[str, str]] = [
    ("AWS Certified Cloud Practitioner", r"aws\s+certified\s+cloud\s+practitioner"),
    ("AWS Certified Solutions Architect", r"aws\s+certified\s+solutions\s+architect"),
    ("AWS Certified Developer", r"aws\s+certified\s+developer"),
    ("Google Cloud Associate / Digital Leader", r"google\s+cloud\s+(?:certified|associate|digital)"),
    ("Microsoft Azure Fundamentals (AZ-900)", r"(?:azure\s+fundamentals|az-900)"),
    ("Certified Kubernetes Administrator (CKA)", r"(?:certified\s+kubernetes|cka\b)"),
    ("CompTIA Security+", r"comptia\s+security\+"),
    ("Meta Front-End Developer Certificate", r"meta\s+front[-\s]?end"),
    ("Meta Back-End Developer Certificate", r"meta\s+back[-\s]?end"),
    ("DeepLearning.AI Specialization", r"deeplearning\.ai"),
    ("Oracle SQL Certified", r"oracle.*sql"),
    ("HackerRank SQL / Python Certificate", r"hackerrank"),
    ("freeCodeCamp Developer Certification", r"freecodecamp"),
]


def extract_text_from_upload(file_bytes: bytes, filename: str) -> str:
    lower = (filename or "").lower()
    if lower.endswith(".pdf"):
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(file_bytes))
            pages = [page.extract_text() or "" for page in reader.pages]
            return "\n".join(pages).strip()
        except Exception as e:
            logger.warning(f"Failed to parse PDF '{filename}': {e}")
            return ""

    # Plain text / markdown / fallback
    for enc in ("utf-8", "latin-1"):
        try:
            return file_bytes.decode(enc).strip()
        except UnicodeDecodeError:
            continue
    return ""


def parse_resume_evidence(text: str) -> Dict[str, Any]:
    normalized = text or ""
    lower = normalized.lower()

    detected_items: List[Dict[str, str]] = []
    seen = set()

    for canonical_name, category, patterns in CANONICAL_TECH_CATALOG:
        for pat in patterns:
            if re.search(pat, lower):
                if canonical_name not in seen:
                    seen.add(canonical_name)
                    detected_items.append({"name": canonical_name, "category": category})
                break

    detected_certs: List[str] = []
    for cert_label, pat in CERTIFICATION_PATTERNS:
        if re.search(pat, lower) and cert_label not in detected_certs:
            detected_certs.append(cert_label)

    # Also catch generic certificate lines (e.g. "Certified in X")
    for line in normalized.splitlines():
        line_clean = line.strip()
        if 8 <= len(line_clean) <= 90 and re.search(r"\b(certified|certification|certificate)\b", line_clean, re.I):
            if not any(c.lower() in line_clean.lower() for c in detected_certs):
                if len(detected_certs) < 6:
                    detected_certs.append(line_clean.lstrip("•-* ").strip())

    return {
        "detected_skills": [d["name"] for d in detected_items],
        "skill_objects": detected_items,
        "detected_certifications": detected_certs,
        "text_preview": normalized[:300],
    }
