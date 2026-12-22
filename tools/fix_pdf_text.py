"""修正 Chrome 輸出 PDF 的文字層：把部首碼位（⼤⽤⼯）換回一般漢字（大用工）。

Chrome 用微軟正黑體輸出 PDF 時，部分字會對應到康熙部首碼位。畫面看起來一樣，
但搜尋、複製或履歷系統解析時找不到「大學」「工具」。重新產生履歷 PDF 後要跑一次。

用法：python tools/fix_pdf_text.py <輸入.pdf> <輸出.pdf>（需要 pymupdf）
"""
import re
import sys
import unicodedata

import pymupdf

# 部首補充區沒有 NFKC 對應，要自己列。遇到沒列的字會報錯，不會默默略過。
SUPPLEMENT = {0x2EA0: "民", 0x2EC4: "西", 0x2ED1: "長", 0x2ED8: "青", 0x2EE9: "黃"}


def fix_code(m: re.Match) -> bytes:
    n = int(m[1], 16)
    if not 0x2E80 <= n <= 0x2FDF:
        return m[0]
    char = SUPPLEMENT.get(n) or unicodedata.normalize("NFKC", chr(n))
    if ord(char) == n:
        raise SystemExit(f"沒有對應字：U+{n:04X} {chr(n)}，請補進 SUPPLEMENT")
    return b"<%04X>" % ord(char)


def fix_line(line: bytes) -> bytes:
    # bfchar: <glyph> <unicode>；bfrange: <from> <to> <unicode>。只改最後一欄。
    return re.sub(rb"<([0-9A-Fa-f]{4})>(?=\s*$)", fix_code, line) if line.count(b"<") >= 2 else line


def main(src: str, dst: str) -> None:
    doc = pymupdf.open(src)
    maps = set()
    for xref in range(1, doc.xref_length()):
        kind, value = doc.xref_get_key(xref, "ToUnicode")
        if kind == "xref":
            maps.add(int(value.split()[0]))
    changed = 0
    for xref in maps:
        old = doc.xref_stream(xref)
        new = b"\n".join(fix_line(x) for x in old.split(b"\n"))
        if new != old:
            changed += sum(a != b for a, b in zip(old.split(b"\n"), new.split(b"\n")))
            doc.update_stream(xref, new)
    doc.save(dst, deflate=True)
    print(f"修正 {changed} 個字的對應")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
