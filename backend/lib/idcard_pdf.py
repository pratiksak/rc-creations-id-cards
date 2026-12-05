"""Builds multi-page A4 PDFs of standard CR80 school ID cards (reportlab).

Layout: A4 portrait, 6mm outer margin, 3mm gap between cards.
- Landscape cards (85.6 x 53.98 mm): 2 x 5 = 10 per page
- Portrait cards (53.98 x 85.6 mm): 3 x 3 = 9 per page

Both orientations: coloured header with the logo top-left and the school name /
address wrapping to a second line; details area in the school's body colour with
label/value colours; optional fields (contact, blood group, address) are skipped
when empty; principal signature bottom-right. Mirrors frontend IDCard.tsx.
"""

import base64
import io
import math

from PIL import Image as PILImage
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas

GOLD = HexColor("#D97706")
MUTED = HexColor("#475569")
LINE = HexColor("#E2E8F0")
BADGE_BG = HexColor("#FFFFFF")

CARD_L_W, CARD_L_H = 85.6 * mm, 53.98 * mm  # CR80 landscape
CARD_P_W, CARD_P_H = 53.98 * mm, 85.6 * mm  # CR80 portrait
MARGIN = 6 * mm
GAP = 3 * mm
HEADER_H = 15 * mm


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


def _flatten(src: bytes) -> PILImage.Image:
    img = PILImage.open(io.BytesIO(src))
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        bg = PILImage.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, mask=img.split()[-1])
        return bg
    return img.convert("RGB")


def _jpeg(img: PILImage.Image) -> ImageReader:
    out = io.BytesIO()
    img.save(out, "JPEG", quality=88)
    return ImageReader(io.BytesIO(out.getvalue()))


def _fill_reader(src: bytes, box_w: float, box_h: float) -> ImageReader | None:
    """Centre-crop to the box aspect so photos and logos never distort."""
    try:
        img = _flatten(src)
        target = box_w / box_h
        w, h = img.size
        if w / h > target:
            nw = max(1, int(h * target))
            img = img.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = max(1, int(w / target))
            img = img.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
        img.thumbnail((600, 600))
        return _jpeg(img)
    except Exception:
        return None


def _signature_reader(src: bytes, max_w: float, max_h: float) -> tuple[ImageReader, float, float] | None:
    """Keeps the aspect; transparent PNG signatures keep their transparency."""
    try:
        img = PILImage.open(io.BytesIO(src))
        w, h = img.size
        scale = min(max_w / w, max_h / h)
        if img.mode in ("RGBA", "LA", "P"):
            out = io.BytesIO()
            img.convert("RGBA").save(out, "PNG")
            reader = ImageReader(io.BytesIO(out.getvalue()))
        else:
            reader = _jpeg(img.convert("RGB"))
        return reader, w * scale, h * scale
    except Exception:
        return None


def _fmt_dob(iso: str) -> str:
    parts = iso.split("-")
    return "/".join(reversed(parts)) if len(parts) == 3 else iso


def _fit(text: str, font: str, size: float, max_w: float) -> str:
    text = text or ""
    if stringWidth(text, font, size) <= max_w:
        return text
    while text and stringWidth(text + "…", font, size) > max_w:
        text = text[:-1]
    return text + "…" if text else "…"


def _lines(text: str, font: str, size: float, max_w: float, max_lines: int) -> list[str]:
    lines = simpleSplit(text or "", font, size, max_w)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = _fit(lines[-1] + "…", font, size, max_w)
    return lines


def _page_furniture(c: canvas.Canvas, school, page_no: int, pages: int) -> None:
    c.setFont("Helvetica", 6.5)
    c.setFillColor(MUTED)
    c.drawString(MARGIN, A4[1] - 4.2 * mm, _fit(f"{school.name} — Student ID Cards", "Helvetica", 6.5, 110 * mm))
    c.drawRightString(A4[0] - MARGIN, A4[1] - 4.2 * mm, "RC Creations")
    c.drawRightString(A4[0] - MARGIN, 3.2 * mm, f"Page {page_no} of {pages}")


def _logo(c: canvas.Canvas, school, cx: float, cy: float, r: float) -> None:
    raw = _decode(school.logo)
    reader = _fill_reader(raw, 2 * r, 2 * r) if raw else None
    c.saveState()
    if reader:
        c.setFillColor(white)
        c.circle(cx, cy, r, stroke=0, fill=1)
        path = c.beginPath()
        path.circle(cx, cy, r)
        c.clipPath(path, stroke=0, fill=0)
        c.drawImage(reader, cx - r, cy - r, 2 * r, 2 * r)
    else:
        c.setFillColor(GOLD)
        c.circle(cx, cy, r, stroke=0, fill=1)
    c.restoreState()
    c.setStrokeColor(white)
    c.setLineWidth(0.6)
    c.circle(cx, cy, r + 0.3 * mm, stroke=1, fill=0)


def _header(c: canvas.Canvas, school, accent, x: float, y: float, w: float, h: float, landscape: bool) -> float:
    """Logo top-left, name + address to its right (2 lines each max). Returns body top y."""
    top = y + h
    c.setFillColor(accent)
    c.rect(x, top - HEADER_H, w, HEADER_H, stroke=0, fill=1)
    c.setFillColor(GOLD)
    c.rect(x, top - HEADER_H - 0.8 * mm, w, 0.8 * mm, stroke=0, fill=1)

    r = 4.4 * mm if landscape else 3.8 * mm
    pad = 2.6 * mm
    cx, cy = x + pad + r, top - HEADER_H / 2
    _logo(c, school, cx, cy, r)

    tx = cx + r + 2.2 * mm
    tw = x + w - pad - tx
    name_size, addr_size = (7.6, 4.9) if landscape else (6.4, 4.4)
    name_lines = _lines(school.name.upper(), "Helvetica-Bold", name_size, tw, 2)
    addr_lines = _lines(school.address.strip(), "Helvetica", addr_size, tw, 2) if school.address.strip() else []
    name_lead, addr_lead, gap = name_size * 1.15, addr_size * 1.25, 0.7 * mm
    block = len(name_lines) * name_lead + (gap + len(addr_lines) * addr_lead if addr_lines else 0)

    baseline = cy + block / 2 - name_size * 0.82
    c.setFillColor(white)
    c.setFont("Helvetica-Bold", name_size)
    for line in name_lines:
        c.drawString(tx, baseline, line)
        baseline -= name_lead
    if addr_lines:
        baseline += name_lead - name_size * 0.18 - gap - addr_size
        c.setFillAlpha(0.82)
        c.setFont("Helvetica", addr_size)
        for line in addr_lines:
            c.drawString(tx, baseline, line)
            baseline -= addr_lead
        c.setFillAlpha(1)
    return top - HEADER_H - 0.8 * mm


def _photo(c, photo: bytes | None, student_name: str, x, y, w, h, accent) -> None:
    reader = _fill_reader(photo, w, h) if photo else None
    if reader:
        c.drawImage(reader, x, y, w, h)
    else:
        c.setFillColor(HexColor("#EFF6FF"))
        c.rect(x, y, w, h, stroke=0, fill=1)
        parts = [p for p in (student_name or "?").split() if p][:2]
        c.setFont("Helvetica-Bold", 13)
        c.setFillColor(accent)
        c.drawCentredString(x + w / 2, y + h / 2 - 4.5, "".join(p[0] for p in parts).upper() or "?")
    c.setStrokeColor(accent)
    c.setLineWidth(0.6)
    c.rect(x, y, w, h, stroke=1, fill=0)


def _badge(c, text: str, accent, x: float, y: float, centered_at: float | None = None) -> None:
    size = 6
    tw = stringWidth(text, "Helvetica-Bold", size)
    bw, bh = tw + 3.4 * mm, 4.3 * mm
    bx = centered_at - bw / 2 if centered_at is not None else x
    c.setFillColor(BADGE_BG)
    c.setStrokeColor(accent)
    c.setLineWidth(0.5)
    c.roundRect(bx, y, bw, bh, 1.2 * mm, stroke=1, fill=1)
    c.setFillColor(accent)
    c.setFont("Helvetica-Bold", size)
    c.drawCentredString(bx + bw / 2, y + 1.45 * mm, text)


def _details(c, student, school, x: float, top_baseline: float, w: float, cols: int = 2) -> None:
    """Short fields `cols` per row (inline LABEL value), then a wrapping address row."""
    label_c, value_c = HexColor(school.label_color), HexColor(school.value_color)
    short = [
        ("ROLL NO", student.roll_no),
        ("DOB", _fmt_dob(student.dob)),
        ("CONTACT", student.contact_no.strip()),
        ("BLOOD GROUP", student.blood_group.strip()),
    ]
    short = [(label, value) for label, value in short if value]
    lab_size, val_size, step = 4.4, 6.2, (3.5 if cols == 2 else 3.3) * mm
    col_w = w / cols
    baseline = top_baseline
    for i in range(0, len(short), cols):
        for j, (label, value) in enumerate(short[i : i + cols]):
            cx = x + j * col_w
            c.setFillColor(label_c)
            c.setFont("Helvetica-Bold", lab_size)
            c.drawString(cx, baseline, label)
            lw = stringWidth(label, "Helvetica-Bold", lab_size) + 1 * mm
            c.setFillColor(value_c)
            c.setFont("Helvetica-Bold", val_size)
            c.drawString(cx + lw, baseline, _fit(value, "Helvetica-Bold", val_size, col_w - lw - 1 * mm))
        baseline -= step

    address = student.address.strip()
    if address:
        c.setFillColor(label_c)
        c.setFont("Helvetica-Bold", lab_size)
        c.drawString(x, baseline, "ADDRESS")
        lw = stringWidth("ADDRESS", "Helvetica-Bold", lab_size) + 1 * mm
        c.setFillColor(value_c)
        c.setFont("Helvetica", val_size - 0.6)
        for line in _lines(address, "Helvetica", val_size - 0.6, w - lw, 2):
            c.drawString(x + lw, baseline, line)
            baseline -= step * 0.85


def _signature_block(c, school, x_right: float, y_base: float, max_w: float, max_h: float) -> None:
    sig = _decode(school.principal_signature)
    fitted = _signature_reader(sig, max_w, max_h) if sig else None
    if fitted:
        reader, sw, sh = fitted
        c.drawImage(reader, x_right - sw, y_base + 2.2 * mm, sw, sh, mask="auto")
    else:
        c.setStrokeColor(HexColor("#94A3B8"))
        c.setLineWidth(0.4)
        c.line(x_right - max_w * 0.8, y_base + 2.2 * mm + max_h * 0.55, x_right, y_base + 2.2 * mm + max_h * 0.55)
    c.setFillColor(HexColor(school.value_color))
    c.setFont("Helvetica-Bold", 4.6)
    c.drawRightString(x_right, y_base + 0.9 * mm, _fit(school.principal_name or "Principal", "Helvetica-Bold", 4.6, max_w))
    c.setFillColor(HexColor(school.label_color))
    c.setFont("Helvetica", 3.6)
    c.drawRightString(x_right, y_base - 0.6 * mm, "PRINCIPAL")


def _draw_card(c, school, student, accent, photo: bytes | None, x, y, w, h, landscape: bool) -> None:
    body_top = _header(c, school, accent, x, y, w, h, landscape)
    c.setFillColor(HexColor(school.body_color))
    c.rect(x, y, w, body_top - y, stroke=0, fill=1)
    value_c = HexColor(school.value_color)

    if landscape:
        pw, ph = 15 * mm, 19 * mm
        _photo(c, photo, student.name, x + 3.5 * mm, body_top - 2.6 * mm - ph, pw, ph, accent)
        tx, tw = x + 21.5 * mm, w - 24.5 * mm
        name_base = body_top - 5.8 * mm
        c.setFillColor(value_c)
        c.setFont("Helvetica-Bold", 9)
        c.drawString(tx, name_base, _fit(student.name, "Helvetica-Bold", 9, tw))
        _badge(c, _fit(f"Class {student.class_name}", "Helvetica-Bold", 6, tw - 4 * mm), accent, tx, name_base - 6.3 * mm)
        _details(c, student, school, tx, name_base - 10.2 * mm, tw)
        _signature_block(c, school, x + w - 3 * mm, y + 2 * mm, 24 * mm, 5.6 * mm)
    else:
        pw, ph = 20 * mm, 24.5 * mm
        _photo(c, photo, student.name, x + (w - pw) / 2, body_top - 2.4 * mm - ph, pw, ph, accent)
        name_base = body_top - 2.4 * mm - ph - 4.2 * mm
        c.setFillColor(value_c)
        c.setFont("Helvetica-Bold", 9.5)
        c.drawCentredString(x + w / 2, name_base, _fit(student.name, "Helvetica-Bold", 9.5, w - 6 * mm))
        _badge(
            c,
            _fit(f"Class {student.class_name}", "Helvetica-Bold", 6, w - 12 * mm),
            accent,
            0,
            name_base - 6.2 * mm,
            centered_at=x + w / 2,
        )
        _details(c, student, school, x + 3.5 * mm, name_base - 9.6 * mm, w - 7 * mm, cols=1)
        _signature_block(c, school, x + w - 3 * mm, y + 2.2 * mm, 22 * mm, 6.4 * mm)


def build_cards_pdf(school, students: list, photos: dict[str, bytes] | None = None) -> bytes:
    """Returns PDF bytes: `students` laid out on A4 sheets at standard CR80 size."""
    photos = photos or {}
    landscape = school.orientation != "portrait"
    cw, ch = (CARD_L_W, CARD_L_H) if landscape else (CARD_P_W, CARD_P_H)
    cols, rows = (2, 5) if landscape else (3, 3)
    per_page = cols * rows
    pages = max(1, math.ceil(len(students) / per_page))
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
        path.roundRect(x, y, cw, ch, 1.5 * mm)
        c.clipPath(path, stroke=0, fill=0)
        photo: bytes | None = None
        if student.photo:
            photo = photos.get(student.photo) if student.photo.startswith("http") else _decode(student.photo)
        _draw_card(c, school, student, accent, photo, x, y, cw, ch, landscape)
        c.restoreState()
        c.setStrokeColor(LINE)
        c.setLineWidth(0.3)
        c.roundRect(x, y, cw, ch, 1.5 * mm, stroke=1, fill=0)

    c.save()
    return buf.getvalue()
