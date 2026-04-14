"""Add password_hash column to hosts for email authentication

Revision ID: 20260215_password_hash_hosts
Revises: c7e455933982
Create Date: 2026-02-15 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect


# revision identifiers, used by Alembic.
revision: str = '20260215_password_hash_hosts'
down_revision: Union[str, None] = '20260214_add_digital_guide'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def column_exists(table_name: str, column_name: str) -> bool:
    """Check if a column exists in a table."""
    bind = op.get_bind()
    inspector = inspect(bind)
    columns = [col['name'] for col in inspector.get_columns(table_name)]
    return column_name in columns


def upgrade() -> None:
    # Add password_hash column to hosts table (if not already present)
    if not column_exists('hosts', 'password_hash'):
        op.add_column(
            'hosts',
            sa.Column(
                'password_hash',
                sa.String(255),
                nullable=True,
                comment='Bcrypt password hash for email login',
            )
        )

    # Make hospitable_user_id nullable (if not already)
    # This allows hosts to register with email without Hospitable
    op.alter_column(
        'hosts',
        'hospitable_user_id',
        existing_type=sa.String(255),
        nullable=True,
    )


def downgrade() -> None:
    # Remove password_hash column
    if column_exists('hosts', 'password_hash'):
        op.drop_column('hosts', 'password_hash')

    # Note: Not reverting hospitable_user_id to NOT NULL as that would
    # break any existing email-only accounts
