import sys
import glob

try:
    import fitz
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "pymupdf"])
    import fitz

pdfs = glob.glob("*.pdf")
for pdf in pdfs:
    print(f"--- Processing {pdf} ---")
    doc = fitz.open(pdf)
    text = ""
    for page in doc:
        text += page.get_text()
    
    out_name = f"{pdf}.txt"
    with open(out_name, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"Extracted {len(text)} chars to {out_name}")
