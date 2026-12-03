"""Adds document_id and profile_image_url to users (De Mano en Mano)

Revision ID: 0002_user_document_profile
Revises: 0001_initial_schema
Create Date: 2026-12-01
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_user_document_profile"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("document_id", sa.String(length=40), nullable=False,
                  server_default=""),
    )
    op.add_column(
        "users",
        sa.Column("profile_image_url", sa.String(length=500), nullable=False,
                  server_default=""),
    )


def downgrade() -> None:
    op.drop_column("users", "profile_image_url")
    op.drop_column("users", "document_id")
