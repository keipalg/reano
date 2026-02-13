# Database Practices

This document lists the practices we follow when working with our database. It covers topics such as schema design, migration strategies, and data management.

## Data Structures Update Workflow Overview

When we need to update our database schema, we follow a structured workflow to ensure that changes are made safely and efficiently. The steps are as follows:

1. After making changes in [schema.ts](../packages/db/src/db/schema.ts)
2. Generate migration: `pnpm db:generate`
3. **Review** the generated SQL and snapshot JSON files under `packages/db/drizzle/*` **carefully**.
4. Test on a copy of production data if possible (create a branch in Neon console).
    - `.env` file should be updated to point to the test branch in Neon console.
5. (After PR is merged) Run migration on production branch: `pnpm db:migrate`
