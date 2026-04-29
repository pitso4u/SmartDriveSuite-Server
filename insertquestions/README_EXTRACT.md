# Question Extraction Tool

This tool extracts questions, options, and images from PDF and PowerPoint files and generates INSERT statements for the questions database.

## Installation

1. Install Python dependencies:
```bash
pip install -r requirements_extract.txt
```

**Note for Windows users:** `pdf2image` requires Poppler. You can:
- Download Poppler from: https://github.com/oschwartz10612/poppler-windows/releases/
- Extract it and add the `bin` folder to your PATH, OR
- Set the `POPPLER_PATH` environment variable to the `bin` folder

## Usage

1. Update the `SOURCE_DIR` path in `extract_questions_with_images.py` if your files are in a different location.

2. Run the script:
```bash
python extract_questions_with_images.py
```

## Output

- **SQL Files**: Generated INSERT statements will be saved in the `output/` directory
- **Images**: Extracted images will be saved in the `extracted_images/` directory

## Category Detection (Signs, Rules, Controls)

The script automatically detects the category for each question based on keywords:

- **Signs**: Detects questions about traffic signs, road signs, sign meanings
- **Rules**: Detects questions about road rules, what's permissible, prohibited, etc.
- **Controls**: Detects questions about vehicle controls, pedals, brakes, gear levers, etc.

### Manual Category Override

If you want to force a specific category for an entire file, edit the `FILE_CATEGORY_OVERRIDE` dictionary in the script:

```python
FILE_CATEGORY_OVERRIDE = {
    "comp test 1.pdf": "signs",  # Force all questions in this file to be "signs"
    "Computer Class Test 1.pptm": "controls",  # Force all to be "controls"
}
```

### Including Category in INSERT Statements

- By default, the script includes the `category` field in INSERT statements
- If your table doesn't have a `category` column, set `INCLUDE_CATEGORY = False` in the `main()` function
- The script will show a category distribution summary after processing each file

## Important Notes

1. **Correct Answers**: The script currently uses "1" as a placeholder for correct answers. You'll need to manually update these or provide a CSV file with answers.

2. **Image Mapping**: Images are extracted but may not be automatically associated with the correct questions. You may need to manually review and update the `image_url` field in the generated INSERT statements.

3. **Question Parsing**: The script uses regex patterns to identify questions and options. If your files have a different format, you may need to adjust the patterns in the script.

4. **Category Accuracy**: Auto-detection is based on keywords. Review the generated categories and adjust manually if needed.

## File Structure

- `extract_questions_with_images.py` - Main extraction script
- `requirements_extract.txt` - Python dependencies
- `output/` - Generated SQL INSERT statements
- `extracted_images/` - Extracted images from PDFs and PowerPoint files

## Troubleshooting

- If PDF image extraction fails, ensure Poppler is installed and accessible
- If PowerPoint extraction fails, ensure the file is not corrupted and `python-pptx` is installed
- If questions are not parsed correctly, check the format of your source files and adjust the regex patterns

