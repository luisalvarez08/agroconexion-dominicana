from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

NotificationCategory = Literal["pedido", "percance", "oferta", "sistema"]


class NotificationOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    title: str
    body: str
    category: NotificationCategory
    is_read: bool = Field(..., alias="isRead")
    related_id: Optional[str] = Field(default=None, alias="relatedId")
    created_at: str = Field(..., alias="createdAt")
