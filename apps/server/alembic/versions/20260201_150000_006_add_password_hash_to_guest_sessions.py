"""Add password_hash column to guest_sessions

Revision ID: 006
Revises: 005
Create Date: 2026-02-01 15:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '006_password_hash'
down_revision: Union[str, None] = '005_remaining_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add password_hash column to guest_sessions
    op.add_column(
        'guest_sessions',
        sa.Column(
            'password_hash',
            sa.String(255),
            nullable=True,
            comment='Trip password hash (set after OTP verification)',
        )
    )


def downgrade() -> None:
    op.drop_column('guest_sessions', 'password_hash')
