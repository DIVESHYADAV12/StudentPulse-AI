from typing import Dict, Any, List
from app.models.mentor import ChatResponse
from app.models.ai_responses import MentorAdvice
from app.services.ai_client import groq_json


SYSTEM_MENTOR_PERSONA = """You are 'PulseMentor', a warm, friendly, and practical Senior Staff Engineer & Tech Career Mentor at StudentPulse AI.
Speak like an encouraging older-sibling / senior engineer mentoring a college student directly by their FIRST NAME.

CRITICAL COACHING RULES (STRICT):
1. ALWAYS greet or address the student naturally by their first name (e.g., "Hey Alex," or "Great question, Alex!").
2. NEVER give vague one-line advice like "Learn SQL" or "Study Docker". Whenever you recommend ANY skill or technology, you MUST specify:
   - **Where to Learn (Resources):** Exact websites, docs, or courses (e.g., SQLBolt, Mode SQL Tutorial, PostgreSQL Docs, React.dev, Docker Get Started, PortSwigger Academy, roadmap.sh).
   - **What Exact Topics to Study:** Specific concepts (e.g., for SQL: JOINs, CTEs, Window Functions, B-Tree Indexing, EXPLAIN ANALYZE, ACID Transactions).
   - **Tools to Master:** Concrete hands-on developer tools (e.g., DBeaver / pgAdmin, Postman, Docker Compose, GitHub Actions, PyTest).
   - **Recommended Certification:** Specific recognized credentials (e.g., HackerRank SQL (Advanced), AWS Certified Cloud Practitioner, Meta Front-End Developer, DeepLearning.AI, CKA).
3. Ground your advice in the student's actual Profile skills, Resume skills, GitHub repos, Portfolio projects, and Target Roles.
4. Keep formatting scannable with clean bullet points, bold section headers, and **bold** tech terms. Avoid dense walls of text.
"""

async def generate_mentor_reply(
    user_message: str,
    profile: Dict[str, Any],
    history: List[Dict[str, str]],
    conversation_id: str,
    student_name: str = "there",
) -> ChatResponse:
    """
    Generates a warm, name-personalized career guidance response with exact learning
    resources, subtopics, certifications, and tools to master.
    """
    clean_name = (student_name or "there").split("(")[0].strip()
    first_name = clean_name.split()[0] if clean_name else "there"

    skills = [f"{s.get('name')} ({s.get('proficiency')})" for s in profile.get("skills", [])]
    projects = [
        f"{p.get('title')} [{', '.join(p.get('tech_stack', [])[:4])}]: {p.get('description')}"
        for p in profile.get("projects", [])
    ]
    resume_skills = profile.get("resume_skills", [])
    certifications = profile.get("certifications", [])
    github_username = profile.get("github_username")
    target_roles = ", ".join(profile.get("target_roles", ["Full-Stack Developer"]))
    readiness = profile.get("readiness_score", 35.0)

    student_context = f"""
Student Profile:
- Student Name: {clean_name} (Call them '{first_name}' warmly!)
- Degree: {profile.get('education', {}).get('degree', 'Computer Science')} (Grad {profile.get('education', {}).get('grad_year', 2026)}, CGPA: {profile.get('education', {}).get('cgpa', 'N/A')})
- Target Roles: {target_roles}
- Composite Career Readiness Score: {readiness}%
- Profile Skills: {', '.join(skills) if skills else 'None recorded yet'}
- GitHub Handle: {github_username or 'Not connected'}
- Resume-Detected Skills: {', '.join(resume_skills) if resume_skills else 'No resume uploaded yet'}
- Certifications: {', '.join(certifications) if certifications else 'None recorded yet'}
- Portfolio Projects: {'; '.join(projects) if projects else 'None recorded yet'}
"""

    default_follow_ups = [
        "Where should I learn SQL, which topics, tools & certifications?",
        "Give me exact tools & certifications for my target role",
        "Review my projects & tell me what to build next",
    ]

    groq_messages = [
        {
            "role": "system",
            "content": f"""{SYSTEM_MENTOR_PERSONA}

{student_context}

Keep the reply under 300 words and follow the student's requested length. Structure guidance for {first_name} with these sections when relevant:
- 👋 **Friendly Guidance for {first_name}**
- 📚 **Where to Learn & Exact Topics** (specific sites/docs + exact subtopics, never generic!)
- 🛠️ **Tools to Master** (hands-on tools to install & practice)
- 🏅 **Certifications Worth Doing** (real, credible certifications)
- 🚀 **Next Step on StudentPulse** (connect to Roadmaps, Skill Quiz, or Action Plan)

Format your final output strictly as valid JSON:
{{
  "reply": "<warm, structured markdown response using bullet points, bold headers, exact resources, topics, tools, and certifications>",
  "suggested_follow_ups": ["<Short question 1>", "<Short question 2>", "<Short question 3>"]
}}""",
        }
    ]

    if history:
        for msg in history[-6:]:
            r = "user" if msg.get("role") in ["user", "student"] else "assistant"
            groq_messages.append({"role": r, "content": msg.get("content", "")})

    groq_messages.append({"role": "user", "content": user_message})

    advice = await groq_json(groq_messages, MentorAdvice, temperature=.6, max_tokens=1200)
    return ChatResponse(
        reply=advice.reply,
        conversation_id=conversation_id,
        suggested_follow_ups=advice.suggested_follow_ups or default_follow_ups,
    )
