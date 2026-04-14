"""Add remaining tables per 03-domain-model.md.

Tables added:
- trip_preferences
- reviews
- recommendations
- recommendation_cache
- billable_records
- emergency_incidents
- sync_logs
- audit_logs

Also enables pgvector extension for semantic search.

Revision ID: 005_remaining_tables
Revises: 004_escalations
Create Date: 2026-02-01 10:00:00.000000
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '005_remaining_tables'
down_revision = '004_escalations'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Enable pgvector extension for semantic search
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    # trip_preferences table
    op.create_table(
        'trip_preferences',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('guest_session_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('guest_sessions.id', ondelete='CASCADE'),
                  nullable=False, unique=True),
        sa.Column('trip_type', sa.String(50), nullable=True),
        sa.Column('interests', postgresql.JSONB, nullable=False, server_default='[]'),
        sa.Column('budget', sa.String(20), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index('idx_trip_preferences_session', 'trip_preferences', ['guest_session_id'])

    # reviews table
    op.create_table(
        'reviews',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('property_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('properties.id', ondelete='CASCADE'), nullable=False),
        sa.Column('stay_month', sa.Integer, nullable=False),
        sa.Column('stay_year', sa.Integer, nullable=False),
        sa.Column('rating', sa.Integer, nullable=False),
        sa.Column('comment', sa.Text, nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint('stay_month >= 1 AND stay_month <= 12', name='valid_month'),
        sa.CheckConstraint('rating >= 1 AND rating <= 5', name='valid_rating'),
    )
    op.create_index('idx_reviews_property', 'reviews', ['property_id'])
    op.create_index('idx_reviews_rating', 'reviews', ['rating'])
    op.create_index('idx_reviews_created', 'reviews', ['created_at'])

    # recommendations table (host-curated)
    op.create_table(
        'recommendations',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('property_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('properties.id', ondelete='CASCADE'), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('category', sa.String(50), nullable=False),
        sa.Column('description', sa.Text, nullable=True),
        sa.Column('address', sa.String(500), nullable=True),
        sa.Column('latitude', sa.Numeric(10, 8), nullable=True),
        sa.Column('longitude', sa.Numeric(11, 8), nullable=True),
        sa.Column('price_level', sa.String(10), nullable=True),
        sa.Column('phone', sa.String(50), nullable=True),
        sa.Column('website', sa.String(500), nullable=True),
        sa.Column('photo_url', sa.String(500), nullable=True),
        sa.Column('host_notes', sa.Text, nullable=True),
        sa.Column('display_order', sa.Integer, server_default='0', nullable=False),
        sa.Column('is_featured', sa.Boolean, server_default='false', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('idx_recommendations_property', 'recommendations', ['property_id'])
    op.create_index('idx_recommendations_category', 'recommendations', ['category'])

    # recommendation_cache table
    op.create_table(
        'recommendation_cache',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('area_lat', sa.Numeric(6, 3), nullable=False),
        sa.Column('area_lng', sa.Numeric(6, 3), nullable=False),
        sa.Column('search_params_hash', sa.String(64), nullable=False),
        sa.Column('search_params', postgresql.JSONB, nullable=False),
        sa.Column('source', sa.String(50), nullable=False),
        sa.Column('results', postgresql.JSONB, nullable=False),
        sa.Column('result_count', sa.Integer, server_default='0', nullable=False),
        sa.Column('fetched_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint('area_lat', 'area_lng', 'search_params_hash', 'source',
                           name='unique_area_search'),
    )
    op.create_index('idx_recommendation_cache_area', 'recommendation_cache', ['area_lat', 'area_lng'])
    op.create_index('idx_recommendation_cache_expires', 'recommendation_cache', ['expires_at'])
    op.create_index('idx_recommendation_cache_hash', 'recommendation_cache', ['search_params_hash'])

    # billable_records table
    op.create_table(
        'billable_records',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('property_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('properties.id', ondelete='CASCADE'), nullable=False),
        sa.Column('host_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('hosts.id', ondelete='CASCADE'), nullable=False),
        sa.Column('billing_year', sa.Integer, nullable=False),
        sa.Column('billing_month', sa.Integer, nullable=False),
        sa.Column('triggered_by_booking_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('bookings.id', ondelete='SET NULL'), nullable=True),
        sa.Column('property_name', sa.String(255), nullable=False),
        sa.Column('triggered_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint('property_id', 'billing_year', 'billing_month',
                           name='unique_property_billing_period'),
        sa.CheckConstraint('billing_month >= 1 AND billing_month <= 12', name='valid_billing_month'),
    )
    op.create_index('idx_billable_records_host', 'billable_records', ['host_id'])
    op.create_index('idx_billable_records_period', 'billable_records', ['billing_year', 'billing_month'])
    op.create_index('idx_billable_records_property', 'billable_records', ['property_id'])

    # emergency_incidents table
    op.create_table(
        'emergency_incidents',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('property_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('properties.id', ondelete='CASCADE'), nullable=False),
        sa.Column('guest_session_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('guest_sessions.id', ondelete='SET NULL'), nullable=True),
        sa.Column('incident_type', sa.String(50), nullable=False),
        sa.Column('trigger_keywords', postgresql.JSONB, server_default='[]', nullable=False),
        sa.Column('guest_message', sa.Text, nullable=True),
        sa.Column('ai_response', sa.Text, nullable=True),
        sa.Column('emergency_numbers_shown', postgresql.JSONB, server_default='[]', nullable=False),
        sa.Column('host_notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('host_notification_channels', postgresql.JSONB, server_default='[]', nullable=False),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_notes', sa.Text, nullable=True),
        sa.Column('was_false_alarm', sa.Boolean, nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index('idx_emergency_incidents_property', 'emergency_incidents', ['property_id'])
    op.create_index('idx_emergency_incidents_type', 'emergency_incidents', ['incident_type'])
    op.create_index('idx_emergency_incidents_created', 'emergency_incidents', ['created_at'])

    # sync_logs table
    op.create_table(
        'sync_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('host_id', postgresql.UUID(as_uuid=True),
                  sa.ForeignKey('hosts.id', ondelete='CASCADE'), nullable=False),
        sa.Column('sync_type', sa.String(50), nullable=False),
        sa.Column('status', sa.String(20), nullable=False),
        sa.Column('properties_synced', sa.Integer, server_default='0', nullable=False),
        sa.Column('bookings_synced', sa.Integer, server_default='0', nullable=False),
        sa.Column('errors', postgresql.JSONB, server_default='[]', nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('duration_ms', sa.Integer, nullable=True),
    )
    op.create_index('idx_sync_logs_host', 'sync_logs', ['host_id'])
    op.create_index('idx_sync_logs_started', 'sync_logs', ['started_at'])

    # audit_logs table
    op.create_table(
        'audit_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('actor_type', sa.String(20), nullable=False),
        sa.Column('actor_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('action', sa.String(100), nullable=False),
        sa.Column('resource_type', sa.String(50), nullable=True),
        sa.Column('resource_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('details', postgresql.JSONB, nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.Text, nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index('idx_audit_logs_actor', 'audit_logs', ['actor_type', 'actor_id'])
    op.create_index('idx_audit_logs_action', 'audit_logs', ['action'])
    op.create_index('idx_audit_logs_resource', 'audit_logs', ['resource_type', 'resource_id'])
    op.create_index('idx_audit_logs_created_at', 'audit_logs', ['created_at'])


def downgrade() -> None:
    op.drop_table('audit_logs')
    op.drop_table('sync_logs')
    op.drop_table('emergency_incidents')
    op.drop_table('billable_records')
    op.drop_table('recommendation_cache')
    op.drop_table('recommendations')
    op.drop_table('reviews')
    op.drop_table('trip_preferences')
    op.execute("DROP EXTENSION IF EXISTS vector")
