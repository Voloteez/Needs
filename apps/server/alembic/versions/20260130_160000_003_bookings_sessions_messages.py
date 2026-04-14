"""Bookings, guest sessions, and messages tables

Revision ID: 003
Revises: 002
Create Date: 2026-01-30 16:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '003'
down_revision: Union[str, None] = '002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create bookings table
    op.create_table(
        'bookings',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('property_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('hospitable_booking_id', sa.String(255), nullable=False),

        # Guest info
        sa.Column('guest_name', sa.String(255), nullable=False),
        sa.Column('guest_email', sa.String(255), nullable=True),
        sa.Column('guest_phone', sa.String(50), nullable=True),
        sa.Column('guest_count', sa.Integer(), nullable=False, server_default='1'),

        # Booking source
        sa.Column('source_platform', sa.String(50), nullable=True),

        # Stay dates
        sa.Column('check_in_date', sa.Date(), nullable=False),
        sa.Column('check_out_date', sa.Date(), nullable=False),

        # Financials
        sa.Column('total_price', sa.Numeric(10, 2), nullable=True),
        sa.Column('currency', sa.String(3), nullable=False, server_default='EUR'),

        # Status
        sa.Column('status', sa.String(20), nullable=False, server_default='confirmed'),

        # Lifecycle
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['property_id'], ['properties.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('property_id', 'hospitable_booking_id', name='unique_hospitable_booking'),
    )
    op.create_index('idx_bookings_property_id', 'bookings', ['property_id'])
    op.create_index('idx_bookings_check_in_date', 'bookings', ['check_in_date'])
    op.create_index('idx_bookings_check_out_date', 'bookings', ['check_out_date'])
    op.create_index('idx_bookings_status', 'bookings', ['status'])

    # Create guest_sessions table
    op.create_table(
        'guest_sessions',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('property_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('booking_id', postgresql.UUID(as_uuid=True), nullable=False),

        # Authentication
        sa.Column('access_code', sa.String(20), nullable=False),
        sa.Column('otp_hash', sa.String(255), nullable=True),
        sa.Column('otp_attempts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('otp_locked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('otp_verified_at', sa.DateTime(timezone=True), nullable=True),

        # Session state
        sa.Column('status', sa.String(20), nullable=False, server_default='pending'),

        # Lifecycle
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['property_id'], ['properties.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['booking_id'], ['bookings.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('booking_id', name='unique_booking_session'),
    )
    op.create_index('idx_guest_sessions_property_id', 'guest_sessions', ['property_id'])
    op.create_index('idx_guest_sessions_booking_id', 'guest_sessions', ['booking_id'])
    op.create_index('idx_guest_sessions_access_code', 'guest_sessions', ['access_code'], unique=True)
    op.create_index('idx_guest_sessions_status', 'guest_sessions', ['status'])
    op.create_index('idx_guest_sessions_expires_at', 'guest_sessions', ['expires_at'])

    # Create messages table
    op.create_table(
        'messages',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('guest_session_id', postgresql.UUID(as_uuid=True), nullable=False),

        # Message content
        sa.Column('sender', sa.String(20), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),

        # AI metadata
        sa.Column('confidence', sa.Integer(), nullable=True),
        sa.Column('knowledge_item_ids', postgresql.JSONB(), nullable=False, server_default='[]'),

        # Rich content
        sa.Column('rich_content', postgresql.JSONB(), nullable=True),

        # Lifecycle
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['guest_session_id'], ['guest_sessions.id'], ondelete='CASCADE'),
    )
    op.create_index('idx_messages_guest_session_id', 'messages', ['guest_session_id'])
    op.create_index('idx_messages_created_at', 'messages', ['created_at'])
    op.create_index('idx_messages_sender', 'messages', ['sender'])


def downgrade() -> None:
    op.drop_table('messages')
    op.drop_table('guest_sessions')
    op.drop_table('bookings')
