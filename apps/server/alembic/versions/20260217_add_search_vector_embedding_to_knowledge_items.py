"""Add search_vector and embedding columns to knowledge_items

Adds the two critical columns for the three-tier knowledge search system:
- search_vector: TSVECTOR generated column for full-text search (Tier 1)
- embedding: VECTOR(768) for Gemini semantic search via pgvector (Tier 2)

Plus GIN and ivfflat indexes per 03-domain-model spec.

Revision ID: 009_search_vectors
Revises: c7e455933982
Create Date: 2026-02-17 23:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '009_search_vectors'
down_revision: Union[str, None] = '20260215_password_hash_hosts'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add search_vector as a generated TSVECTOR column
    # Weight A = question (more important), Weight B = answer
    op.execute("""
        ALTER TABLE knowledge_items
        ADD COLUMN search_vector TSVECTOR
        GENERATED ALWAYS AS (
            setweight(to_tsvector('english', coalesce(question, '')), 'A') ||
            setweight(to_tsvector('english', coalesce(answer, '')), 'B')
        ) STORED
    """)

    # Add embedding column for pgvector semantic search (768-dim Gemini embeddings)
    op.execute("""
        ALTER TABLE knowledge_items
        ADD COLUMN embedding vector(768)
    """)

    # GIN index on search_vector for fast full-text search
    op.execute("""
        CREATE INDEX idx_knowledge_items_search
        ON knowledge_items USING GIN(search_vector)
    """)

    # ivfflat index on embedding for fast approximate nearest-neighbor search
    # Note: ivfflat requires data to build; with empty table, use lists=1
    # Re-create with lists=100 once table has >1000 rows
    op.execute("""
        CREATE INDEX idx_knowledge_items_embedding
        ON knowledge_items USING ivfflat (embedding vector_cosine_ops)
        WITH (lists = 100)
    """)


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_knowledge_items_embedding")
    op.execute("DROP INDEX IF EXISTS idx_knowledge_items_search")
    op.execute("ALTER TABLE knowledge_items DROP COLUMN IF EXISTS embedding")
    op.execute("ALTER TABLE knowledge_items DROP COLUMN IF EXISTS search_vector")
