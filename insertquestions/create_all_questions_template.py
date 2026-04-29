import csv
from pathlib import Path

from generate_insert_statements import parse_pdf

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_PATH = BASE_DIR / "answers" / "all_questions_template.csv"

TEST_PDFS = [
    ("TEST1", "computer test 1 text.pdf"),
    ("TEST2", "comp test 2.pdf"),
    ("TEST3", "comp test 5.pdf"),
    ("TEST4", "comp test 4.pdf"),
]


def build_rows():
    rows = []
    for test_id, pdf_name in TEST_PDFS:
        pdf_path = BASE_DIR / pdf_name
        data = parse_pdf(pdf_path)
        for question_number in sorted(data.keys()):
            entry = data[question_number]
            question_text = entry.get("question", "")
            options = entry.get("options", [])
            option_a = options[0] if len(options) > 0 else ""
            option_b = options[1] if len(options) > 1 else ""
            option_c = options[2] if len(options) > 2 else ""

            rows.append(
                [
                    test_id,
                    question_number,
                    question_text,
                    "",  # correct_option placeholder
                    "",  # image_path placeholder
                    option_a,
                    option_b,
                    option_c,
                    "",  # notes placeholder
                ]
            )
    return rows


def main():
    rows = build_rows()
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    with OUTPUT_PATH.open("w", newline="", encoding="utf-8") as csvfile:
        writer = csv.writer(csvfile)
        writer.writerow(
            [
                "test_id",
                "question_number",
                "question_text",
                "correct_option",
                "image_path",
                "option_a",
                "option_b",
                "option_c",
                "notes",
            ]
        )
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows to {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
