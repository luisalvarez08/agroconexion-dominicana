from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

OfferStatus = Literal["pendiente", "aceptada", "rechazada"]
SenderRole = Literal["yo", "productor"]


class OfferPayloadSchema(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    proposed_price_rd: int = Field(..., alias="proposedPriceRD", gt=0, le=1_000_000)
    quantity: int = Field(..., gt=0, le=1_000_000)
    unit: str = Field(default="", max_length=80)
    offer_status: OfferStatus = Field(default="pendiente", alias="offerStatus")


class OfferInput(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    proposed_price_rd: int = Field(..., alias="proposedPriceRD", gt=0, le=1_000_000)
    quantity: int = Field(..., gt=0, le=1_000_000)


class CreateThreadRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    lot_id: str = Field(..., alias="lotId", min_length=1, max_length=64)
    initial_text: Optional[str] = Field(default=None, alias="initialText", max_length=2000)
    offer: Optional[OfferInput] = None


class CreateMessageRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    offer: Optional[OfferInput] = None


class OfferDecisionRequest(BaseModel):
    decision: Literal["aceptada", "rechazada"]


class ChatMessageOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    sender: SenderRole
    text: str
    timestamp: str
    offer: Optional[OfferPayloadSchema] = None


class NegotiationThreadOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    lot_id: str = Field(..., alias="lotId")
    lot_name: str = Field(..., alias="lotName")
    lot_image_url: str = Field(..., alias="lotImageUrl")
    list_price_rd: int = Field(..., alias="listPriceRD")
    unit: str
    producer_name: str = Field(..., alias="producerName")
    province: str
    verified: bool
    unread_count: int = Field(..., alias="unreadCount")
    messages: List[ChatMessageOut]
