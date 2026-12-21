from fastapi import APIRouter, Depends
from app.models.mentor import ChatRequest, ChatResponse, ChatMessage
from app.core.dependencies import get_current_user
from app.database import get_or_create_profile, store
from app.services.mentor_service import generate_mentor_reply
from typing import Dict, Any, List
from datetime import datetime
import uuid

router = APIRouter(prefix="/api/v1/mentor", tags=["AI Career Guidance Mentor"])


@router.post("/chat", response_model=ChatResponse)
async def chat_with_mentor(payload: ChatRequest, current_user: Dict[str, Any] = Depends(get_current_user)):
    user_id = current_user["id"]
    profile = await get_or_create_profile(user_id)
    conversation_id = payload.conversation_id or str(uuid.uuid4())
    user_msg = {
        "id": str(uuid.uuid4()), "conversation_id": conversation_id,
        "user_id": user_id, "role": "user", "content": payload.message,
        "timestamp": datetime.utcnow(),
    }
    messages = await store.find_many("chat_sessions", {"conversation_id": conversation_id, "user_id": user_id}, sort="timestamp")
    response = await generate_mentor_reply(
        user_message=payload.message, profile=profile,
        history=[{"role": m["role"], "content": m["content"]} for m in messages],
        conversation_id=conversation_id,
        student_name=current_user.get("full_name", "there"),
    )
    # Failed AI requests are not stored as successful conversations. The service
    # appends the current prompt once to the previously persisted history.
    await store.insert("chat_sessions", user_msg)
    await store.insert("chat_sessions", {
        "id": str(uuid.uuid4()), "conversation_id": conversation_id,
        "user_id": user_id, "role": "assistant", "content": response.reply,
        "timestamp": datetime.utcnow(),
    })
    return response


@router.get("/latest")
async def get_latest_chat(current_user: Dict[str, Any] = Depends(get_current_user)):
    latest = await store.find_one("chat_sessions", {"user_id": current_user["id"]}, sort="timestamp", descending=True)
    if not latest:
        return {"conversation_id": None, "messages": []}
    conv_id = latest["conversation_id"]
    messages = await get_chat_history(conv_id, current_user)
    return {"conversation_id": conv_id, "messages": messages}


@router.delete("/history/{conversation_id}")
async def clear_chat_history(conversation_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    await store.delete("chat_sessions", {"conversation_id": conversation_id, "user_id": current_user["id"]})
    return {"status": "cleared"}


@router.get("/history/{conversation_id}", response_model=List[ChatMessage])
async def get_chat_history(conversation_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    docs = await store.find_many("chat_sessions", {"conversation_id": conversation_id, "user_id": current_user["id"]}, sort="timestamp")
    return [ChatMessage(**doc) for doc in docs]
