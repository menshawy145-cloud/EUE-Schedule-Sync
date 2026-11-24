from datetime import datetime
from pydantic import BaseModel, validator
from app.core.security import sanitize_text

class MessageCreate(BaseModel):
    content: str

    class Config:
        extra = "forbid"

    @validator("content")
    def validate_content(cls, v):
        cleaned = sanitize_text(v, max_len=500)
        if not cleaned or not cleaned.strip():
            raise ValueError("Message content cannot be empty")
        return cleaned.strip()

class MessageResponse(BaseModel):
    id: str
    sender_id: str
    receiver_id: str
    content: str
    created_at: datetime
    is_read: bool

    class Config:
        from_attributes = True

class ConversationSummary(BaseModel):
    friend_id: str
    friend_name: str
    student_id: str
    unread_count: int
    last_message_at: datetime | None = None

    class Config:
        from_attributes = True

class UnreadCountResponse(BaseModel):
    total_unread: int
