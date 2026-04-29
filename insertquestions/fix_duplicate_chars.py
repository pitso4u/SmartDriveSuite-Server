"""
Fix duplicate characters in SQL INSERT statements.
This script removes duplicate consecutive characters caused by PDF extraction issues.
"""

import re
from pathlib import Path

def remove_duplicate_chars(text: str) -> str:
    """
    Remove duplicate consecutive characters caused by PDF extraction.
    The PDF duplicates EVERY character, so:
    - "all" becomes "aallll" (a-a-l-l-l-l) -> should become "all" (a-l-l)
    - "mass" becomes "mmaassss" (m-m-a-a-s-s-s-s) -> should become "mass" (m-a-s-s)
    - "pass" becomes "ppaassss" (p-p-a-a-s-s-s-s) -> should become "pass" (p-a-s-s)
    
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
    # Check if we have alternating pairs pattern (like "aabbcc")
    
    def fix_word(match):
        word = match.group(0)
        if len(word) < 2:
            return word
        
        # Count how many pairs we have
        # If the word appears to be completely duplicated (even length, many pairs), fix it
        pairs_count = len(re.findall(r'(.)\1', word))
        
        # If more than half the characters are in pairs, likely duplicated
        if pairs_count >= len(word) / 2:
            # Reduce all pairs to singles
            return re.sub(r'(.)\1', r'\1', word)
        
        return word
    
    # Apply word-level fixing
    result = re.sub(r'[a-zA-Z]+', fix_word, result)
    
    return result


def fix_sql_file(file_path: Path):
    """Fix duplicate characters in SQL file."""
    print(f"Reading file: {file_path}")
    content = file_path.read_text(encoding='utf-8')
    
    # Find all quoted strings in the SQL file
    # Pattern matches: "any text here" including escaped quotes
    def fix_string(match):
        # Get the full match (including quotes)
        full_match = match.group(0)
        # Get just the content inside quotes
        string_content = match.group(1)
        # Fix duplicate characters
        fixed_content = remove_duplicate_chars(string_content)
        # Return the fixed string with quotes
        return f'"{fixed_content}"'
    
    # Match strings within double quotes, handling escaped quotes
    # This regex matches: "content" where content can include escaped quotes \"
    pattern = r'"((?:[^"\\]|\\.)*)"'
    
    fixed_content = re.sub(pattern, fix_string, content)
    
    # Write back
    file_path.write_text(fixed_content, encoding='utf-8')
    print(f"Fixed file saved: {file_path}")
    print(f"Fixed duplicate characters in {len(re.findall(pattern, content))} strings")


if __name__ == "__main__":
    # Fix all test files
    output_dir = Path(__file__).parent / "output"
    sql_files = [
        output_dir / "test1_from_pdf_inserts.sql",
        output_dir / "test4_from_pdf_inserts.sql",
        output_dir / "test2_from_pdf_inserts.sql",
        output_dir / "test3_from_pdf_inserts.sql",
    ]
    
    for sql_file in sql_files:
        if sql_file.exists():
            print(f"\n{'='*60}")
            fix_sql_file(sql_file)
        else:
            print(f"File not found: {sql_file}")

