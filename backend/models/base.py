"""Shared Pydantic model helpers."""

import uuid
from datetime import datetime, timezone


def new_id() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def aware(dt: datetime) -> datetime:
    """Motor hands back naive UTC datetimes — normalise before Pydantic serialises them."""
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)
