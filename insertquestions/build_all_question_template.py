from pathlib import Path
from generate_insert_statements import parse_pdf

def main() -> None:
    base = Path(__file__).parent
    answers_dir = base / "answers"
    answers_dir.mkdir(exist_ok=True)

    tests = [
        ("TEST1", "computer test 1 text.pdf"),
        ("TEST2", "comp test 2.pdf"),
        ("TEST3", "comp test 3.pdf"),
        ("TEST4", "comp test 4.pdf"),
    ]

    header = "test_id,question_number,question_text,correct_option,image_path,option_a,option_b,option_c,notes"
    rows = [header]

    for test_id, pdf_name in tests:
        data = parse_pdf(base / pdf_name)
        for number in sorted(data.keys()):
            question = data[number]["question"].replace('"', '""')
            row = f"{test_id},{number},\"{question}\",,,,,,"
            rows.append(row)

    target = answers_dir / "manual_questions_template.csv"
    target.write_text("\n".join(rows), encoding="utf-8")
    print(f"Wrote {target} with {len(rows) - 1} questions")

if __name__ == "__main__":
    main()
