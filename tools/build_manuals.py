# /// script
# requires-python = ">=3.12"
# dependencies = ["reportlab>=4", "fonttools>=4"]
# ///
"""Regenerate the fictional manuals with a locally installed Noto Sans SC font."""

import json
import os
import tempfile
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as PDFont
from reportlab.pdfgen.canvas import Canvas

root = Path(__file__).resolve().parents[1]
pages = json.loads((root / "src/manuals.json").read_text(encoding="utf-8"))
out = root / "public/manual"
out.mkdir(parents=True, exist_ok=True)
font = TTFont(os.getenv("NOTO_SC", "C:/Windows/Fonts/NotoSansSC-VF.ttf"))
with tempfile.TemporaryDirectory() as folder:
    fp = Path(folder) / "regular.ttf"
    instantiateVariableFont(font, {"wght": 460}, inplace=True)
    font.save(fp)
    pdfmetrics.registerFont(PDFont("SC", str(fp)))


def line(x, y, text, size=12, color="#16222a", face="SC"):
    pdf.setFillColor(HexColor(color))
    pdf.setFont(face, size)
    pdf.drawString(x, 800 - y, text)


def para(y, text):
    row = ""
    for ch in text:
        if pdfmetrics.stringWidth(row + ch, "SC", 15) > 471:
            line(56, y, row, 15)
            y += 28
            row = ""
        row += ch
    if row:
        line(56, y, row, 15)


for doc in dict.fromkeys(p["doc"] for p in pages):
    group = [p for p in pages if p["doc"] == doc]
    pdf = Canvas(str(out / (doc + ".pdf")), pagesize=(600, 800), invariant=1)
    pdf.setTitle(group[0]["name"] + " v" + group[0]["version"])
    pdf.setAuthor("GearTrace / Fictional training data")
    for p in group:
        pdf.setFillColor(HexColor("#15212b"))
        pdf.rect(0, 716, 600, 84, stroke=0, fill=1)
        pdf.setFillColor(HexColor("#f9ac26"))
        pdf.rect(40, 744, 6, 28, stroke=0, fill=1)
        line(58, 48, "GEARTRACE", 17, "#ffffff", "Helvetica-Bold")
        line(305, 47, p["name"] + "   /   v" + p["version"], 12, "#ffffff")
        line(
            40,
            130,
            "LT–240   /   " + p["code"] + "    •    " + str(p["page"]).zfill(2),
            12,
            "#936016",
            "Helvetica-Bold",
        )
        line(40, 181, p["title"], 26)
        line(
            40,
            222,
            "历史版本 · 仅供复核" if doc == "old" else "受控文件  /  模拟生产线  /  技术资料",
            11,
            "#67747c",
        )
        pdf.setFillColor(HexColor("#f0f3f5"))
        pdf.roundRect(40, 800 - 407, 520, 156, 5, stroke=0, fill=1)
        line(56, 281, "01    记录与判据", 12, "#56646d")
        para(315, p["text"])
        line(56, 463, "02    补充说明", 12, "#56646d")
        para(500, p["note"])
        pdf.setStrokeColor(HexColor("#c6cfd4"))
        pdf.line(40, 202, 560, 202)
        line(40, 631, "资料索引", 12, "#67747c")
        line(40, 665, p["tags"], 13)
        pdf.line(40, 84, 560, 84)
        line(40, 748, "模拟资料，仅用于软件演示，不作为实际维修依据。", 11, "#67747c")
        line(492, 749, f"{p['page']:02}  /  {len(group):02}", 12, "#4d585e", "Helvetica-Bold")
        pdf.showPage()
    pdf.save()
