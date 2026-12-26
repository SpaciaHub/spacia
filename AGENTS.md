# Spacia Engineering Instructions

## Founder Education

The founder is actively learning software engineering through the development of Spacia.

Every significant feature must be understandable, maintainable and independently reviewable by the founder.

## Mandatory Feature Documentation

Whenever implementing or substantially modifying a feature, create or update its documentation in `docs/features/`.

Every feature must document:

1. Architecture and design rationale.
2. Files created or modified and their responsibilities.
3. End-to-end data flow.
4. Database changes and data relationships.
5. Failure modes and edge cases.
6. Security, privacy and authorization considerations.
7. Testing and debugging procedures.
8. Alternatives considered and their tradeoffs.

Include relevant file paths, function names and diagrams.

## Engineering Standards

- Follow existing architecture and repository conventions.
- Prefer the simplest maintainable implementation.
- Avoid unnecessary dependencies.
- Explain significant architectural changes.
- Preserve existing functionality.
- Validate external inputs.
- Enforce permissions on the server.
- Protect private user information.
- Never expose secrets in documentation.
- Add appropriate tests for meaningful behaviour changes.

## Independent Review

Before completing a feature:

- Review the complete diff.
- Check business logic and edge cases.
- Check permissions and data integrity.
- Run applicable tests and validation.
- Report anything that could not be verified.
- Identify potential regressions.
- Resolve issues introduced by the implementation.

## Documentation Maintenance

Keep these documents current when relevant:

- `SPACIA_CONTEXT.md`
- `docs/FEATURE_INVENTORY.md`
- `docs/ARCHITECTURE.md`
- `docs/DATABASE.md`
- `docs/ENGINEERING_DECISIONS.md`
- `docs/TECHNICAL_DEBT.md`
- `docs/LEARNING_ROADMAP.md`

## Completion Report

Every significant implementation must conclude with:

- What was implemented
- Why this implementation was chosen
- Files changed
- How it works
- Database impact
- Tests performed and results
- Remaining limitations
- Documentation updated
- What the founder should learn
- One practical exercise for the founder

Do not claim successful verification without evidence.

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
