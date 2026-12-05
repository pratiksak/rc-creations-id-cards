"""Async wrapper: fetch remote photos, build the A4 PDF off the event loop, return a download Response."""

import asyncio
import re

import httpx
from fastapi import Response

from lib.idcard_pdf import build_cards_pdf


def _slug(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()


async def pdf_response(school, students: list, label: str = "") -> Response:
    photo_bytes: dict[str, bytes] = {}
    urls = {s.photo for s in students if s.photo and s.photo.startswith("http")}
    if urls:
        async with httpx.AsyncClient(timeout=10, follow_redirects=True) as client:
            for url in urls:
                try:
                    resp = await client.get(url)
                    resp.raise_for_status()
                    photo_bytes[url] = resp.content
                except Exception:
                    pass  # builder falls back to an initials avatar

    pdf = await asyncio.to_thread(build_cards_pdf, school, students, photo_bytes)
    name = "-".join(p for p in (_slug(school.name) or "school", _slug(label)) if p)
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{name}-id-cards.pdf"'},
    )
