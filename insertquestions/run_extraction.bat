@echo off
echo Installing required packages...
pip install -r requirements_extract.txt

echo.
echo Running extraction script...
python extract_questions_with_images.py

echo.
echo Done! Check the output/ directory for generated SQL files.
pause

