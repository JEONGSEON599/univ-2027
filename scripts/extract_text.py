import sys, pathlib, pdfplumber
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2]); out.mkdir(exist_ok=True)
for pdf in sorted(src.glob("*.pdf")):
    parts = []
    with pdfplumber.open(pdf) as d:
        for i, p in enumerate(d.pages, 1):
            parts.append(f"\n===== PAGE {i} =====\n" + (p.extract_text() or ""))
    t = "".join(parts)
    (out / (pdf.stem + ".txt")).write_text(t, encoding="utf-8")
    hangul = sum('가' <= c <= '힣' for c in t)
    print(pdf.stem, len(t), "hangul:", hangul)
