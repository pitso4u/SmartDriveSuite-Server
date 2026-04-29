import csv
import json
import re
from pathlib import Path
from typing import Dict, List

import pdfplumber

# ----------------------------------------------------------------------------
# Configuration
# ----------------------------------------------------------------------------
# Update the table names / answer csv locations if needed.
# The script will create one .sql file per test inside OUTPUT_DIR.
PDF_DIR = Path(__file__).parent
ANSWERS_DIR = PDF_DIR / "answers"
OUTPUT_DIR = PDF_DIR / "output"

TESTS = [
    {
        "slug": "test1",
        "pdf": "computer test 1 text.pdf",
        "answers": "test1_answers.csv",
        "table": "learners_questions_test1",
    },
    {
        "slug": "test2",
        "pdf": "comp test 2.pdf",
        "answers": "test2_answers.csv",
        "table": "learners_questions_test2",
    },
    {
        "slug": "test3",
        "pdf": "comp test 3.pdf",
        "answers": "test3_answers.csv",
        "table": "learners_questions_test3",
    },
    {
        "slug": "test4",
        "pdf": "comp test 4.pdf",
        "answers": "test4_answers.csv",
        "table": "learners_questions_test4",
    },
]

QUESTION_RE = re.compile(r"^(?:\d+\s+)?(\d{1,3})\.(.*)$")
OPTION_RE = re.compile(r"^([A-D])\.?\s*(.*)$")

NOISE_STRINGS = {
    "Questions & Answers",
    "Road Signs",
    "Road Rules",
    "Vehicle Controls",
}


def is_noise_line(line: str) -> bool:
    stripped = line.strip()
    if not stripped:
        return True
    if stripped in NOISE_STRINGS:
        return True
    if stripped.startswith("Test("):
        return True
    if stripped == "":
        return True
    if stripped.replace("/", "").isdigit():
        return True
    if stripped.isdigit():
        return True
    return False


def ensure_environment() -> None:
    OUTPUT_DIR.mkdir(exist_ok=True)
    ANSWERS_DIR.mkdir(exist_ok=True)


def remove_duplicate_chars(text: str) -> str:
    """Remove duplicate consecutive characters from PDF extraction."""
    if not text:
        return text
    
    result = text
    
    # First, handle spaced-out duplicates like "t d e e l v e i p c h e"
    for _ in range(3):
        result = re.sub(r'(\w)\s+\1', r'\1\1', result)
    
    # Reduce sequences of 4+ identical chars by half
    prev_result = ""
    passes = 0
    while prev_result != result and passes < 5:
        prev_result = result
        result = re.sub(r'(.)\1{3,}', 
                       lambda m: m.group(1) * (len(m.group(0)) // 2) 
                       if len(m.group(0)) % 2 == 0 else m.group(0), 
                       result)
        passes += 1
    
    # Handle pairs more carefully - only if word appears duplicated
    def fix_word(match):
        word = match.group(0)
        if len(word) < 2:
            return word
        pairs_count = len(re.findall(r'(.)\1', word))
        if pairs_count >= len(word) / 2:
            return re.sub(r'(.)\1', r'\1', word)
        return word
    
    result = re.sub(r'[a-zA-Z]+', fix_word, result)
    return result


def normalise(text: str) -> str:
    cleaned = text.replace("", "")
    cleaned = cleaned.encode("ascii", "ignore").decode("ascii")
    # Remove duplicate characters
    cleaned = remove_duplicate_chars(cleaned)
    return " ".join(cleaned.strip().split())


def parse_pdf(pdf_path: Path) -> Dict[int, Dict[str, List[str]]]:
    questions: Dict[int, Dict[str, List[str]]] = {}
    current_number: int | None = None
    current_text: List[str] = []
    current_options: Dict[str, str] = {}
    option_order: List[str] = []

    def flush():
        nonlocal current_number, current_text, current_options, option_order
        if current_number is None:
            return
        question_text = normalise(" ".join(current_text))
        seen: set[str] = set()
        ordered_opts: List[str] = []
        for label in option_order:
            value = normalise(current_options[label])
            if value in seen:
                continue
            seen.add(value)
            ordered_opts.append(value)
        questions[current_number] = {
            "question": question_text,
            "options": ordered_opts,
        }
        current_number = None
        current_text = []
        current_options = {}
        option_order = []

    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            for raw_line in text.splitlines():
                if is_noise_line(raw_line):
                    continue
                line = raw_line.strip()
                if not line:
                    continue

                qmatch = QUESTION_RE.match(line)
                if qmatch:
                    flush()
                    current_number = int(qmatch.group(1))
                    current_text = [qmatch.group(2)]
                    continue

                omatch = OPTION_RE.match(line)
                if omatch and current_number is not None:
                    label = omatch.group(1).upper()
                    option_order.append(label)
                    current_options[label] = omatch.group(2)
                    continue

                if current_number is not None:
                    if option_order:
                        last_label = option_order[-1]
                        current_options[last_label] += f" {line}"
                    else:
                        current_text.append(line)

    flush()
    return questions


def load_answers(csv_path: Path) -> Dict[int, str]:
    answers: Dict[int, str] = {}
    with csv_path.open(newline="", encoding="utf-8") as handle:
        reader = csv.reader(handle)
        for row in reader:
            if not row:
                continue
            try:
                number = int(row[0])
            except ValueError:
                continue
            answers[number] = row[1].strip().upper()
    return answers


def build_insert_block(
    table: str,
    question_text: str,
    options: List[str],
    correct: str,
) -> str:
    template = (
        "await query(\n"
        "  `INSERT INTO {table} (question_text, image_url, has_image, option1, option2, option3, correct_option) "
        "VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,\n"
        "  [\n"
        "    {question},\n"
        "    null,\n"
        "    false,\n"
        "    {option1},\n"
        "    {option2},\n"
        "    {option3},\n"
        "    {correct}\n"
        "  ]\n"
        ");"
    )

    if len(options) < 3:
        raise ValueError(
            "Expected at least 3 answer options; got %s for question %s" % (len(options), question_text)
        )

    if len(options) > 3:
        options = options[:3]

    return template.format(
        table=table,
        question=json.dumps(question_text, ensure_ascii=False),
        option1=json.dumps(options[0], ensure_ascii=False),
        option2=json.dumps(options[1], ensure_ascii=False),
        option3=json.dumps(options[2], ensure_ascii=False),
        correct=json.dumps(correct),
    )


def process_test(test: Dict[str, str]) -> None:
    pdf_path = PDF_DIR / test["pdf"]
    answers_path = ANSWERS_DIR / test["answers"]

    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF not found: {pdf_path}")
    if not answers_path.exists():
        raise FileNotFoundError(f"Answer CSV not found: {answers_path}")

    questions = parse_pdf(pdf_path)
    answers = load_answers(answers_path)

    blocks: List[str] = []
    skipped: List[int] = []
    for number in sorted(questions.keys()):
        if number not in answers:
            raise ValueError(f"Answer missing for question {number} in {answers_path.name}")
        correct_option = answers[number]
        if len(questions[number]["options"]) < 3:
            skipped.append(number)
            continue
        blocks.append(
            build_insert_block(
                test["table"],
                questions[number]["question"],
                questions[number]["options"],
                correct_option,
            )
        )

    output_path = OUTPUT_DIR / f"{test['slug']}_inserts.sql"
    output_path.write_text("\n\n".join(blocks), encoding="utf-8")
    print(f"Generated {output_path} with {len(blocks)} insert statements")
    if skipped:
        print(
            f"Skipped {len(skipped)} question(s) with fewer than 3 options in {test['pdf']}: {skipped}"
        )


def main() -> None:
    ensure_environment()

    for test in TESTS:
        process_test(test)


if __name__ == "__main__":
    main()
