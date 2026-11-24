#!/usr/bin/env python3
"""
EUE Schedule Sync - Admin Safety & Moderation Audit Tool
-------------------------------------------------------
This is an internal command-line administration script for safety moderation.
It allows authorized admins to decrypt and audit chat messages in cases of
harassment, safety concerns, or terms of service violations.

NEVER expose this script as a web endpoint.
Usage:
    python admin_safety_audit.py
    python admin_safety_audit.py --student-id 26102546
    python admin_safety_audit.py --limit 50
"""

import os
import sys
import argparse
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend root is in sys.path
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

db_url = os.getenv("DATABASE_URL")
if not db_url:
    candidates = [
        os.path.join(backend_dir, "eue_schedule.db"),
        os.path.join(os.path.dirname(backend_dir), "eue_schedule.db"),
        os.path.expanduser("~/eue_schedule.db"),
    ]
    for c in candidates:
        if os.path.exists(c):
            db_url = f"sqlite:///{c.replace(os.sep, '/')}"
            break
    if not db_url:
        db_url = "sqlite:///./eue_schedule.db"

is_sqlite = db_url.startswith("sqlite")
connect_args = {"check_same_thread": False, "timeout": 30} if is_sqlite else {}
engine = create_engine(db_url, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

from app.config import settings
from app.models.user import User
from app.models.message import Message
from app.core.security import decrypt_sensitive

def format_cairo_dt(dt: datetime) -> str:
    try:
        cairo_dt = dt.replace(tzinfo=ZoneInfo("UTC")).astimezone(ZoneInfo("Africa/Cairo"))
        return cairo_dt.strftime("%Y-%m-%d %I:%M:%S %p EET")
    except Exception:
        return dt.strftime("%Y-%m-%d %H:%M:%S UTC")

def run_audit(student_id: str = None, limit: int = 50):
    db = SessionLocal()
    print("=" * 80)
    print("🛡️  EUE ADMIN SAFETY & MESSAGE MODERATION AUDIT TOOL")
    print(f"🔒 Encryption Key Fingerprint: ...{settings.DATA_ENCRYPTION_KEY[-8:]}")
    print(f"🕒 Run Time (UTC): {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 80)

    query = db.query(Message)

    filter_user = None
    if student_id:
        filter_user = db.query(User).filter(User.student_id == student_id.strip()).first()
        if not filter_user:
            print(f"❌ Student ID '{student_id}' not found in database.")
            db.close()
            return
        print(f"🔍 Filtering messages involving: {filter_user.full_name} (#{filter_user.student_id})")
        from sqlalchemy import or_
        query = query.filter(
            or_(Message.sender_id == filter_user.id, Message.receiver_id == filter_user.id)
        )

    total_count = query.count()
    print(f"📊 Total messages found: {total_count} (displaying up to {limit})")
    print("-" * 80)

    messages = query.order_by(Message.created_at.desc()).limit(limit).all()

    if not messages:
        print("No messages found.")
        db.close()
        return

    # Pre-cache user details for display
    user_cache = {}
    def get_user(uid: str):
        if uid not in user_cache:
            user_cache[uid] = db.query(User).filter(User.id == uid).first()
        return user_cache[uid]

    for idx, msg in enumerate(reversed(messages), 1):
        sender = get_user(msg.sender_id)
        receiver = get_user(msg.receiver_id)

        s_name = f"{sender.full_name} (#{sender.student_id})" if sender else f"Unknown ({msg.sender_id})"
        r_name = f"{receiver.full_name} (#{receiver.student_id})" if receiver else f"Unknown ({msg.receiver_id})"

        raw_cipher = getattr(msg, "encrypted_content", None) or getattr(msg, "content", "")
        decrypted = decrypt_sensitive(raw_cipher) if raw_cipher else "[EMPTY]"
        if decrypted is None:
            decrypted = f"[⚠️ Decryption Failed / Raw: {raw_cipher[:30]}...]"

        cairo_time = format_cairo_dt(msg.created_at)
        read_badge = "✓✓ Read" if msg.is_read else "✓ Delivered"

        print(f"[{idx}] {cairo_time} | ID: {msg.id}")
        print(f"    From: {s_name} -> To: {r_name} | {read_badge}")
        print(f"    Text: \"{decrypted}\"")
        print("." * 80)

    db.close()
    print("\n✅ Audit complete.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="EUE Admin Safety Message Audit Tool")
    parser.add_argument("--student-id", type=str, default=None, help="Filter by student ID")
    parser.add_argument("--limit", type=int, default=50, help="Maximum number of messages to display (default 50)")
    args = parser.parse_args()

    run_audit(student_id=args.student_id, limit=args.limit)
