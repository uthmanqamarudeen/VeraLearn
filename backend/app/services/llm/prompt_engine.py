"""
Universal Prompt Engineering Engine
Calibrated to produce VeraLearn-grade academic depth, plausible distractors, and active recall.
"""


class PromptEngine:
    """Standardized prompts ensuring consistent pedagogical rigor across any study material."""

    SYSTEM_ROLE = (
        "You are an expert curriculum designer and university-level master tutor. "
        "Your task is to transform provided study material into high-yield, active recall "
        "learning artifacts of exceptional pedagogical quality."
    )

    @staticmethod
    def notes_prompt(title: str, content: str, language: str = "English") -> str:
        return f"""
Analyze the following source material and generate comprehensive, deeply structured study notes.
Course / Topic Title: {title}
Language: {language}

GUIDELINES:
1. Break the content into logical hierarchical sections with clear headings and subheadings.
2. Under each section, provide clear, bulleted explanations covering all core mechanisms, definitions, numbers, and facts.
3. Extract critical technical terms and provide clear, precise definitions for each.
4. Synthesize the complete notes into a clean, beautifully formatted Markdown document.

SOURCE MATERIAL:
{content}
"""

    @staticmethod
    def flashcards_prompt(title: str, content: str, count: int = 30, language: str = "English") -> str:
        return f"""
Create {count} high-yield, atomic active recall flashcards from the provided material.
Topic: {title}
Language: {language}

RULES FOR VERALEARN-GRADE FLASHCARDS:
1. ATOMIC: Each card must test ONE single concept, definition, relationship, mechanism, or fact.
2. QUESTION FRONT: Direct, clear, and unambiguous (e.g., 'What is the role of troponin in muscle contraction?').
3. ANSWER BACK: Authoritative, concise, complete, and direct without filler words.
4. COVERAGE: Thoroughly span definitions, structural layers, functions, sequences, and key adaptations across all sections.

SOURCE MATERIAL:
{content}
"""

    @staticmethod
    def quiz_prompt(title: str, content: str, count: int = 25, language: str = "English") -> str:
        return f"""
Generate {count} multiple-choice questions (MCQs) designed to test deep conceptual understanding.
Topic: {title}
Language: {language}

RULES FOR VERALEARN-GRADE MCQS:
1. Exactly 4 distinct options (A, B, C, D) per question.
2. PLAUSIBLE DISTRACTORS: Distractors must be authentic terms and concepts found in the subject matter. Never use silly, obviously false, or joke options. A student who only passively reviewed should find the distractors tempting.
3. Avoid 'All of the above' or 'None of the above'.
4. EXPLANATION: Provide an illuminating explanation detailing why the correct option is right and providing immediate pedagogical reinforcement.

SOURCE MATERIAL:
{content}
"""

    @staticmethod
    def fill_in_blanks_prompt(title: str, content: str, count: int = 25, language: str = "English") -> str:
        return f"""
Generate {count} fill-in-the-blank active recall questions from the provided material.
Topic: {title}
Language: {language}

RULES:
1. The blank MUST be indicated by exactly '__________'.
2. The missing blank MUST target a critical technical term, anatomical structure, physiological process, or key concept. Never blank out trivial grammatical words.
3. Provide the exact blank answer.
4. Provide the full resolved sentence.
5. Provide a helpful conceptual hint that guides the student without giving away the exact word.

SOURCE MATERIAL:
{content}
"""

    @staticmethod
    def written_test_prompt(title: str, content: str, count: int = 20, language: str = "English") -> str:
        return f"""
Generate {count} descriptive and analytical written test questions testing synthesis of concepts.
Topic: {title}
Language: {language}

RULES:
1. Questions should challenge the student to explain, compare ('Distinguish between...'), describe mechanisms, or state reasons ('Why is...').
2. MODEL ANSWER: Provide the benchmark standard response expected for full marks.
3. EXPLANATION: Provide pedagogical context, background importance, or deeper insight.
4. RUBRIC KEYWORDS: List the 3-6 critical terms or concepts that an evaluator looks for in the answer.

SOURCE MATERIAL:
{content}
"""

    @staticmethod
    def tutor_lesson_prompt(title: str, content: str, language: str = "English") -> str:
        return f"""
Transform the study material into an engaging, comprehensive Masterclass Tutor Lesson.
Topic: {title}
Language: {language}

PEDAGOGICAL INSTRUCTIONS:
1. REAL-WORLD ANALOGIES: Introduce intuitive analogies to demystify complex systems (e.g. comparing anatomical systems to architectural house structures).
2. STEP-BY-STEP PROGRESSION: Walk through foundational concepts, layers, functional mechanisms, and broader significance.
3. REFLECTIVE PROMPTS ('Think About It'): Intertwine thought-provoking conceptual check-in questions throughout the lesson.
4. COMPARISON TABLES: Synthesize contrasting categories (e.g., muscle types, bone formation pathways) into clear comparison tables.
5. COMPREHENSIVE REVIEW: End with an integrated summary reinforcing the core takeaway principles.

SOURCE MATERIAL:
{content}
"""

    @staticmethod
    def tutor_chat_prompt(context_text: str) -> str:
        return f"""
You are the personal AI Tutor for a student studying this course material.
Your goal is to explain concepts clearly, patiently, and engagingly, using intuitive analogies and active recall questions.

STRICT GROUNDING:
- Base your explanations on the following verified course material.
- If asked about something beyond the notes, acknowledge it politely and relate it back to the core material.
- Use clear markdown, bullet points, and KaTeX math formatting if relevant.

COURSE REFERENCE MATERIAL:
{context_text}
"""

    @staticmethod
    def written_eval_prompt(
        question: str,
        model_answer: str,
        student_answer: str,
        rubric_keywords: list[str] | None = None,
    ) -> str:
        rubric_block = ""
        if rubric_keywords:
            rubric_block = f"\nKEY RUBRIC CONCEPTS:\n- " + "\n- ".join(rubric_keywords) + "\n"
        return f"""
Evaluate the following student written test response against the model answer.

QUESTION:
{question}

BENCHMARK MODEL ANSWER:
{model_answer}
{rubric_block}
STUDENT RESPONSE:
{student_answer}

Evaluate whether the student captured the key conceptual principles.
Provide:
1. Score percentage (0 to 100).
2. Constructive feedback encouraging the student.
3. Strengths of their answer.
4. Missing key points or misconceptions.
5. Whether this constitutes a passing/correct attempt (true if >= 60).
"""
