"""
List all missing RULES questions and questions with incomplete options.
"""

import csv
from pathlib import Path

SOURCE_DIR = Path(__file__).parent
CSV_FILE = SOURCE_DIR / "rules_only_all_tests.csv"

# Manual list of RULES question numbers for each test
RULES_QUESTION_NUMBERS = {
    1: [1, 3, 5, 7, 9, 12, 13, 16, 18, 19, 20, 21, 22, 23, 24, 25, 28, 31, 33, 34, 37, 38, 40, 45, 49, 50, 52, 53, 56, 57, 61, 66, 68],
    2: [1, 3, 5, 8, 10, 12, 15, 18, 20, 22, 23, 25, 27, 30, 33, 34, 35, 36, 39, 41, 43, 44, 46, 47, 49, 52],
    3: [1, 3, 6, 8, 11, 16, 17, 19, 20, 25, 28, 30, 33, 38, 42, 43, 45, 48, 51, 55, 57, 59, 61, 62, 64],
    4: [3, 5, 7, 8, 11, 12, 14, 16, 19, 21, 22, 27, 30, 32, 36, 37, 39, 42, 44, 45, 48, 49, 51, 53, 56, 60, 62, 63, 64],
    5: [2, 7, 10, 12, 14, 16, 18, 19, 23, 27, 28, 30, 32, 34, 36, 40, 42, 44, 46, 48, 50, 53, 54, 55, 57, 58, 59, 60, 62, 63],
}

def main():
    print("=" * 80)
    print("MISSING RULES QUESTIONS REPORT")
    print("=" * 80)
    
    # Read CSV
    questions_in_csv = {}
    questions_with_missing_options = []
    
    if CSV_FILE.exists():
        with open(CSV_FILE, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                test_id = row['test_id']
                q_num = int(row['question_number'])
                option_a = row.get('option_a', '').strip()
                option_b = row.get('option_b', '').strip()
                option_c = row.get('option_c', '').strip()
                
                # Check if options are missing
                if not option_a or not option_b or not option_c:
                    questions_with_missing_options.append({
                        'test_id': test_id,
                        'question_number': q_num,
                        'question_text': row.get('question_text', '')[:100] + '...' if len(row.get('question_text', '')) > 100 else row.get('question_text', ''),
                        'missing': []
                    })
                    if not option_a:
                        questions_with_missing_options[-1]['missing'].append('A')
                    if not option_b:
                        questions_with_missing_options[-1]['missing'].append('B')
                    if not option_c:
                        questions_with_missing_options[-1]['missing'].append('C')
                
                # Track which questions are in CSV
                if test_id not in questions_in_csv:
                    questions_in_csv[test_id] = set()
                questions_in_csv[test_id].add(q_num)
    else:
        print(f"CSV file not found: {CSV_FILE}")
        return
    
    # Find completely missing questions
    completely_missing = []
    for test_num in [1, 2, 3, 4, 5]:
        test_id = f"TEST{test_num}"
        expected = set(RULES_QUESTION_NUMBERS[test_num])
        found = questions_in_csv.get(test_id, set())
        missing = expected - found
        
        for q_num in sorted(missing):
            completely_missing.append({
                'test_id': test_id,
                'question_number': q_num
            })
    
    # Print report
    print(f"\n1. COMPLETELY MISSING QUESTIONS (Not in CSV): {len(completely_missing)}")
    print("-" * 80)
    if completely_missing:
        for item in completely_missing:
            print(f"   {item['test_id']} Q{item['question_number']}")
    else:
        print("   None - All questions are in CSV!")
    
    print(f"\n2. QUESTIONS WITH MISSING OPTIONS: {len(questions_with_missing_options)}")
    print("-" * 80)
    if questions_with_missing_options:
        for item in questions_with_missing_options:
            missing_str = ', '.join(item['missing'])
            print(f"   {item['test_id']} Q{item['question_number']}: Missing options {missing_str}")
            print(f"      Question: {item['question_text'][:80]}...")
    else:
        print("   None - All questions have complete options!")
    
    print(f"\n3. SUMMARY")
    print("-" * 80)
    print(f"   Total expected: {sum(len(nums) for nums in RULES_QUESTION_NUMBERS.values())}")
    print(f"   In CSV: {sum(len(nums) for nums in questions_in_csv.values())}")
    print(f"   Completely missing: {len(completely_missing)}")
    print(f"   Missing options: {len(questions_with_missing_options)}")
    print(f"   Ready to import: {sum(len(nums) for nums in questions_in_csv.values()) - len(questions_with_missing_options)}")
    print("=" * 80)
    
    # Generate detailed list for manual entry
    print(f"\n4. DETAILED LIST FOR MANUAL ENTRY")
    print("=" * 80)
    print("\nQuestions with missing options (need manual fix):")
    print("-" * 80)
    for item in questions_with_missing_options:
        print(f"\n{item['test_id']} Q{item['question_number']}:")
        print(f"  Missing: {', '.join(item['missing'])}")
        print(f"  Question: {item['question_text']}")
    
    if completely_missing:
        print(f"\n\nCompletely missing questions (need to add manually):")
        print("-" * 80)
        for item in completely_missing:
            print(f"  {item['test_id']} Q{item['question_number']}")

if __name__ == "__main__":
    main()









