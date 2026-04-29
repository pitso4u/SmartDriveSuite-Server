"""
Extract data from SQL INSERT files and populate the manual_questions_template.csv
Matches questions with PDF source and answer files to ensure correct sequence and matching.
"""

import re
import csv
import json
from pathlib import Path
from typing import Dict, List
from difflib import SequenceMatcher

try:
    import pdfplumber
except ImportError:
    print("Warning: pdfplumber not available. Install with: pip install pdfplumber")
    pdfplumber = None


def parse_json_value(line: str):
    """Parse a JSON string value from a line, handling escaped characters."""
    line = line.strip()
    if line.startswith('"') and line.endswith(','):
        line = line[:-1]  # Remove trailing comma
    if line.startswith('"') and line.endswith('"'):
        line = line[1:-1]  # Remove quotes
    # Handle escaped characters
    line = line.replace('\\"', '"').replace('\\n', '\n').replace('\\\\', '\\')
    return line


def parse_sql_file(sql_file: Path, test_id: str):
    """Parse SQL file and extract question data."""
    questions = []
    
    content = sql_file.read_text(encoding='utf-8')
    
    # Split by 'await query(' to find each INSERT statement
    blocks = re.split(r'await query\s*\(', content)
    
    question_num = 1
    for block in blocks[1:]:  # Skip first empty block
        # Find the array section between [ and ]
        array_start = block.find('[')
        array_end = block.rfind(']')
        
        if array_start == -1 or array_end == -1:
            continue
        
        array_content = block[array_start:array_end+1]
        lines = array_content.split('\n')
        
        # Extract values from lines
        values = []
        for line in lines:
            line = line.strip()
            if not line or line == '[' or line == ']':
                continue
            if line in ['true', 'false', 'true,', 'false,']:
                values.append('true' if 'true' in line else 'false')
            elif line == 'null' or line == 'null,':
                values.append('')
            elif line.startswith('"'):
                # Extract string value
                value = parse_json_value(line)
                values.append(value)
            elif line.strip().isdigit() or (line.strip().startswith('"') and line.strip().endswith('"')):
                # Number or quoted number (correct_option)
                value = line.strip().strip('"').strip(',')
                values.append(value)
        
        # We expect: category, question_text, image_path, has_image, option1, option2, option3, correct_option
        if len(values) >= 8:
            category = values[0]
            question_text = values[1]
            image_path = values[2] if values[2] else ''
            has_image = values[3] == 'true'
            option1 = values[4]
            option2 = values[5]
            option3 = values[6]
            correct_option = values[7]
            
            # Map correct_option number to option letter
            option_map = {"1": "A", "2": "B", "3": "C"}
            correct_letter = option_map.get(correct_option, "A")
            
            # Only set image_path if has_image is true and image_path is not empty
            final_image_path = image_path if (has_image and image_path) else ''
            
            questions.append({
                'test_id': test_id,
                'question_number': question_num,
                'category': category,
                'question_text': question_text,
                'correct_option': correct_letter,
                'image_path': final_image_path,
                'option_a': option1,
                'option_b': option2,
                'option_c': option3,
                'notes': ''
            })
            
            question_num += 1
    
    return questions


def load_answers(answers_dir: Path, test_id: str) -> dict:
    """Load correct answers from answer CSV file."""
    # Map test_id to answer file name
    test_to_file = {
        "TEST1": "test1_answers.csv",
        "TEST2": "test2_answers.csv",
        "TEST3": "test3_answers.csv",
        "TEST4": "test4_answers.csv",
        "TEST5": "test5_answers.csv",
    }
    
    answer_file = answers_dir / test_to_file.get(test_id, "")
    answers = {}
    
    if answer_file.exists():
        with open(answer_file, 'r', encoding='utf-8') as f:
            reader = csv.reader(f)
            for row in reader:
                if len(row) >= 2 and row[0].strip().isdigit():
                    question_num = int(row[0].strip())
                    correct_answer = row[1].strip().upper()
                    if correct_answer in ['A', 'B', 'C']:
                        answers[question_num] = correct_answer
        print(f"  Loaded {len(answers)} answers from {answer_file.name}")
    else:
        print(f"  Warning: Answer file {answer_file.name} not found")
    
    return answers


def normalize_text(text: str) -> str:
    """Normalize text for comparison."""
    if not text:
        return ""
    # Remove extra spaces, lowercase for comparison
    text = re.sub(r'\s+', ' ', text.strip().lower())
    # Remove punctuation for better matching
    text = re.sub(r'[^\w\s]', '', text)
    return text


def text_similarity(text1: str, text2: str) -> float:
    """Calculate similarity between two texts."""
    norm1 = normalize_text(text1)
    norm2 = normalize_text(text2)
    if not norm1 or not norm2:
        return 0.0
    return SequenceMatcher(None, norm1, norm2).ratio()


def parse_pdf_questions(pdf_path: Path) -> Dict[int, Dict]:
    """Parse PDF to extract question numbers and text."""
    if not pdfplumber or not pdf_path.exists():
        return {}
    
    questions = {}
    QUESTION_RE = re.compile(r"^(?:\d+\s+)?(\d{1,3})\.\s*(.*)$", re.IGNORECASE)
    
    try:
        with pdfplumber.open(pdf_path) as pdf:
            for page in pdf.pages:
                text = page.extract_text() or ""
                for line in text.splitlines():
                    line = line.strip()
                    if not line:
                        continue
                    qmatch = QUESTION_RE.match(line)
                    if qmatch:
                        q_num = int(qmatch.group(1))
                        q_text = qmatch.group(2).strip()
                        if q_num not in questions:
                            questions[q_num] = {
                                'question_text': q_text,
                                'full_text': line
                            }
    except Exception as e:
        print(f"  Error parsing PDF {pdf_path.name}: {e}")
    
    return questions


def verify_sequence_and_answers(sql_questions: List[Dict], pdf_questions: Dict[int, Dict], answers: Dict[int, str], test_id: str) -> List[Dict]:
    """Verify question sequence and ensure answers match correctly."""
    # Use sequential numbering from SQL order (SQL files are already in correct order)
    for i, sql_q in enumerate(sql_questions, 1):
        sql_q['question_number'] = i
    
    # Verify answers exist for all questions
    missing_answers = []
    for q in sql_questions:
        q_num = q['question_number']
        if q_num not in answers:
            missing_answers.append(q_num)
    
    if missing_answers:
        print(f"  Warning: Missing answers for questions: {missing_answers}")
    
    # Check if PDF question count matches
    if pdf_questions:
        pdf_count = len(pdf_questions)
        sql_count = len(sql_questions)
        if pdf_count != sql_count:
            print(f"  Note: PDF has {pdf_count} questions, SQL has {sql_count} questions")
    
    return sql_questions


def create_template_csv(output_file: Path):
    """Create the template CSV from all SQL files, matching with PDFs and answers."""
    
    base_dir = Path(__file__).parent
    output_dir = base_dir / "output"
    answers_dir = base_dir / "answers"
    pdf_dir = base_dir
    
    # Map SQL files to test IDs and PDF files
    # Using PDF SQL files
    test_configs = [
        (output_dir / "test1_from_pdf_inserts.sql", "TEST1", "computer test 1 text.pdf"),
        (output_dir / "test2_from_pdf_inserts.sql", "TEST2", "comp test 2.pdf"),
        (output_dir / "test3_from_pdf_inserts.sql", "TEST3", "comp test 3.pdf"),
        (output_dir / "test4_from_pdf_inserts.sql", "TEST4", "comp test 4.pdf"),
        (output_dir / "test5_from_pdf_inserts.sql", "TEST5", None),  # Test 5 may not have PDF
    ]
    
    all_questions = []
    mismatches = []
    
    for sql_file, test_id, pdf_name in test_configs:
        if not sql_file.exists():
            print(f"Warning: {sql_file} not found")
            continue
        
        print(f"\nProcessing {test_id}...")
        print(f"  Parsing {sql_file.name}...")
        sql_questions = parse_sql_file(sql_file, test_id)
        print(f"  Found {len(sql_questions)} questions in SQL")
        
        # Parse PDF to get actual question numbers (for verification) - optional
        pdf_questions = {}
        if pdf_name:
            pdf_path = pdf_dir / pdf_name
            if pdf_path.exists() and pdfplumber:
                print(f"  Parsing PDF {pdf_name} for verification...")
                pdf_questions = parse_pdf_questions(pdf_path)
                print(f"  Found {len(pdf_questions)} questions in PDF")
            else:
                print(f"  Note: PDF {pdf_name} not found or pdfplumber unavailable - using SQL order")
        else:
            print(f"  Note: No PDF specified for {test_id} - using SQL order")
        
        # Load answers for this test
        answers = load_answers(answers_dir, test_id)
        
        # Verify sequence and match answers
        sql_questions = verify_sequence_and_answers(sql_questions, pdf_questions, answers, test_id)
        
        # Update correct answers
        for q in sql_questions:
            question_num = q['question_number']
            if question_num in answers:
                q['correct_option'] = answers[question_num]
            else:
                mismatches.append(f"{test_id} Q{question_num}: Answer not found")
                print(f"    Warning: No answer found for question {question_num}")
        
        all_questions.extend(sql_questions)
        print(f"  Processed {len(sql_questions)} questions for {test_id}")
    
    # Write CSV
    header = ['test_id', 'question_number', 'category', 'question_text', 'correct_option', 'image_path', 'option_a', 'option_b', 'option_c', 'notes']
    
    with open(output_file, 'w', encoding='utf-8', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(header)
        
        for q in all_questions:
            row = [
                q['test_id'],
                q['question_number'],
                q.get('category', ''),
                q['question_text'],
                q.get('correct_option', ''),
                q['image_path'],
                q['option_a'],
                q['option_b'],
                q['option_c'],
                q['notes']
            ]
            writer.writerow(row)
    
    print(f"\n{'='*60}")
    print(f"Created {output_file} with {len(all_questions)} questions total")
    if mismatches:
        print(f"\nWarnings ({len(mismatches)} mismatches):")
        for mismatch in mismatches[:10]:  # Show first 10
            print(f"  - {mismatch}")
        if len(mismatches) > 10:
            print(f"  ... and {len(mismatches) - 10} more")
    else:
        print("All questions matched with answers successfully!")
    print("="*60)


if __name__ == "__main__":
    base_dir = Path(__file__).parent
    template_file = base_dir / "answers" / "manual_questions_template.csv"
    
    print("=" * 60)
    print("Populating manual_questions_template.csv from SQL files")
    print("=" * 60)
    
    create_template_csv(template_file)
    
    print("\nDone!")

