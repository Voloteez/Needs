"""Add digital_guide column to properties

Revision ID: 20260214_add_digital_guide
Revises: 20260130_140000_002
Create Date: 2026-02-14 15:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '20260214_add_digital_guide'
down_revision: Union[str, None] = 'c7e455933982'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add digital_guide column to properties table
    op.add_column('properties', sa.Column('digital_guide', postgresql.JSONB(astext_type=sa.Text()), nullable=True))


def downgrade() -> None:
    # Remove digital_guide column from properties table
    op.drop_column('properties', 'digital_guide')
