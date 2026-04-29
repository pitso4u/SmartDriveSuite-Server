"""
Extract remaining questions that fall under SIGNS or CONTROL categories.
Target: 326 total questions (currently 302, need 24 more)
"""

import csv
import re
from pathlib import Path
from typing import Dict, List, Set
import pdfplumber

# Configuration
SOURCE_DIR = Path(__file__).parent
ANSWERS_DIR = SOURCE_DIR / "answers"

# PDF files to process
PDF_FILES = [
    ("CompEditDone Class Test 1.pdf", 1),
    ("CompEditDone Class Test 2.pdf", 2),
    ("CompEditDone Class Test 3.pdf", 3),
    ("CompEditDone Class Test 4.pdf", 4),
    ("CompEditDone Class Test 5.pdf", 5),
]

# Answer CSV files
ANSWER_FILES = {
    1: ANSWERS_DIR / "test1_answers.csv",
    2: ANSWERS_DIR / "test2_answers.csv",
    3: ANSWERS_DIR / "test3_answers.csv",
    4: ANSWERS_DIR / "test4_answers.csv",
    5: ANSWERS_DIR / "test5_answers.csv",
}

# Manual list of RULES question numbers (already in database)
RULES_QUESTION_NUMBERS = {
    1: [1, 3, 5, 7, 9, 12, 13, 16, 18, 19, 20, 21, 22, 23, 24, 25, 28, 31, 33, 34, 37, 38, 40, 45, 49, 50, 52, 53, 56, 57, 61, 66, 68],
    2: [1, 3, 5, 8, 10, 12, 15, 18, 20, 22, 23, 25, 27, 30, 33, 34, 35, 36, 39, 41, 43, 44, 46, 47, 49, 52],
    3: [1, 3, 6, 8, 11, 16, 17, 19, 20, 25, 28, 30, 33, 38, 42, 43, 45, 48, 51, 55, 57, 59, 61, 62, 64],
    4: [3, 5, 7, 8, 11, 12, 14, 16, 19, 21, 22, 27, 30, 32, 36, 37, 39, 42, 44, 45, 48, 49, 51, 53, 56, 60, 62, 63, 64],
    5: [2, 7, 10, 12, 14, 16, 18, 19, 23, 27, 28, 30, 32, 34, 36, 40, 42, 44, 46, 48, 50, 53, 54, 55, 57, 58, 59, 60, 62, 63],
}

# Road marking questions (already in database as rules)
ROAD_MARKING_QUESTIONS = {
    1: [8, 10, 14, 17, 42, 65],
    2: [4, 9, 14, 19, 24, 32, 58, 63],
    3: [4, 10, 13, 14, 15, 32, 34, 49, 60],
    4: [4, 13, 17, 24, 61],
    5: [8, 10, 15, 38, 45],
}

QUESTION_RE = re.compile(r"^(?:\d+\s+)?(\d{1,3})\.\s*(.*)$", re.IGNORECASE)

# Control keywords
CONTROL_KEYWORDS = [
    "control no",
    "control number",
    "control #",
    "control is",
    "this control",
    "control indicates",
    "control shows",
    "control means",
    "clutch",
    "brake pedal",
    "accelerator",
    "gear lever",
    "gear shift",
    "handbrake",
    "parking brake",
    "steering wheel",
    "indicator",
    "hooter",
    "horn",
    "dashboard",
    "instrument",
]

# Sign keywords
SIGN_KEYWORDS = [
    "sign indicates",
    "this sign",
    "sign shows",
    "sign means",
    "sign warns",
    "sign tells",
    "sign advises",
    "traffic sign",
    "road sign",
    "sign no",
    "sign number",
]


def remove_duplicate_chars(text: str) -> str:
    """Remove duplicate consecutive characters caused by PDF extraction."""
    if not text:
        return text
    
    result = text
    prev_result = ""
    passes = 0
    while prev_result != result and passes < 5:
        prev_result = result
        result = re.sub(r'(.)\1{3,}', lambda m: m.group(1) * (len(m.group(0)) // 2) if len(m.group(0)) % 2 == 0 else m.group(0), result)
        passes += 1
    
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


def normalize_text(text: str) -> str:
    """Clean and normalize text."""
    if not text:
        return ""
    cleaned = remove_duplicate_chars(text)
    cleaned = re.sub(r'\s+', ' ', cleaned.strip())
    return cleaned


def categorize_question(question_text: str) -> str:
    """Categorize question as 'signs' or 'control'."""
    q_lower = question_text.lower()
    
    # Check for control keywords first
    for keyword in CONTROL_KEYWORDS:
        if keyword in q_lower:
            return "control"
    
    # Check for sign keywords
    for keyword in SIGN_KEYWORDS:
        if keyword in q_lower:
            return "signs"
    
    # Default to signs if unclear (most remaining questions are likely signs)
    return "signs"


def load_answers(test_number: int) -> Dict[int, str]:
    """Load answers from CSV file."""
    answers = {}
    answer_file = ANSWER_FILES.get(test_number)
    if answer_file and answer_file.exists():
        try:
            with open(answer_file, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    q_num = int(row.get('question_number', 0))
                    answer = row.get('correct_option', '').strip().upper()
                    if q_num and answer:
                        answers[q_num] = answer
        except Exception as e:
            print(f"Error loading answers: {e}")
    return answers


def extract_text_from_pdf_pages(pdf_path: Path) -> List[Dict]:
    """Extract text from PDF, skipping first and last pages."""
    pages_data = []
    try:
        with pdfplumber.open(str(pdf_path)) as pdf:
            total_pages = len(pdf.pages)
            
            for page_idx, page in enumerate(pdf.pages, 1):
                if page_idx == 1 or page_idx == total_pages:
                    continue
                
                text = page.extract_text()
                if text:
                    lines = [line.strip() for line in text.splitlines() if line.strip()]
                    pages_data.append({
                        'page_num': page_idx,
                        'text_lines': lines
                    })
    except Exception as e:
        print(f"Error extracting text from PDF {pdf_path.name}: {e}")
    
    return pages_data


def parse_questions_from_pages(pages_data: List[Dict]) -> Dict[int, Dict]:
    """Parse questions from PDF pages."""
    questions = {}
    
    for page_data in pages_data:
        lines = page_data['text_lines']
        if not lines:
            continue
        
        question_num = None
        question_start_idx = None
        qmatch = None
        
        for i, line in enumerate(lines):
            qmatch = QUESTION_RE.match(line)
            if not qmatch:
                num_match = re.match(r'^(\d{1,3})\.?\s*(.*)$', line)
                if num_match:
                    question_num = int(num_match.group(1))
                    question_start_idx = i
                    class SimpleMatch:
                        def __init__(self, num, text):
                            self._num = num
                            self._text = text
                        def group(self, n):
                            if n == 1:
                                return str(self._num)
                            elif n == 2:
                                return self._text
                            return None
                    qmatch = SimpleMatch(question_num, num_match.group(2).strip())
                    break
            else:
                question_num = int(qmatch.group(1))
                question_start_idx = i
                break
        
        if question_num is None or question_start_idx is None:
            continue
        
        question_text_parts = []
        options = {}
        option_order = []
        
        i = question_start_idx
        if qmatch and qmatch.group(2):
            question_text = qmatch.group(2).strip()
            if question_text:
                question_text_parts.append(question_text)
        i += 1
        
        all_text_lines = []
        for j in range(i, len(lines)):
            line = lines[j].strip()
            if line:
                all_text_lines.append(line)
        
        options_start_idx = None
        for j, line in enumerate(all_text_lines):
            option_match = re.match(r'^([A-C])\.\s+(.{5,})', line, re.IGNORECASE)
            if option_match:
                if len(question_text_parts) > 0 or j > 2:
                    if j > 0:
                        prev_line = all_text_lines[j-1] if j > 0 else ""
                        if prev_line.endswith('?') or prev_line.endswith('.') or prev_line.endswith('…'):
                            options_start_idx = j
                            break
                    else:
                        options_start_idx = j
                        break
        
        if options_start_idx is not None:
            for j in range(options_start_idx):
                question_text_parts.append(all_text_lines[j])
            
            j = options_start_idx
            while j < len(all_text_lines):
                line = all_text_lines[j]
                option_match = re.match(r'^([A-C])\.\s*(.*)$', line, re.IGNORECASE)
                if option_match:
                    label = option_match.group(1).upper()
                    option_text = option_match.group(2).strip()
                    if label not in option_order:
                        option_order.append(label)
                        options[label] = option_text
                    else:
                        options[label] += " " + option_text
                elif option_order:
                    last_label = option_order[-1]
                    options[last_label] += " " + line
                j += 1
        else:
            question_text_parts.extend(all_text_lines)
        
        question_text = normalize_text(" ".join(question_text_parts))
        
        if not options and question_text:
            option_markers = []
            for label in ['A', 'B', 'C']:
                for match in re.finditer(rf'{label}\.\.?', question_text, re.IGNORECASE):
                    option_markers.append((label.upper(), match.start(), match.end()))
            
            option_markers.sort(key=lambda x: x[1])
            seen = set()
            filtered_markers = []
            for label, start, end in option_markers:
                if label not in seen:
                    filtered_markers.append((label, start, end))
                    seen.add(label)
                    if len(filtered_markers) >= 3:
                        break
            
            if len(filtered_markers) >= 2:
                labels = [m[0] for m in filtered_markers]
                if 'A' in labels and 'B' in labels:
                    ordered_markers = []
                    for target_label in ['A', 'B', 'C']:
                        for marker in filtered_markers:
                            if marker[0] == target_label:
                                ordered_markers.append(marker)
                                break
                    
                    if len(ordered_markers) >= 2:
                        first_option_start = ordered_markers[0][1]
                        question_text_only = question_text[:first_option_start].strip()
                        question_text_only = re.sub(r'\s+[A-C]\.\.?\s*$', '', question_text_only).strip()
                        
                        for i, (label, start, end) in enumerate(ordered_markers):
                            if i < len(ordered_markers) - 1:
                                option_text = question_text[end:ordered_markers[i+1][1]].strip()
                            else:
                                option_text = question_text[end:].strip()
                            
                            option_text = re.sub(r'\s+[A-C]\.\.?\s*$', '', option_text).strip()
                            
                            if len(option_text) > 2:
                                options[label] = option_text
                                if label not in option_order:
                                    option_order.append(label)
                        
                        question_text = question_text_only
        
        ordered_opts = []
        for label in ['A', 'B', 'C']:
            if label in options:
                ordered_opts.append(normalize_text(options[label]))
            else:
                ordered_opts.append("")
        
        if question_text:
            questions[question_num] = {
                "question": question_text,
                "options": ordered_opts[:3] if len(ordered_opts) >= 3 else (ordered_opts + [""] * (3 - len(ordered_opts)))[:3],
            }
    
    return questions


def generate_csv(questions: List[Dict], output_file: Path):
    """Generate CSV file from questions."""
    with open(output_file, 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        writer.writerow([
            "test_id", "question_number", "category", "question_text",
            "correct_option", "image_path", "option_a", "option_b", "option_c", "notes"
        ])
        
        for q in questions:
            writer.writerow([
                q["test_id"],
                q["number"],
                q["category"],
                q["question"],
                q["correct"],
                q.get("image", ""),
                q["options"][0] if len(q["options"]) > 0 else "",
                q["options"][1] if len(q["options"]) > 1 else "",
                q["options"][2] if len(q["options"]) > 2 else "",
                ""
            ])


def main():
    """Main function to extract remaining questions."""
    print("=" * 60)
    print("REMAINING Questions Extraction Tool")
    print("Target: 24 more questions (signs/control)")
    print("=" * 60)
    
    all_remaining_questions = []
    control_questions = []
    signs_questions = []
    
    for pdf_name, test_number in PDF_FILES:
        print(f"\nProcessing: {pdf_name} (Test {test_number})")
        print("-" * 60)
        
        pdf_path = SOURCE_DIR / pdf_name
        if not pdf_path.exists():
            print(f"Warning: File not found: {pdf_path}")
            continue
        
        answers = load_answers(test_number)
        print(f"Loaded {len(answers)} answers")
        
        pages_data = extract_text_from_pdf_pages(pdf_path)
        print(f"Extracted {len(pages_data)} pages from PDF")
        
        questions = parse_questions_from_pages(pages_data)
        print(f"Parsed {len(questions)} questions")
        
        # Get already processed question numbers
        rules_numbers = set(RULES_QUESTION_NUMBERS.get(test_number, []))
        road_marking_numbers = set(ROAD_MARKING_QUESTIONS.get(test_number, []))
        already_processed = rules_numbers | road_marking_numbers
        
        test_id = f"TEST{test_number}"
        remaining = []
        
        for q_num in sorted(questions.keys()):
            # Skip if already processed (rules or road marking)
            if q_num in already_processed:
                continue
            
            q_data = questions[q_num]
            question_text = q_data["question"]
            
            # Categorize as signs or control
            category = categorize_question(question_text)
            correct = answers.get(q_num, "")
            
            question_data = {
                "test_id": test_id,
                "number": q_num,
                "question": question_text,
                "options": q_data["options"],
                "correct": correct,
                "image": "",
                "category": category,
            }
            remaining.append(question_data)
            all_remaining_questions.append(question_data)
            
            if category == "control":
                control_questions.append(question_data)
            else:
                signs_questions.append(question_data)
        
        print(f"Found {len(remaining)} remaining questions in {pdf_name}")
        print(f"  - Control: {sum(1 for q in remaining if q['category'] == 'control')}")
        print(f"  - Signs: {sum(1 for q in remaining if q['category'] == 'signs')}")
    
    print(f"\n{'='*60}")
    print(f"SUMMARY")
    print(f"{'='*60}")
    print(f"Total remaining questions: {len(all_remaining_questions)}")
    print(f"  - Control: {len(control_questions)}")
    print(f"  - Signs: {len(signs_questions)}")
    
    if all_remaining_questions:
        # Generate separate CSVs
        if control_questions:
            control_output = SOURCE_DIR / "remaining_control_questions.csv"
            generate_csv(control_questions, control_output)
            print(f"\nControl questions CSV: {control_output.name}")
        
        if signs_questions:
            signs_output = SOURCE_DIR / "remaining_signs_questions.csv"
            generate_csv(signs_questions, signs_output)
            print(f"Signs questions CSV: {signs_output.name}")
        
        # Combined CSV
        combined_output = SOURCE_DIR / "remaining_all_questions.csv"
        generate_csv(all_remaining_questions, combined_output)
        print(f"Combined CSV: {combined_output.name}")
    else:
        print("\nNo remaining questions found.")


if __name__ == "__main__":
    main()









