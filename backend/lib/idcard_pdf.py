"""Builds multi-page A4 PDFs of standard CR80 school ID cards (reportlab).

Layout: A4 portrait, 6mm outer margin, 3mm gap between cards.
- Landscape cards (85.6 x 53.98 mm): 2 x 5 = 10 per page
- Portrait cards (53.98 x 85.6 mm): 3 x 3 = 9 per page

Photos/logo/signature arrive as data URLs (decoded here) or remote URLs (fetched
by the caller and passed as raw bytes in the `photos` map, keyed by URL).
"""

import base64
import io
import math

from PIL import Image as PILImage
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

GOLD = HexColor("#D97706")
INK = HexColor("#0F172A")
MUTED = HexColor("#475569")
LINE = HexColor("#E2E8F0")
BADGE_BG = HexColor("#EFF6FF")
BADGE_LINE = HexColor("#BFDBFE")
FOOTER_BG = HexColor("#F8FAFC")

CARD_L_W, CARD_L_H = 85.6 * mm, 53.98 * mm  # CR80 landscape
CARD_P_W, CARD_P_H = 53.98 * mm, 85.6 * mm  # CR80 portrait
MARGIN = 6 * mm
GAP = 3 * mm


def _decode(source: str | bytes | None) -> bytes | None:
    if not source:
        return None
    if isinstance(source, bytes):
        return source
    if source.startswith("data:"):
        try:
            return base64.b64decode(source.partition(",")[2])
        except Exception:
            return None
    return None


def _fill_reader(src: bytes, box_w: float, box_h: float) -> ImageReader | None:
    """Centre-crop to the box aspect so photos and logos never distort."""
    try:
        img = PILImage.open(io.BytesIO(src)).convert("RGB")
        target = box_w / box_h
        w, h = img.size
        if w / h > target:
            nw = max(1, int(h * target))
            img = img.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = max(1, int(w / target))
            img = img.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
        img.thumbnail((600, 600))
        out = io.BytesIO()
        img.save(out, "JPEG", quality=88)
        return ImageReader(io.BytesIO(out.getvalue()))
    except Exception:
        return None


def _fit_reader(src: bytes, max_w: float, max_h: float) -> tuple[ImageReader, float, float] | None:
    """Scale down to fit while keeping the aspect (principal signature)."""
    try:
        img = PILImage.open(io.BytesIO(src)).convert("RGB")
        w, h = img.size
        scale = min(max_w / w, max_h / h)
        out = io.BytesIO()
        img.save(out, "JPEG", quality=88)
        return ImageReader(io.BytesIO(out.getvalue())), w * scale, h * scale
    except Exception:
        return None


def _fmt_dob(iso: str) -> str:
    parts = iso.split("-")
    return "/".join(reversed(parts)) if len(parts) == 3 else iso


def _fit_text(c: canvas.Canvas, text: str, font: str, size: float, max_w: float) -> str:
    text = text or ""
    if c.stringWidth(text, font, size) <= max_w:
        return text
    while text and c.stringWidth(text + "…", font, size) > max_w:
        text = text[:-1]
    return text + "…" if text else "…"


def _barcode(c: canvas.Canvas, seed: str, x: float, y: float, h: float, max_w: float) -> None:
    source = (seed or "rc").strip() or "rc"
    c.setFillColor(INK)
    cx = x
    for i in range(30):
        bw = (((ord(source[i % len(source)]) + i * 13) % 3) + 1) * 0.55 * mm
        if cx + bw > x + max_w:
            break
        c.rect(cx, y, bw, h, stroke=0, fill=1)
        cx += bw + 0.7 * mm


def _page_furniture(c: canvas.Canvas, school, page_no: int, pages: int) -> None:
    c.setFont("Helvetica", 6.5)
    c.setFillColor(MUTED)
    c.drawString(
        MARGIN,
        A4[1] - 4.2 * mm,
        _fit_text(c, f"{school.name} — Student ID Cards", "Helvetica", 6.5, 110 * mm),
    )
    c.drawRightString(A4[0] - MARGIN, A4[1] - 4.2 * mm, "RC Creations")
    c.drawRightString(A4[0] - MARGIN, 3.2 * mm, f"Page {page_no} of {pages}")


def _logo(c: canvas.Canvas, school, cx: float, cy: float, r: float) -> None:
    raw = _decode(school.logo)
    reader = _fill_reader(raw, 2 * r, 2 * r) if raw else None
    if reader:
        c.setFillColor(white)
        c.circle(cx, cy, r + 0.5 * mm, stroke=0, fill=1)
        c.drawImage(reader, cx - r, cy - r, 2 * r, 2 * r, mask="auto")
    else:
        c.setFillColor(GOLD)
        c.circle(cx, cy, r, stroke=0, fill=1)
    c.setStrokeColor(white)
    c.setLineWidth(0.6)
    c.circle(cx, cy, r + 0.4 * mm, stroke=1, fill=0)


def _photo(c, photo: bytes | None, student_name: str, x: float, y: float, w: float, h: float, accent) -> None:
    reader = _fill_reader(photo, w, h) if photo else None
    if reader:
        c.drawImage(reader, x, y, w, h)
    else:
        c.setFillColor(BADGE_BG)
        c.rect(x, y, w, h, stroke=0, fill=1)
        parts = [p for p in (student_name or "?").split() if p][:2]
        c.setFont("Helvetica-Bold", 13)
        c.setFillColor(accent)
        c.drawCentredString(x + w / 2, y + h / 2 - 4.5, "".join(p[0] for p in parts).upper() or "?")
    c.setStrokeColor(accent)
    c.setLineWidth(0.5)
    c.rect(x, y, w, h, stroke=1, fill=0)


def _signature_block(c, school, x_right: float, y_base: float, max_w: float, max_h: float) -> None:
    """Signature image (or a signing line) with the principal's name beneath it."""
    sig = _decode(school.principal_signature)
    if sig:
        fitted = _fit_reader(sig, max_w, max_h)
        if fitted:
            reader, sw, sh = fitted
            c.drawImage(reader, x_right - sw, y_base + 2.2 * mm, sw, sh, mask="auto")
        else:
            sig = None
    if not sig:
        c.setStrokeColor(HexColor("#94A3B8"))
        c.setLineWidth(0.4)
        c.line(x_right - max_w, y_base + max_h, x_right, y_base + max_h)
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 4.5)
    c.drawRightString(x_right, y_base, _fit_text(c, school.principal_name or "Principal", "Helvetica-Bold", 4.5, max_w))
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 3.5)
    c.drawRightString(x_right, y_base - 1.6 * mm, "PRINCIPAL")


def _draw_landscape(c, school, student, accent, photo: bytes | None, x, y, w, h) -> None:
    header_h, footer_h = 13.5, 12
    c.setFillColor(white)
    c.rect(x, y, w, h, stroke=0, fill=1)

    # header strip + gold security line
    c.setFillColor(accent)
    c.rect(x, y + h - header_h * mm, w, header_h * mm, stroke=0, fill=1)
    c.setFillColor(GOLD)
    c.rect(x, y + h - header_h * mm - 0.8 * mm, w, 0.8 * mm, stroke=0, fill=1)
    _logo(c, school, x + 7.5 * mm, y + h - header_h / 2 * mm, 4.5 * mm)
    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 8)
    c.drawString(x + 14 * mm, y + h - 6.0 * mm, _fit_text(c, school.name.upper(), "Helvetica-Bold", 8, w - 18 * mm))
    c.setFillAlpha(0.75)
    c.setFont("Helvetica", 5)
    c.drawString(x + 14 * mm, y + h - 10.6 * mm, _fit_text(c, school.address, "Helvetica", 5, w - 18 * mm))
    c.setFillAlpha(1)

    # body: photo left, details right
    _photo(c, photo, student.name, x + 3.5 * mm, y + 16 * mm, 15 * mm, 19 * mm, accent)
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(x + 21.5 * mm, y + 31 * mm, _fit_text(c, student.name, "Helvetica-Bold", 9, w - 25 * mm))
    badge_w = 20 * mm
    c.setFillColor(BADGE_BG)
    c.setStrokeColor(BADGE_LINE)
    c.setLineWidth(0.4)
    c.roundRect(x + 21.5 * mm, y + 24.6 * mm, badge_w, 4.6 * mm, 1.2 * mm, stroke=1, fill=1)
    c.setFillColor(accent)
    c.setFont("Helvetica-Bold", 6)
    c.drawCentredString(
        x + 21.5 * mm + badge_w / 2,
        y + 26.2 * mm,
        _fit_text(c, f"Class {student.class_name}", "Helvetica-Bold", 6, badge_w - 2 * mm),
    )
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 4.8)
    c.drawString(x + 21.5 * mm, y + 20.8 * mm, "ROLL NO")
    c.drawString(x + 50 * mm, y + 20.8 * mm, "DATE OF BIRTH")
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 7)
    c.drawString(x + 21.5 * mm, y + 17.2 * mm, _fit_text(c, student.roll_no, "Helvetica-Bold", 7, 26 * mm))
    c.drawString(x + 50 * mm, y + 17.2 * mm, _fit_text(c, _fmt_dob(student.dob), "Helvetica-Bold", 7, 30 * mm))

    # footer: barcode left, signature right
    c.setFillColor(FOOTER_BG)
    c.rect(x, y, w, footer_h * mm, stroke=0, fill=1)
    c.setStrokeColor(LINE)
    c.setLineWidth(0.5)
    c.line(x, y + footer_h * mm, x + w, y + footer_h * mm)
    _barcode(c, student.name + student.roll_no, x + 3.5 * mm, y + 2.2 * mm, 6 * mm, 34 * mm)
    _signature_block(c, school, x + w - 3 * mm, y + 2.4 * mm, 24 * mm, 6.4 * mm)


def _draw_portrait(c, school, student, accent, photo: bytes | None, x, y, w, h) -> None:
    header_h, footer_h = 18, 13
    c.setFillColor(white)
    c.rect(x, y, w, h, stroke=0, fill=1)

    # header strip + gold security line
    c.setFillColor(accent)
    c.rect(x, y + h - header_h * mm, w, header_h * mm, stroke=0, fill=1)
    c.setFillColor(GOLD)
    c.rect(x, y + h - header_h * mm - 0.8 * mm, w, 0.8 * mm, stroke=0, fill=1)
    _logo(c, school, x + w / 2, y + h - 8 * mm, 4.5 * mm)
    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 7.5)
    c.drawCentredString(x + w / 2, y + h - 14.8 * mm, _fit_text(c, school.name.upper(), "Helvetica-Bold", 7.5, w - 6 * mm))
    c.setFillAlpha(0.75)
    c.setFont("Helvetica", 4.8)
    c.drawCentredString(x + w / 2, y + h - 17.2 * mm, _fit_text(c, school.address, "Helvetica", 4.8, w - 6 * mm))
    c.setFillAlpha(1)

    # body: centred photo and details
    _photo(c, photo, student.name, x + (w - 22 * mm) / 2, y + 39 * mm, 22 * mm, 27 * mm, accent)
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 10)
    c.drawCentredString(x + w / 2, y + 35 * mm, _fit_text(c, student.name, "Helvetica-Bold", 10, w - 8 * mm))
    badge_w = 34 * mm
    c.setFillColor(BADGE_BG)
    c.setStrokeColor(BADGE_LINE)
    c.setLineWidth(0.4)
    c.roundRect(x + (w - badge_w) / 2, y + 28.2 * mm, badge_w, 5 * mm, 1.4 * mm, stroke=1, fill=1)
    c.setFillColor(accent)
    c.setFont("Helvetica-Bold", 6.5)
    c.drawCentredString(
        x + w / 2, y + 29.9 * mm, _fit_text(c, f"Class {student.class_name}", "Helvetica-Bold", 6.5, badge_w - 2 * mm)
    )
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 4.8)
    c.drawCentredString(x + 14.5 * mm, y + 22.6 * mm, "ROLL NO")
    c.drawCentredString(x + 39.5 * mm, y + 22.6 * mm, "DATE OF BIRTH")
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 7)
    c.drawCentredString(x + 14.5 * mm, y + 18.6 * mm, _fit_text(c, student.roll_no, "Helvetica-Bold", 7, 20 * mm))
    c.drawCentredString(x + 39.5 * mm, y + 18.6 * mm, _fit_text(c, _fmt_dob(student.dob), "Helvetica-Bold", 7, 20 * mm))

    # footer: barcode left, signature right
    c.setFillColor(FOOTER_BG)
    c.rect(x, y, w, footer_h * mm, stroke=0, fill=1)
    c.setStrokeColor(LINE)
    c.setLineWidth(0.5)
    c.line(x, y + footer_h * mm, x + w, y + footer_h * mm)
    _barcode(c, student.name + student.roll_no, x + 3 * mm, y + 3.2 * mm, 6 * mm, 24 * mm)
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 3.8)
    c.drawString(x + 3 * mm, y + 1.2 * mm, "STUDENT ID CARD")
    _signature_block(c, school, x + w - 3 * mm, y + 2.6 * mm, 22 * mm, 7 * mm)


def build_cards_pdf(school, students: list, photos: dict[str, bytes] | None = None) -> bytes:
    """Returns PDF bytes: `students` laid out on A4 sheets at standard CR80 size."""
    photos = photos or {}
    portrait = school.orientation == "portrait"
    cw, ch = (CARD_P_W, CARD_P_H) if portrait else (CARD_L_W, CARD_L_H)
    cols, rows = (3, 3) if portrait else (2, 5)
    per_page = cols * rows
    pages = max(1, math.ceil(len(students) / per_page)) if students else 1
    accent = HexColor(school.card_color or "#1e3a8a")

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    c.setTitle(f"{school.name} — Student ID Cards")
    c.setAuthor("RC Creations")

    _page_furniture(c, school, 1, pages)
    for index, student in enumerate(students):
        if index and index % per_page == 0:
            c.showPage()
            _page_furniture(c, school, index // per_page + 1, pages)
        pos = index % per_page
        col, row = pos % cols, pos // cols
        x = MARGIN + col * (cw + GAP)
        y = A4[1] - MARGIN - (row + 1) * ch - row * GAP
        c.saveState()
        path = c.beginPath()
        path.rect(x, y, cw, ch)
        c.clipPath(path, stroke=0, fill=0)
        photo: bytes | None = None
        if student.photo:
            if student.photo.startswith("http"):
                photo = photos.get(student.photo)
            else:
                photo = _decode(student.photo)
        draw = _draw_portrait if portrait else _draw_landscape
        draw(c, school, student, accent, photo, x, y, cw, ch)
        c.restoreState()
        c.setStrokeColor(LINE)
        c.setLineWidth(0.3)
        c.roundRect(x, y, cw, ch, 1.5 * mm, stroke=1, fill=0)

    c.save()
    return buf.getvalue()
