"""
Extract RULES questions from PDF files and export to CSV.
Uses manual list of question numbers to filter RULES questions.
"""

import csv
import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from collections import defaultdict

try:
    import pdfplumber
except ImportError:
    print("Please install pdfplumber:")
    print("pip install pdfplumber")
    exit(1)

# Configuration
SOURCE_DIR = Path(__file__).parent
IMAGES_DIR = SOURCE_DIR / "extracted_images"
ANSWERS_DIR = SOURCE_DIR / "answers"
# Output will be generated per test: rules_only_test2.csv, rules_only_test3.csv, etc.

# Rule keywords for filtering
RULE_KEYWORDS = [
    "rule", "road marking", "permissible", "permitted",
    "must", "should", "may not", "prohibited", "allowed",
    "shall", "shall not", "requirement", "legally", "duty",
    "restricted", "not allowed", "need to", "fitted",
    "public road", "overtaking", "minimum", "maximum",
    "except", "operate", "driver", "vehicle", "park",
    "stop", "brake", "lamp", "headlight", "parking",
    "following distance", "safe", "speed", "limit",
    "learner", "licence", "license", "documentation",
    "warn", "indicates", "reaction", "appropriate",
    "correct", "statement", "true", "correct reaction",
]

# PDF files to process (Test 1, 2, 3, 4, 5)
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

# Manual list of RULES question numbers for each test
RULES_QUESTION_NUMBERS = {
    1: [1, 3, 5, 7, 9, 12, 13, 16, 18, 19, 20, 21, 22, 23, 24, 25, 28, 31, 33, 34, 37, 38, 40, 45, 49, 50, 52, 53, 56, 57, 61, 66, 68],
    2: [1, 3, 5, 8, 10, 12, 15, 18, 20, 22, 23, 25, 27, 30, 33, 34, 35, 36, 39, 41, 43, 44, 46, 47, 49, 52],
    3: [1, 3, 6, 8, 11, 16, 17, 19, 20, 25, 28, 30, 33, 38, 42, 43, 45, 48, 51, 55, 57, 59, 61, 62, 64],
    4: [3, 5, 7, 8, 11, 12, 14, 16, 19, 21, 22, 27, 30, 32, 36, 37, 39, 42, 44, 45, 48, 49, 51, 53, 56, 60, 62, 63, 64],
    5: [2, 7, 10, 12, 14, 16, 18, 19, 23, 27, 28, 30, 32, 34, 36, 40, 42, 44, 46, 48, 50, 53, 54, 55, 57, 58, 59, 60, 62, 63],
}

# Manual list of RULES question numbers for each test
RULES_QUESTION_NUMBERS = {
    1: [1, 3, 5, 7, 9, 12, 13, 16, 18, 19, 20, 21, 22, 23, 24, 25, 28, 31, 33, 34, 37, 38, 40, 45, 49, 50, 52, 53, 56, 57, 61, 66, 68],
    2: [1, 3, 5, 8, 10, 12, 15, 18, 20, 22, 23, 25, 27, 30, 33, 34, 35, 36, 39, 41, 43, 44, 46, 47, 49, 52],
    3: [1, 3, 6, 8, 11, 16, 17, 19, 20, 25, 28, 30, 33, 38, 42, 43, 45, 48, 51, 55, 57, 59, 61, 62, 64],
    4: [3, 5, 7, 8, 11, 12, 14, 16, 19, 21, 22, 27, 30, 32, 36, 37, 39, 42, 44, 45, 48, 49, 51, 53, 56, 60, 62, 63, 64],
    5: [2, 7, 10, 12, 14, 16, 18, 19, 23, 27, 28, 30, 32, 34, 36, 40, 42, 44, 46, 48, 50, 53, 54, 55, 57, 58, 59, 60, 62, 63],
}

QUESTION_RE = re.compile(r"^(?:\d+\s+)?(\d{1,3})\.\s*(.*)$", re.IGNORECASE)
OPTION_RE = re.compile(r"^([A-D])\.?\s*(.*)$", re.IGNORECASE)

NOISE_STRINGS = {
    "Questions & Answers",
    "Road Signs",
    "Road Rules",
    "Vehicle Controls",
    "Test",
    "Question",
}


def remove_duplicate_chars(text: str) -> str:
    """
    Remove duplicate consecutive characters caused by PDF extraction issues.
    The PDF duplicates EVERY character, so:
    - "all" becomes "aallll" (a-a-l-l-l-l) -> should become "all" (a-l-l)
    - "mass" becomes "mmaassss" (m-m-a-a-s-s-s-s) -> should become "mass" (m-a-s-s)
    """
    if not text:
        return text
    
    result = text
    
    # Step 1: Repeatedly reduce sequences of 4+ identical chars by half
    prev_result = ""
    passes = 0
    while prev_result != result and passes < 5:
        prev_result = result
        # Reduce even-length sequences of 4+ by half
        result = re.sub(r'(.)\1{3,}', lambda m: m.group(1) * (len(m.group(0)) // 2) if len(m.group(0)) % 2 == 0 else m.group(0), result)
        passes += 1
    
    # Step 2: Handle pairs more carefully
    def fix_word(match):
        word = match.group(0)
        if len(word) < 2:
            return word
        
        # Count how many pairs we have
        pairs_count = len(re.findall(r'(.)\1', word))
        
        # If more than half the characters are in pairs, likely duplicated
        if pairs_count >= len(word) / 2:
            # Reduce all pairs to singles
            return re.sub(r'(.)\1', r'\1', word)
        
        return word
    
    # Apply word-level fixing
    result = re.sub(r'[a-zA-Z]+', fix_word, result)
    
    return result


def normalize_text(text: str) -> str:
    """Clean and normalize text."""
    if not text:
        return ""
    # Remove duplicate characters first (PDF extraction issue)
    cleaned = remove_duplicate_chars(text)
    # Remove special characters but keep basic punctuation
    cleaned = re.sub(r'\s+', ' ', cleaned.strip())
    return cleaned


def load_answers(test_number: int) -> Dict[int, str]:
    """Load correct answers from CSV file."""
    answers = {}
    answer_file = ANSWER_FILES.get(test_number)
    
    if not answer_file or not answer_file.exists():
        print(f"Warning: Answer file not found: {answer_file}")
        return answers
    
    try:
        with open(answer_file, 'r', encoding='utf-8') as f:
            reader = csv.reader(f)
            for row in reader:
                if len(row) >= 2 and row[0].strip().isdigit():
                    q_num = int(row[0].strip())
                    answer = row[1].strip().upper()
                    if answer:
                        answers[q_num] = answer
    except Exception as e:
        print(f"Error loading answers from {answer_file}: {e}")
    
    return answers


def find_slide_images(test_number: int) -> Dict[int, List[str]]:
    """
    Find images for each slide in a test.
    Returns dict mapping slide_number -> list of image paths.
    """
    images_by_slide = defaultdict(list)
    
    # Pattern: CompEditDone Class Test X_slide_Y_img_Z.ext
    pattern = re.compile(
        rf'CompEditDone Class Test {test_number}_slide_(\d+)_img_(\d+)\.(jpg|png|jpeg|gif)',
        re.IGNORECASE
    )
    
    for image_file in IMAGES_DIR.glob(f"CompEditDone Class Test {test_number}_slide_*_img_*.*"):
        match = pattern.match(image_file.name)
        if match:
            slide_num = int(match.group(1))
            img_num = int(match.group(2))
            
            # Convert to relative path
            relative_path = f"extracted_images/{image_file.name}"
            images_by_slide[slide_num].append((img_num, relative_path))
    
    # Sort images by img_num for each slide
    for slide_num in images_by_slide:
        images_by_slide[slide_num].sort(key=lambda x: x[0])
        images_by_slide[slide_num] = [path for _, path in images_by_slide[slide_num]]
    
    return dict(images_by_slide)


def is_road_marking_image(image_path: str) -> bool:
    """
    Check if an image is likely a road marking.
    This is a simple heuristic - you may need to refine this.
    """
    # Check if image path contains marking-related keywords
    path_lower = image_path.lower()
    marking_keywords = ["mark", "line", "sign"]
    
    # For now, we'll check the question text instead
    # This function can be enhanced with image analysis if needed
    return False


def is_rule_question(question_text: str, has_road_marking_image: bool = False, has_image: bool = False) -> bool:
    """
    Returns True if the question is a RULES question.
    Uses exclusion-based approach: include everything EXCEPT clear signs/controls.
    """
    q = question_text.lower()
    
    # EXCLUDE: Clear controls questions (most specific exclusion first)
    controls_keywords = ["control no", "control is", "control number", 
                        "gear lever", "clutch pedal", "parking brake",
                        "what is the purpose of", "following control",
                        "when control", "control 9", "control 6", "control 4",
                        "control 5", "control 7", "control 8", "control 10",
                        "control 11", "accelerator", "brake pedal"]
    is_controls_question = any(control_kw in q for control_kw in controls_keywords)
    
    if is_controls_question:
        return False
    
    # INCLUDE: All questions with NO image (except controls and signs which are excluded)
    if not has_image:
        # Still exclude signs questions even without images (unless they're about road markings)
        signs_keywords = ["this sign", "this type of sign", "sign shows", "sign indicates", 
                         "sign means", "sign stands for", "sign warns", "sign informs",
                         "temporary sign", "what does this sign", "sign below", "sign above",
                         "the sign", "a sign", "signs", "sign is", "sign tells", "sign advises"]
        is_signs_question = any(sign_kw in q for sign_kw in signs_keywords)
        if is_signs_question:
            # Only exclude if it's not about road markings
            if "road marking" not in q and not ("marking" in q and "road" in q):
                return False
        # Include everything else without images
        return True
    
    # EXCLUDE: ALL sign-related questions (regardless of images)
    # Only exception: if it explicitly mentions "road marking"
    signs_keywords = ["this sign", "this type of sign", "sign shows", "sign indicates", 
                     "sign means", "sign stands for", "sign warns", "sign informs",
                     "temporary sign", "what does this sign", "sign below", "sign above",
                     "the sign", "a sign", "signs", "sign is", "sign tells", "sign advises"]
    is_signs_question = any(sign_kw in q for sign_kw in signs_keywords)
    
    # If it mentions "sign" but is about "road marking", include it
    if is_signs_question:
        # Only include if it explicitly mentions "road marking"
        if "road marking" in q or ("marking" in q and "road" in q):
            # This is a road marking question, include it
            pass  # Continue to road marking check below
        else:
            # Exclude all sign questions that are not about road markings
            return False
    
    # INCLUDE: Questions about road markings (always rules)
    if "road marking" in q or ("marking" in q and "road" in q):
        return True
    
    # INCLUDE: Questions with images that are road markings
    if has_road_marking_image:
        return True
    
    # EXCLUDE: Questions with images that mention "sign" (unless they're road markings, already handled above)
    if has_image and is_signs_question:
        return False
    
    # INCLUDE: Questions with images that don't mention "sign" (likely road markings or other rules)
    if has_image and not is_signs_question:
        return True
    
    # Default: include everything else (questions without images, already handled above)
    return True


def extract_text_from_pdf(pdf_path: Path) -> List[Dict]:
    """
    Extract text from PDF, skipping first and last pages.
    Returns a list of page dictionaries with 'page_num' and 'text_lines'.
    """
    pages_data = []
    try:
        with pdfplumber.open(str(pdf_path)) as pdf:
            total_pages = len(pdf.pages)
            
            # Skip first page (index 0) and last page (index total_pages - 1)
            for page_idx, page in enumerate(pdf.pages, 1):
                if page_idx == 1 or page_idx == total_pages:
                    continue  # Skip first and last page
                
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
    """
    Parse questions from PDF pages.
    Each page contains: question text (top, may include (i), (ii), (iii)) and options A, B, C (below).
    Returns a dictionary mapping question numbers to question data.
    """
    questions = {}
    
    for page_data in pages_data:
        lines = page_data['text_lines']
        if not lines:
            continue
        
        # Find question number (usually at the start, can be "1.", "1 ", or just number)
        question_num = None
        question_start_idx = None
        qmatch = None
        
        for i, line in enumerate(lines):
            # Try different patterns for question number
            qmatch = QUESTION_RE.match(line)
            if not qmatch:
                # Try matching just number at start
                num_match = re.match(r'^(\d{1,3})\.?\s*(.*)$', line)
                if num_match:
                    question_num = int(num_match.group(1))
                    question_start_idx = i
                    # Create a simple match object-like structure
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
        
        # Collect question text (everything until we hit options A, B, C)
        question_text_parts = []
        options = {}
        option_order = []
        
        # Start from the question line
        i = question_start_idx
        if qmatch and qmatch.group(2):
            question_text = qmatch.group(2).strip()
            if question_text:
                question_text_parts.append(question_text)
        i += 1
        
        # Simple approach: collect all text, then separate question from options
        # Look for lines starting with A., B., C. to identify options
        all_text_lines = []
        for j in range(i, len(lines)):
            line = lines[j].strip()
            if line:
                all_text_lines.append(line)
        
        # Find where options start (look for A., B., C. patterns)
        options_start_idx = None
        for j, line in enumerate(all_text_lines):
            # Check if line starts with A., B., or C. followed by text
            option_match = re.match(r'^([A-C])\.\s+(.{5,})', line, re.IGNORECASE)
            if option_match:
                # Make sure it's not part of question text (like "A. 66 m" in question)
                # If we've collected some question text and this looks like an option, mark it
                if len(question_text_parts) > 0 or j > 2:
                    # Check previous line to see if question ended
                    if j > 0:
                        prev_line = all_text_lines[j-1] if j > 0 else ""
                        # If previous line ends with punctuation, likely start of options
                        if prev_line.endswith('?') or prev_line.endswith('.') or prev_line.endswith('…'):
                            options_start_idx = j
                            break
                    else:
                        options_start_idx = j
                        break
        
        # If we found options start, separate question and options
        if options_start_idx is not None:
            # Question text is everything before options
            for j in range(options_start_idx):
                question_text_parts.append(all_text_lines[j])
            
            # Options start from options_start_idx
            j = options_start_idx
            while j < len(all_text_lines):
                line = all_text_lines[j]
                
                # Check if this is an option label (A., B., C. at start)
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
                    # Continue current option
                    last_label = option_order[-1]
                    options[last_label] += " " + line
                
                j += 1
        else:
            # No clear options found - try to extract options from the text
            # Look for patterns like "A. text B. text C. text" in the lines
            full_text = " ".join(all_text_lines)
            
            # Try to find options embedded in text (A. ... B. ... C. ...)
            # Look for pattern: A. text B. text C. text
            option_pattern = r'\b([A-C])\.\s*([^A-C]*?)(?=\s+[A-C]\.|$)'
            matches = list(re.finditer(option_pattern, full_text, re.IGNORECASE))
            
            found_options = {}
            option_positions = []
            
            for match in matches:
                label = match.group(1).upper()
                option_text = match.group(2).strip()
                if label in ['A', 'B', 'C'] and len(option_text) > 3:  # Must have some text
                    if label not in found_options:
                        found_options[label] = option_text
                        option_positions.append((match.start(), match.end(), label))
            
            # If we found at least 2 options, extract them
            if len(found_options) >= 2:
                # Find where first option starts
                first_option_start = min(pos[0] for pos in option_positions)
                
                # Question text is everything before first option
                question_text_only = full_text[:first_option_start].strip()
                # Clean up question text - remove any stray option markers
                question_text_only = re.sub(r'\s+[A-C]\.\s*$', '', question_text_only).strip()
                
                if question_text_only:
                    question_text_parts = [question_text_only]
                
                # Store options in order
                option_order = sorted(found_options.keys())
                options = found_options
            else:
                # No options found, treat everything as question text
                question_text_parts.extend(all_text_lines)
        
        # Normalize and store
        question_text = normalize_text(" ".join(question_text_parts))
        
        # If options are still embedded in question text, try to extract them
        if not options and question_text:
            # Find all positions where A., B., or C. appear (with or without spaces, single or double dots)
            # Look for: A. or A.. (with optional space before)
            option_markers = []
            for label in ['A', 'B', 'C']:
                # Find all occurrences of label followed by dot(s)
                for match in re.finditer(rf'{label}\.\.?', question_text, re.IGNORECASE):
                    option_markers.append((label.upper(), match.start(), match.end()))
            
            # Sort by position
            option_markers.sort(key=lambda x: x[1])
            
            # Filter to get A, B, C in order (take first occurrence of each)
            seen = set()
            filtered_markers = []
            for label, start, end in option_markers:
                if label not in seen:
                    filtered_markers.append((label, start, end))
                    seen.add(label)
                    if len(filtered_markers) >= 3:
                        break
            
            # Ensure they're in A, B, C order
            if len(filtered_markers) >= 2:
                labels = [m[0] for m in filtered_markers]
                if 'A' in labels and 'B' in labels:
                    # Reorder to A, B, C
                    ordered_markers = []
                    for target_label in ['A', 'B', 'C']:
                        for marker in filtered_markers:
                            if marker[0] == target_label:
                                ordered_markers.append(marker)
                                break
                    
                    if len(ordered_markers) >= 2:
                        # Extract question text (everything before first option)
                        first_option_start = ordered_markers[0][1]
                        question_text_only = question_text[:first_option_start].strip()
                        question_text_only = re.sub(r'\s+[A-C]\.\.?\s*$', '', question_text_only).strip()
                        
                        # Extract options
                        for i, (label, start, end) in enumerate(ordered_markers):
                            # Get text from after the dot(s) to the next option (or end)
                            if i < len(ordered_markers) - 1:
                                option_text = question_text[end:ordered_markers[i+1][1]].strip()
                            else:
                                option_text = question_text[end:].strip()
                            
                            # Remove any trailing option markers
                            option_text = re.sub(r'\s+[A-C]\.\.?\s*$', '', option_text).strip()
                            
                            if len(option_text) > 2:  # Must have some text
                                options[label] = option_text
                                if label not in option_order:
                                    option_order.append(label)
                        
                        question_text = question_text_only
        
        ordered_opts = []
        for label in ['A', 'B', 'C']:
            if label in options:
                ordered_opts.append(normalize_text(options[label]))
            else:
                # If option is missing, add empty string
                ordered_opts.append("")
        
        # Accept question if we have question text
        # The manual list will filter which ones to include
        if question_text:
            questions[question_num] = {
                "question": question_text,
                "options": ordered_opts[:3] if len(ordered_opts) >= 3 else (ordered_opts + [""] * (3 - len(ordered_opts)))[:3],
            }
    
    return questions


def parse_questions(lines: List[str]) -> Dict[int, Dict]:
    """
    Parse questions and options from text lines.
    Returns a dictionary mapping question numbers to question data.
    """
    questions = {}
    current_number = None
    current_text = []
    current_options = {}
    option_order = []
    
    def flush():
        nonlocal current_number, current_text, current_options, option_order
        if current_number is None:
            return
        
        question_text = normalize_text(" ".join(current_text))
        seen = set()
        ordered_opts = []
        
        for label in option_order:
            value = normalize_text(current_options.get(label, ""))
            if value and value not in seen:
                seen.add(value)
                ordered_opts.append(value)
        
        if question_text and len(ordered_opts) >= 3:
            questions[current_number] = {
                "question": question_text,
                "options": ordered_opts[:3],  # Limit to 3 options
            }
        
        current_number = None
        current_text = []
        current_options = {}
        option_order = []
    
    for raw_line in lines:
        line = raw_line.strip()
        if not line or line in NOISE_STRINGS:
            continue
        
        # Check if line is just a number
        if line.isdigit() or line.replace("/", "").isdigit():
            continue
        
        # Match question number
        qmatch = QUESTION_RE.match(line)
        if qmatch:
            flush()
            current_number = int(qmatch.group(1))
            question_part = qmatch.group(2).strip()
            if question_part:
                current_text.append(question_part)
            continue
        
        # Match option with A-D label
        omatch = OPTION_RE.match(line)
        if omatch and current_number is not None:
            label = omatch.group(1).upper()
            option_text = omatch.group(2).strip()
            if label not in option_order:
                option_order.append(label)
                current_options[label] = option_text
            else:
                # Append to existing option if it continues
                current_options[label] += " " + option_text
            continue
        
        # Continue question text or option text
        if current_number is not None:
            # Check if this line looks like a new question
            potential_question = QUESTION_RE.match(line)
            if potential_question:
                flush()
                current_number = int(potential_question.group(1))
                question_part = potential_question.group(2).strip()
                if question_part:
                    current_text.append(question_part)
                continue
            
            if option_order:
                # We already have options
                if len(option_order) < 3:
                    # Still collecting options
                    last_label = option_order[-1]
                    last_option_text = current_options.get(last_label, "")
                    if len(last_option_text) < 50 and not line[0].isupper():
                        # Likely continuation
                        current_options[last_label] += " " + line
                    else:
                        # New option
                        next_label = chr(ord("A") + len(option_order))
                        option_order.append(next_label)
                        current_options[next_label] = line
                else:
                    # Already have 3 options, append to last one
                    last_label = option_order[-1]
                    current_options[last_label] += " " + line
            else:
                # No options yet
                if len(current_text) > 0:
                    option_order.append("A")
                    current_options["A"] = line
                else:
                    # Still building question text
                    current_text.append(line)
    
    flush()
    return questions


def generate_rules_csv(rules_questions: List[Dict], output_file: Path):
    """Generate CSV file with RULES questions."""
    if not rules_questions:
        print(f"No RULES questions to write to {output_file}")
        return
    
    with open(output_file, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        
        # CSV HEADER
        writer.writerow([
            "test_id", "question_number", "category",
            "question_text", "correct_option", "image_path",
            "option_a", "option_b", "option_c", "notes"
        ])
        
        for q in rules_questions:
            # Get image path (use first image if multiple)
            image_path = ""
            if q.get("images"):
                image_path = q["images"][0]
            
            writer.writerow([
                q["test_id"],
                q["number"],
                "rules",
                q["question"],
                q["correct"],
                image_path,
                q["options"][0] if len(q["options"]) > 0 else "",
                q["options"][1] if len(q["options"]) > 1 else "",
                q["options"][2] if len(q["options"]) > 2 else "",
                ""
            ])
    
    print(f"  CSV generated: {output_file} ({len(rules_questions)} questions)")


def main():
    """Main function to extract RULES questions from PDF files using manual list."""
    print("=" * 60)
    print("RULES Questions Extraction Tool")
    print("Reading from PDF files")
    print("=" * 60)
    
    all_rules_questions = []
    total_rules = 0
    
    # Process each PDF file
    for pdf_name, test_number in PDF_FILES:
        print(f"\nProcessing: {pdf_name} (Test {test_number})")
        print("-" * 60)
        
        pdf_path = SOURCE_DIR / pdf_name
        if not pdf_path.exists():
            print(f"Warning: File not found: {pdf_path}")
            continue
        
        # Load answers
        answers = load_answers(test_number)
        print(f"Loaded {len(answers)} answers")
        
        # Extract text from PDF (skips first and last pages)
        pages_data = extract_text_from_pdf(pdf_path)
        print(f"Extracted {len(pages_data)} pages from PDF (skipped first and last)")
        
        # Parse questions from pages
        questions = parse_questions_from_pages(pages_data)
        print(f"Parsed {len(questions)} questions")
        
        # Process each question using manual list
        test_id = f"TEST{test_number}"
        rules_questions = []
        
        # Get the list of RULES question numbers for this test
        rules_numbers = set(RULES_QUESTION_NUMBERS.get(test_number, []))
        print(f"Looking for {len(rules_numbers)} RULES questions: {sorted(rules_numbers)}")
        
        # Find images (we'll use empty list for now, can be enhanced later)
        slide_images = {}
        
        # Report which questions are missing from parsing
        missing_questions = rules_numbers - set(questions.keys())
        if missing_questions:
            print(f"  Warning: {len(missing_questions)} questions not found in parsed data: {sorted(missing_questions)}")
        
        for q_num in sorted(questions.keys()):
            # Only include questions that are in the manual list
            if q_num not in rules_numbers:
                continue
            
            q_data = questions[q_num]
            
            # Get slide number (question 1 = slide 2, question 2 = slide 3, etc.)
            slide_num = q_num + 1
            
            # Get images for this slide (empty for now)
            images = slide_images.get(slide_num, [])
            
            # Get correct answer
            correct = answers.get(q_num, "")
            
            question_data = {
                "test_id": test_id,
                "number": q_num,
                "question": q_data["question"],
                "options": q_data["options"],
                "correct": correct,
                "images": images,
            }
            rules_questions.append(question_data)
            all_rules_questions.append(question_data)
        
        print(f"Found {len(rules_questions)} RULES questions in {pdf_name}")
        
        # Generate CSV for this test
        if rules_questions:
            output_file = SOURCE_DIR / f"rules_only_test{test_number}.csv"
            generate_rules_csv(rules_questions, output_file)
            total_rules += len(rules_questions)
    
    # Generate combined CSV
    if all_rules_questions:
        combined_output = SOURCE_DIR / "rules_only_all_tests.csv"
        generate_rules_csv(all_rules_questions, combined_output)
        print(f"\n{'='*60}")
        print(f"Extraction complete!")
        print(f"Total RULES questions found: {total_rules}")
        print(f"Individual test files: rules_only_test1.csv, rules_only_test2.csv, etc.")
        print(f"Combined file: {combined_output.name}")
        print(f"{'='*60}")
    else:
        print("\nNo RULES questions found.")


if __name__ == "__main__":
    main()

