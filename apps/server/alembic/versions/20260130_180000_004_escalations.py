"""004: Create escalations table

Revision ID: 004_escalations
Revises: 003
Create Date: 2026-01-30 18:00:00
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers
revision = "004_escalations"
down_revision = "003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create escalations table
    op.create_table(
        "escalations",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            nullable=False,
        ),
        sa.Column(
            "property_id",
            postgresql.UUID(as_uuid=True),
            nullable=False,
        ),
        sa.Column(
            "guest_session_id",
            postgresql.UUID(as_uuid=True),
            nullable=True,
        ),
        sa.Column(
            "trigger_message_id",
            postgresql.UUID(as_uuid=True),
            nullable=True,
        ),
        # Escalation details
        sa.Column(
            "reason",
            sa.String(30),
            nullable=False,
        ),
        sa.Column(
            "status",
            sa.String(20),
            nullable=False,
            server_default="pending",
        ),
        # Resolution fields
        sa.Column(
            "resolution_message_id",
            postgresql.UUID(as_uuid=True),
            nullable=True,
        ),
        sa.Column(
            "resolution_notes",
            sa.Text,
            nullable=True,
        ),
        sa.Column(
            "resolved_by",
            sa.String(20),
            nullable=True,
        ),
        sa.Column(
            "resolved_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
        sa.Column(
            "knowledge_item_created",
            sa.Boolean,
            nullable=False,
            server_default="false",
        ),
        # Lifecycle
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        # Constraints
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["property_id"],
            ["properties.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["guest_session_id"],
            ["guest_sessions.id"],
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["trigger_message_id"],
            ["messages.id"],
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["resolution_message_id"],
            ["messages.id"],
            ondelete="SET NULL",
        ),
    )

    # Create indexes for common queries
    op.create_index(
        "idx_escalations_property_id",
        "escalations",
        ["property_id"],
    )
    op.create_index(
        "idx_escalations_guest_session_id",
        "escalations",
        ["guest_session_id"],
    )
    op.create_index(
        "idx_escalations_status",
        "escalations",
        ["status"],
    )
    op.create_index(
        "idx_escalations_reason",
        "escalations",
        ["reason"],
    )
    op.create_index(
        "idx_escalations_created_at",
        "escalations",
        ["created_at"],
    )


def downgrade() -> None:
    op.drop_table("escalations")
