"""
Attempt to restore legitimate double letters in words that were over-corrected.
This is a best-effort fix - re-extracting from PDFs is more reliable.
"""

import re
from pathlib import Path

# Common patterns where single letters should be double
# This handles common English words that lost their double letters
COMMON_FIXES = {
    # Words ending patterns
    'pas ': 'pass ',
    'pas.': 'pass.',
    'pas,': 'pass,',
    'al ': 'all ',
    'al.': 'all.',
    'al,': 'all,',
    'mas ': 'mass ',
    'mas.': 'mass.',
    'permited': 'permitted',
    'permisible': 'permissible',
    'stoped': 'stopped',
    'stoping': 'stopping',
    'vailable': 'available',
    'availble': 'available',
    'lowed': 'allowed',
    'permited': 'permitted',
    'cros': 'cross',
    'rosing': 'crossing',
    # Add more patterns as you find them
}

def restore_common_words(text: str) -> str:
    """Attempt to restore common words with double letters."""
    result = text
    # Apply simple string replacements
    for wrong, correct in COMMON_FIXES.items():
        # Case-insensitive replacement
        result = re.sub(re.escape(wrong), correct, result, flags=re.IGNORECASE)
    return result


def fix_sql_file(file_path: Path):
    """Fix SQL file by restoring common double letters."""
    print(f"Reading file: {file_path}")
    content = file_path.read_text(encoding='utf-8')
    
    # Fix strings within quotes
    def fix_string(match):
        string_content = match.group(1)
        fixed_content = restore_common_words(string_content)
        return f'"{fixed_content}"'
    
    pattern = r'"((?:[^"\\]|\\.)*)"'
    fixed_content = re.sub(pattern, fix_string, content)
    
    file_path.write_text(fixed_content, encoding='utf-8')
    print(f"Fixed file saved: {file_path}")


if __name__ == "__main__":
    print("=" * 60)
    print("Restoring Common Double Letters")
    print("NOTE: This is a best-effort fix.")
    print("For best results, re-extract from PDFs with updated script.")
    print("=" * 60)
    
    output_dir = Path(__file__).parent / "output"
    sql_files = [
        output_dir / "test1_from_pdf_inserts.sql",
        output_dir / "test4_from_pdf_inserts.sql",
    ]
    
    for sql_file in sql_files:
        if sql_file.exists():
            print(f"\n{'='*60}")
            fix_sql_file(sql_file)
        else:
            print(f"File not found: {sql_file}")

