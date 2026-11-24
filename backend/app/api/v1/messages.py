from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, and_, func
from sqlalchemy.orm import Session
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.message import Message
from app.schemas.message import (
    MessageCreate,
    MessageResponse,
    ConversationSummary,
    UnreadCountResponse
)
from app.crud.crud_friendship import are_friends, get_accepted_friends
from app.core.security import encrypt_sensitive, decrypt_sensitive

router = APIRouter(prefix="/messages", tags=["Messages"])

@router.get("/conversations", response_model=List[ConversationSummary])
def get_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Returns all accepted friends with unread_count and last_message_at timestamp.
    Does NOT decrypt any message ciphertext.
    """
    friends = get_accepted_friends(db, current_user.id)
    summaries = []

    for friend in friends:
        unread_count = (
            db.query(func.count(Message.id))
            .filter(
                Message.sender_id == friend.id,
                Message.receiver_id == current_user.id,
                Message.is_read == False
            )
            .scalar() or 0
        )

        last_msg = (
            db.query(Message.created_at)
            .filter(
                or_(
                    and_(Message.sender_id == current_user.id, Message.receiver_id == friend.id),
                    and_(Message.sender_id == friend.id, Message.receiver_id == current_user.id)
                )
            )
            .order_by(Message.created_at.desc())
            .first()
        )
        last_message_at = last_msg[0] if last_msg else None

        summaries.append(ConversationSummary(
            friend_id=friend.id,
            friend_name=friend.full_name,
            student_id=friend.student_id,
            unread_count=unread_count,
            last_message_at=last_message_at,
        ))

    # Sort: friends with recent messages first, then alphabetical
    def sort_key(item: ConversationSummary):
        ts = item.last_message_at.timestamp() if item.last_message_at else 0
        return (-ts, item.friend_name.lower())

    summaries.sort(key=sort_key)
    return summaries

@router.get("/unread-count", response_model=UnreadCountResponse)
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Returns the total unread message count for the current user.
    """
    total = (
        db.query(func.count(Message.id))
        .filter(
            Message.receiver_id == current_user.id,
            Message.is_read == False
        )
        .scalar() or 0
    )
    return UnreadCountResponse(total_unread=total)

@router.put("/{friend_id}/read")
def mark_conversation_as_read(
    friend_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Marks all unread messages from friend_id to current_user as read.
    """
    unread_msgs = (
        db.query(Message)
        .filter(
            Message.sender_id == friend_id,
            Message.receiver_id == current_user.id,
            Message.is_read == False
        )
        .all()
    )
    count = len(unread_msgs)
    if count > 0:
        for m in unread_msgs:
            m.is_read = True
        db.commit()
    return {"status": "ok", "marked_read": count}

@router.get("/{friend_id}", response_model=List[MessageResponse])
def get_conversation(
    friend_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get conversation messages with an accepted friend (limit 100).
    Only accepted friends can read messages.
    Decrypts messages on-the-fly over HTTPS.
    """
    if not are_friends(db, current_user.id, friend_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only message verified and accepted friends."
        )

    friend = db.query(User).filter(User.id == friend_id).first()
    if not friend:
        raise HTTPException(status_code=404, detail="Friend not found")

    raw_messages = (
        db.query(Message)
        .filter(
            or_(
                and_(Message.sender_id == current_user.id, Message.receiver_id == friend_id),
                and_(Message.sender_id == friend_id, Message.receiver_id == current_user.id),
            )
        )
        .order_by(Message.created_at.asc())
        .limit(100)
        .all()
    )

    # Mark incoming unread messages as read
    unread_incoming = [m for m in raw_messages if m.receiver_id == current_user.id and not m.is_read]
    if unread_incoming:
        for m in unread_incoming:
            m.is_read = True
        db.commit()

    # Decrypt messages for verified participants
    decrypted_responses = []
    for m in raw_messages:
        plain = decrypt_sensitive(m.encrypted_content) if hasattr(m, "encrypted_content") else None
        if plain is None:
            plain = getattr(m, "content", "[Encrypted Message]")
        decrypted_responses.append(MessageResponse(
            id=m.id,
            sender_id=m.sender_id,
            receiver_id=m.receiver_id,
            content=plain,
            created_at=m.created_at,
            is_read=m.is_read,
        ))

    return decrypted_responses

@router.post("/{friend_id}", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def send_message(
    friend_id: str,
    msg_in: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Send a message to an accepted friend.
    Content is sanitized and encrypted at rest with encrypt_sensitive().
    Includes anti-spam rate limiting.
    """
    if not are_friends(db, current_user.id, friend_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only send messages to verified and accepted friends."
        )

    friend = db.query(User).filter(User.id == friend_id).first()
    if not friend:
        raise HTTPException(status_code=404, detail="Friend not found")

    # Anti-spam rate limiting: at most 1 message per 0.8 seconds
    last_msg = (
        db.query(Message)
        .filter(Message.sender_id == current_user.id)
        .order_by(Message.created_at.desc())
        .first()
    )
    if last_msg:
        elapsed = (datetime.utcnow() - last_msg.created_at).total_seconds()
        if elapsed < 0.8:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Sending messages too quickly. Please wait a moment."
            )

    # Encrypt sensitive text at rest
    cipher_content = encrypt_sensitive(msg_in.content)

    new_msg = Message(
        sender_id=current_user.id,
        receiver_id=friend_id,
        encrypted_content=cipher_content,
        created_at=datetime.utcnow(),
        is_read=False,
    )
    db.add(new_msg)
    db.commit()
    db.refresh(new_msg)

    return MessageResponse(
        id=new_msg.id,
        sender_id=new_msg.sender_id,
        receiver_id=new_msg.receiver_id,
        content=msg_in.content,
        created_at=new_msg.created_at,
        is_read=new_msg.is_read,
    )
