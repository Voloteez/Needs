# NEEDS Plugin Setup Guide

This guide helps you set up the wshobson/agents plugins for enhanced Claude Code capabilities.

## Quick Start

Run these commands in Claude Code to set up the plugin marketplace:

```bash
# 1. Add the plugin marketplace
/plugin marketplace add wshobson/agents

# 2. Install recommended plugins for NEEDS
/plugin install python-development
/plugin install typescript-development
/plugin install full-stack-orchestration
/plugin install llm-applications
/plugin install security-audit
/plugin install database-development
/plugin install api-development
```

## Plugin Usage

### Python Development
For FastAPI routes, Pydantic schemas, SQLAlchemy models:
```
/python-development:implement-feature
/python-development:refactor
/python-development:add-tests
```

### TypeScript Development
For React components, hooks, API clients:
```
/typescript-development:component
/typescript-development:hook
/typescript-development:type-check
```

### Full-Stack Orchestration
For features that touch both backend and frontend:
```
/full-stack-orchestration:full-stack-feature
/full-stack-orchestration:api-endpoint
```

### LLM Applications
For Gemini integration, prompts, RAG:
```
/llm-applications:prompt-engineer
/llm-applications:rag-optimize
/llm-applications:embedding-search
```

### Security Audit
For tenant isolation, auth, input validation:
```
/security-audit:security-review
/security-audit:tenant-isolation-check
/security-audit:input-validation
```

### Database Development
For PostgreSQL, Alembic migrations, queries:
```
/database-development:migration
/database-development:optimize-query
/database-development:add-index
```

## Custom Commands (in .claude/commands.json)

These project-specific commands are pre-configured:

| Command | Purpose |
|---------|---------|
| `security-check` | Audit tenant isolation and security |
| `api-sync` | Verify frontend/backend contract alignment |
| `gemini-review` | Review AI prompts and integration |
| `knowledge-search-upgrade` | Plan semantic search upgrade |
| `full-stack-feature` | Implement cross-layer features |
| `migration-create` | Safely create Alembic migrations |

## Model Strategy

The plugins use a three-tier model strategy:

| Tier | Model | Use Case |
|------|-------|----------|
| Critical | Opus | Architecture decisions, security reviews |
| Standard | Sonnet | Feature implementation, code review |
| Fast | Haiku | Quick fixes, simple queries |

## Integration with NEEDS

The plugins are configured to:
1. Read specs from `docs/prompt-engine/` before implementation
2. Enforce tenant isolation (user_id scoping) per CLAUDE.md
3. Follow API contracts in 04-architecture.md
4. Use Pydantic schemas for validation
