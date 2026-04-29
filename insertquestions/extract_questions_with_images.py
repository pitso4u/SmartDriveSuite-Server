"""
Extract questions, options, and images from PDFs and PowerPoint files
and generate INSERT statements for the questions database.
"""

import os
import re
import json
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import shutil

try:
    import pdfplumber
    from pdf2image import convert_from_path
    from PIL import Image
except ImportError:
    print("Please install required packages:")
    print("pip install pdfplumber pdf2image pillow")
    exit(1)

try:
    from pptx import Presentation
except ImportError:
    print("Please install python-pptx:")
    print("pip install python-pptx")
    exit(1)


# Configuration
SOURCE_DIR = Path(__file__).parent  # Use the same directory as the script
OUTPUT_DIR = Path(__file__).parent / "output"
IMAGES_DIR = Path(__file__).parent / "extracted_images"

# Table mapping based on test number
TABLE_MAPPING = {
    1: "learners_questions_test1",
    2: "learners_questions_test2",
    3: "learners_questions_test3",
    4: "learners_questions_test4",
    5: "learners_questions_test5",  # Assuming test 5 exists
}

# File patterns
PDF_FILES = [
    "CompEdit test1.pdf",
    "CompEdit test2.pdf",
    "CompEdit test3.pdf",
    "CompEdit test4.pdf",
    "CompEdit test5.pdf",
]

PPTX_FILES = [
    "CompEditDone Class Test 1.pptx",
    "CompEditDone Class Test 2.pptx",
    "CompEditDone Class Test 3.pptx",
    "CompEditDone Class Test 4.pptx",
    "CompEditDone Class Test 5.pptx",
]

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

# Category detection keywords
CATEGORY_KEYWORDS = {
    "signs": ["sign", "traffic sign", "road sign", "sign means", "sign indicates"],
    "rules": ["rule","road marking", "permissible", "permitted", "must", "should", "may not", "prohibited", "allowed"],
    "controls": ["control", "pedal", "brake", "clutch", "gear", "lever", "steering", "indicator", "headlight"],
}

# Manual category mapping per file (override auto-detection if needed)
FILE_CATEGORY_OVERRIDE = {
    # "comp test 1.pdf": "signs",  # Uncomment and set if you want to force a category
    # "Computer Class Test 1.pptm": "controls",
}


def ensure_directories():
    """Create output directories if they don't exist."""
    OUTPUT_DIR.mkdir(exist_ok=True)
    IMAGES_DIR.mkdir(exist_ok=True)


def remove_duplicate_chars(text: str) -> str:
    """
    Remove duplicate consecutive characters caused by PDF extraction issues.
    The PDF duplicates EVERY character, so:
    - "all" becomes "aallll" (a-a-l-l-l-l) -> should become "all" (a-l-l)
    - "mass" becomes "mmaassss" (m-m-a-a-s-s-s-s) -> should become "mass" (m-a-s-s)
    
    Strategy: 
    1. Reduce sequences of 4+ identical chars by half (these are clearly from duplication)
    2. Repeat until no more 4+ sequences remain
    3. Then handle pairs more conservatively - only if the word appears fully duplicated
    """
    if not text:
        return text
    
    result = text
    
    # Step 1: Repeatedly reduce sequences of 4+ identical chars by half
    # This handles: "llll" -> "ll", "ssss" -> "ss", etc.
    prev_result = ""
    passes = 0
    while prev_result != result and passes < 5:
        prev_result = result
        # Reduce even-length sequences of 4+ by half
        result = re.sub(r'(.)\1{3,}', lambda m: m.group(1) * (len(m.group(0)) // 2) if len(m.group(0)) % 2 == 0 else m.group(0), result)
        passes += 1
    
    # Step 2: Handle pairs more carefully
    # We'll reduce pairs only if the pattern suggests the whole word was duplicated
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


def detect_category(question_text: str, default: str = "rules") -> str:
    """
    Detect question category based on keywords in the question text.
    Returns 'signs', 'rules', or 'controls'.
    """
    question_lower = question_text.lower()
    
    # Count matches for each category
    scores = {"signs": 0, "rules": 0, "controls": 0}
    
    for category, keywords in CATEGORY_KEYWORDS.items():
        for keyword in keywords:
            if keyword in question_lower:
                scores[category] += 1
    
    # Return category with highest score, or default if tie
    max_score = max(scores.values())
    if max_score == 0:
        return default
    
    # Get category with highest score
    for category, score in scores.items():
        if score == max_score:
            return category
    
    return default


def extract_images_from_pdf(pdf_path: Path, output_dir: Path) -> Dict[int, str]:
    """
    Extract images from PDF pages.
    Returns a dictionary mapping page numbers to image paths.
    """
    images = {}
    try:
        # Convert PDF pages to images
        pages = convert_from_path(str(pdf_path), dpi=200)
        pdf_name = pdf_path.stem
        
        for i, page in enumerate(pages, 1):
            image_path = output_dir / f"{pdf_name}_page_{i}.png"
            page.save(image_path, "PNG")
            images[i] = str(image_path)
    except Exception as e:
        print(f"Warning: Could not extract images from PDF {pdf_path.name}: {e}")
    
    return images


def extract_text_from_pdf(pdf_path: Path) -> List[str]:
    """Extract text from PDF."""
    lines = []
    try:
        with pdfplumber.open(pdf_path) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    lines.extend(text.splitlines())
    except Exception as e:
        print(f"Error extracting text from PDF {pdf_path.name}: {e}")
    
    return lines


def extract_from_pptx(pptx_path: Path, output_dir: Path) -> Tuple[List[str], Dict[int, str]]:
    """
    Extract text and images from PowerPoint file.
    Returns (text_lines, images_dict).
    """
    lines = []
    images = {}
    
    try:
        prs = Presentation(str(pptx_path))
        pptx_name = pptx_path.stem
        image_counter = 0
        
        total_slides = len(prs.slides)
        for slide_num, slide in enumerate(prs.slides, 1):
            # Skip first and last slides
            if slide_num == 1 or slide_num == total_slides:
                continue
            
            # Extract text from shapes
            for shape in slide.shapes:
                # Try to extract text from paragraphs first (more granular)
                if hasattr(shape, "text_frame") and shape.text_frame:
                    for paragraph in shape.text_frame.paragraphs:
                        para_text = paragraph.text.strip()
                        if para_text:
                            # Split by newlines to get individual lines
                            para_lines = para_text.split('\n')
                            for line in para_lines:
                                line = line.strip()
                                if line:
                                    lines.append(line)
                # Fallback to shape.text if text_frame doesn't work
                elif hasattr(shape, "text") and shape.text:
                    text = shape.text.strip()
                    if text:
                        # Split by newlines to get individual lines
                        text_lines = text.split('\n')
                        for line in text_lines:
                            line = line.strip()
                            if line:
                                lines.append(line)
                
                # Extract images
                if hasattr(shape, "image"):
                    try:
                        image = shape.image
                        image_bytes = image.blob
                        image_ext = image.ext
                        image_counter += 1
                        image_path = output_dir / f"{pptx_name}_slide_{slide_num}_img_{image_counter}.{image_ext}"
                        
                        with open(image_path, 'wb') as f:
                            f.write(image_bytes)
                        
                        images[f"slide_{slide_num}_img_{image_counter}"] = str(image_path)
                    except Exception as e:
                        print(f"Warning: Could not extract image from slide {slide_num}: {e}")
    except Exception as e:
        print(f"Error extracting from PowerPoint {pptx_path.name}: {e}")
    
    return lines, images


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
            # Check if this line looks like a new question (starts with number followed by period)
            # This helps us stop collecting options when we hit the next question
            potential_question = QUESTION_RE.match(line)
            if potential_question:
                # This is actually a new question, flush current and start new
                flush()
                current_number = int(potential_question.group(1))
                question_part = potential_question.group(2).strip()
                if question_part:
                    current_text.append(question_part)
                continue
            
            if option_order:
                # We already have options
                if len(option_order) < 3:
                    # Still collecting options - check if this is a new option or continuation
                    # If the last option is short (< 50 chars), this might be continuation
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
                # No options yet - if we have question text, treat this as first option
                if len(current_text) > 0:
                    option_order.append("A")
                    current_options["A"] = line
                else:
                    # Still building question text
                    current_text.append(line)
    
    flush()
    return questions


def build_insert_statement(
    table: str,
    question_text: str,
    options: List[str],
    image_path: Optional[str] = None,
    correct_option: str = "1",  # Default, should be provided
    category: Optional[str] = None,  # 'signs', 'rules', or 'controls'
    include_category: bool = True  # Whether to include category in INSERT
) -> str:
    """
    Build an INSERT statement for a question.
    If category is None, it will be auto-detected from question text.
    """
    has_image = "true" if image_path else "false"
    image_value = json.dumps(image_path) if image_path else "null"
    
    # Auto-detect category if not provided
    if category is None:
        category = detect_category(question_text)
    
    if len(options) < 3:
        # Pad with empty options if needed
        while len(options) < 3:
            options.append("")
    
    # Build INSERT statement with or without category
    if include_category:
        template = (
            "await query(\n"
            "  `INSERT INTO {table} (category, question_text, image_url, has_image, option1, option2, option3, correct_option) "
            "VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,\n"
            "  [\n"
            "    {category},\n"
            "    {question},\n"
            "    {image_url},\n"
            "    {has_image},\n"
            "    {option1},\n"
            "    {option2},\n"
            "    {option3},\n"
            "    {correct}\n"
            "  ]\n"
            ");"
        )
        
        return template.format(
            table=table,
            category=json.dumps(category),
            question=json.dumps(question_text, ensure_ascii=False),
            image_url=image_value,
            has_image=has_image,
            option1=json.dumps(options[0], ensure_ascii=False),
            option2=json.dumps(options[1], ensure_ascii=False),
            option3=json.dumps(options[2], ensure_ascii=False),
            correct=json.dumps(correct_option),
        )
    else:
        # Original template without category (for test tables that don't have category field)
        template = (
            "await query(\n"
            "  `INSERT INTO {table} (question_text, image_url, has_image, option1, option2, option3, correct_option) "
            "VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,\n"
            "  [\n"
            "    {question},\n"
            "    {image_url},\n"
            "    {has_image},\n"
            "    {option1},\n"
            "    {option2},\n"
            "    {option3},\n"
            "    {correct}\n"
            "  ]\n"
            ");"
        )
        
        return template.format(
            table=table,
            question=json.dumps(question_text, ensure_ascii=False),
            image_url=image_value,
            has_image=has_image,
            option1=json.dumps(options[0], ensure_ascii=False),
            option2=json.dumps(options[1], ensure_ascii=False),
            option3=json.dumps(options[2], ensure_ascii=False),
            correct=json.dumps(correct_option),
        )


def process_pdf(pdf_path: Path, test_number: int, include_category: bool = True):
    """Process a PDF file and generate INSERT statements."""
    print(f"\nProcessing PDF: {pdf_path.name}")
    
    if not pdf_path.exists():
        print(f"Error: File not found: {pdf_path}")
        return
    
    # Check for manual category override
    file_category = FILE_CATEGORY_OVERRIDE.get(pdf_path.name)
    if file_category:
        print(f"Using manual category override: {file_category}")
    
    # Extract text
    lines = extract_text_from_pdf(pdf_path)
    
    # Extract images
    images = extract_images_from_pdf(pdf_path, IMAGES_DIR)
    
    # Parse questions
    questions = parse_questions(lines)
    
    if not questions:
        print(f"Warning: No questions found in {pdf_path.name}")
        return
    
    # Generate INSERT statements
    table = TABLE_MAPPING.get(test_number, f"learners_questions_test{test_number}")
    statements = []
    category_counts = {"signs": 0, "rules": 0, "controls": 0}
    
    for q_num in sorted(questions.keys()):
        q_data = questions[q_num]
        # Try to find associated image (you may need to manually map these)
        image_path = images.get(q_num)  # Simple mapping: question number = page number
        
        # Determine category
        category = file_category if file_category else None
        
        statement = build_insert_statement(
            table=table,
            question_text=q_data["question"],
            options=q_data["options"],
            image_path=image_path,
            correct_option="1",  # TODO: You'll need to provide correct answers
            category=category,
            include_category=include_category
        )
        statements.append(statement)
        
        # Track category distribution
        detected_cat = detect_category(q_data["question"])
        category_counts[detected_cat] += 1
    
    # Write output
    output_file = OUTPUT_DIR / f"test{test_number}_from_pdf_inserts.sql"
    output_file.write_text("\n\n".join(statements), encoding="utf-8")
    print(f"Generated {output_file} with {len(statements)} INSERT statements")
    print(f"Extracted {len(images)} images to {IMAGES_DIR}")
    print(f"Category distribution: {category_counts}")


def process_pptx(pptx_path: Path, test_number: int, include_category: bool = True):
    """Process a PowerPoint file and generate INSERT statements."""
    print(f"\nProcessing PowerPoint: {pptx_path.name}")
    
    if not pptx_path.exists():
        print(f"Error: File not found: {pptx_path}")
        return
    
    # Check for manual category override
    file_category = FILE_CATEGORY_OVERRIDE.get(pptx_path.name)
    if file_category:
        print(f"Using manual category override: {file_category}")
    
    # Extract text and images
    lines, images = extract_from_pptx(pptx_path, IMAGES_DIR)
    
    # Parse questions
    questions = parse_questions(lines)
    
    if not questions:
        print(f"Warning: No questions found in {pptx_path.name}")
        return
    
    # Generate INSERT statements
    table = TABLE_MAPPING.get(test_number, f"learners_questions_test{test_number}")
    statements = []
    category_counts = {"signs": 0, "rules": 0, "controls": 0}
    
    for q_num in sorted(questions.keys()):
        q_data = questions[q_num]
        # For PowerPoint, images are keyed by slide/image identifiers
        # You may need to manually associate images with questions
        image_path = None  # TODO: Map images to questions
        
        # Determine category
        category = file_category if file_category else None
        
        statement = build_insert_statement(
            table=table,
            question_text=q_data["question"],
            options=q_data["options"],
            image_path=image_path,
            correct_option="1",  # TODO: You'll need to provide correct answers
            category=category,
            include_category=include_category
        )
        statements.append(statement)
        
        # Track category distribution
        detected_cat = detect_category(q_data["question"])
        category_counts[detected_cat] += 1
    
    # Write output
    output_file = OUTPUT_DIR / f"test{test_number}_from_pptx_inserts.sql"
    output_file.write_text("\n\n".join(statements), encoding="utf-8")
    print(f"Generated {output_file} with {len(statements)} INSERT statements")
    print(f"Extracted {len(images)} images to {IMAGES_DIR}")
    print(f"Category distribution: {category_counts}")


def main():
    """Main function to process all files."""
    ensure_directories()
    
    print("=" * 60)
    print("Question Extraction Tool")
    print("=" * 60)
    print("\nCategory Detection:")
    print("- Questions are automatically categorized as 'signs', 'rules', or 'controls'")
    print("- You can override per file using FILE_CATEGORY_OVERRIDE in the script")
    print("- Set include_category=False if your table doesn't have a category column")
    print("=" * 60)
    
    # Set this to False if your test tables don't have a category column
    INCLUDE_CATEGORY = True
    
    # Process PDFs
    for i, pdf_name in enumerate(PDF_FILES, 1):
        pdf_path = SOURCE_DIR / pdf_name
        if pdf_path.exists():
            process_pdf(pdf_path, i, include_category=INCLUDE_CATEGORY)
        else:
            print(f"Warning: PDF not found: {pdf_path}")
    
    # Process PowerPoint files
    # Map PowerPoint files to test numbers based on their names
    pptx_mapping = {
        "CompEditDone Class Test 1.pptx": 1,
        "CompEditDone Class Test 2.pptx": 2,
        "CompEditDone Class Test 3.pptx": 3,
        "CompEditDone Class Test 4.pptx": 4,
        "CompEditDone Class Test 5.pptx": 5,
    }
    
    for pptx_name, test_num in pptx_mapping.items():
        pptx_path = SOURCE_DIR / pptx_name
        if pptx_path.exists():
            process_pptx(pptx_path, test_num, include_category=INCLUDE_CATEGORY)
        else:
            print(f"Warning: PowerPoint file not found: {pptx_path}")
    
    print("\n" + "=" * 60)
    print("Extraction complete!")
    print(f"Output files: {OUTPUT_DIR}")
    print(f"Extracted images: {IMAGES_DIR}")
    print("\nNote: You may need to:")
    print("1. Manually associate images with questions")
    print("2. Provide correct answer options")
    print("3. Review and adjust the generated INSERT statements")
    print("4. Verify category assignments (signs/rules/controls)")
    print("\nTo override category for a specific file, edit FILE_CATEGORY_OVERRIDE in the script")
    print("=" * 60)


if __name__ == "__main__":
    main()

