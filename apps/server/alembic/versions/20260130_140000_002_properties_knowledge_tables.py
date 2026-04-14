"""Properties and knowledge tables

Revision ID: 002
Revises: 001
Create Date: 2026-01-30 14:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '002'
down_revision: Union[str, None] = '001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create properties table
    op.create_table(
        'properties',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('host_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('hospitable_property_id', sa.String(255), nullable=False),

        # Basic Info
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('display_name', sa.String(255), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('property_type', sa.String(50), nullable=True),

        # Location
        sa.Column('address_street', sa.String(255), nullable=True),
        sa.Column('address_city', sa.String(100), nullable=True),
        sa.Column('address_state', sa.String(100), nullable=True),
        sa.Column('address_country', sa.String(100), nullable=False),
        sa.Column('address_postal_code', sa.String(20), nullable=True),
        sa.Column('latitude', sa.Numeric(10, 8), nullable=True),
        sa.Column('longitude', sa.Numeric(11, 8), nullable=True),

        # Details
        sa.Column('bedrooms', sa.Integer(), nullable=True),
        sa.Column('bathrooms', sa.Numeric(3, 1), nullable=True),
        sa.Column('max_guests', sa.Integer(), nullable=True),
        sa.Column('amenities', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('house_rules', sa.Text(), nullable=True),

        # Images
        sa.Column('photo_url', sa.String(500), nullable=True),
        sa.Column('photos', postgresql.JSONB(), nullable=False, server_default='[]'),

        # Check-in/out
        sa.Column('check_in_time', sa.Time(), nullable=True),
        sa.Column('check_out_time', sa.Time(), nullable=True),
        sa.Column('check_in_instructions', sa.Text(), nullable=True),
        sa.Column('check_out_instructions', sa.Text(), nullable=True),

        # Guest Access
        sa.Column('guest_link_code', sa.String(20), nullable=True),
        sa.Column('qr_code_url', sa.String(500), nullable=True),

        # NEEDS Status
        sa.Column('is_selected', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('status', sa.String(20), nullable=False, server_default='not_activated'),
        sa.Column('is_enabled', sa.Boolean(), nullable=False, server_default='true'),

        # AI Settings
        sa.Column('ai_tone', sa.String(20), nullable=False, server_default='friendly'),
        sa.Column('confidence_threshold', sa.Integer(), nullable=False, server_default='70'),
        sa.Column('always_escalate_topics', postgresql.JSONB(), nullable=False, server_default='[]'),

        # Metrics
        sa.Column('knowledge_completeness', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('ai_confidence_avg', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_questions', sa.Integer(), nullable=False, server_default='0'),

        # Sync
        sa.Column('last_synced_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('sync_error', sa.Text(), nullable=True),

        # Lifecycle
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['host_id'], ['hosts.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('host_id', 'hospitable_property_id', name='unique_hospitable_property'),
    )
    op.create_index('idx_properties_host_id', 'properties', ['host_id'])
    op.create_index('idx_properties_guest_link_code', 'properties', ['guest_link_code'], unique=True)
    op.create_index('idx_properties_status', 'properties', ['status'])
    op.create_index('idx_properties_is_selected', 'properties', ['is_selected'])
    op.create_index('idx_properties_location', 'properties', ['latitude', 'longitude'])

    # Create knowledge_items table
    op.create_table(
        'knowledge_items',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('property_id', postgresql.UUID(as_uuid=True), nullable=False),

        # Content
        sa.Column('question', sa.Text(), nullable=False),
        sa.Column('answer', sa.Text(), nullable=True),

        # Classification
        sa.Column('category', sa.String(50), nullable=False),
        sa.Column('is_required', sa.Boolean(), nullable=False, server_default='false'),

        # Source
        sa.Column('source', sa.String(50), nullable=False, server_default='ai_generated'),

        # Media
        sa.Column('media', postgresql.JSONB(), nullable=False, server_default='[]'),

        # Usage tracking
        sa.Column('times_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_used_at', sa.DateTime(timezone=True), nullable=True),

        # Lifecycle
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['property_id'], ['properties.id'], ondelete='CASCADE'),
    )
    op.create_index('idx_knowledge_items_property_id', 'knowledge_items', ['property_id'])
    op.create_index('idx_knowledge_items_category', 'knowledge_items', ['category'])
    op.create_index('idx_knowledge_items_is_required', 'knowledge_items', ['is_required'])

    # Create knowledge_gaps table
    op.create_table(
        'knowledge_gaps',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('property_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('guest_session_id', postgresql.UUID(as_uuid=True), nullable=True),

        # Question
        sa.Column('question', sa.Text(), nullable=False),

        # Tracking
        sa.Column('attempts', sa.Integer(), nullable=False, server_default='1'),

        # Resolution
        sa.Column('resolved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('resolved_knowledge_item_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),

        # Lifecycle
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),

        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['property_id'], ['properties.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['resolved_knowledge_item_id'], ['knowledge_items.id'], ondelete='SET NULL'),
    )
    op.create_index('idx_knowledge_gaps_property_id', 'knowledge_gaps', ['property_id'])
    op.create_index('idx_knowledge_gaps_resolved', 'knowledge_gaps', ['resolved'])
    op.create_index('idx_knowledge_gaps_created_at', 'knowledge_gaps', ['created_at'])


def downgrade() -> None:
    op.drop_table('knowledge_gaps')
    op.drop_table('knowledge_items')
    op.drop_table('properties')
