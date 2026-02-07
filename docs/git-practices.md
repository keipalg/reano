# Git Practices

This document outlines the Git practices for our project, including branch naming conventions, commit message formats, and pull request guidelines. Adhering to these practices will help maintain a clean and organized Git history, making it easier for everyone to understand the context of changes and collaborate effectively.

## General Guidelines

- **Ensure Local Branches are Up-to-Date**: Before creating a new branch, make sure to pull the latest changes from `main`.
  ```
  git pull [origin main]
  ```
 - **Include ClickUp Task IDs**: Always include the ClickUp task ID in your branch names, commit messages, and pull request titles.
  - **Make Specific Commits**: Each commit should represent a single logical change. Avoid bundling multiple unrelated changes into one commit, as this can make it harder to review and understand the history.
  - **Squash Commits Before Merging**: When working on a feature branch, it's common to have multiple commits that represent incremental changes. Before merging into the main branch, consider squashing these commits into a single commit that represents the entire feature or fix. This helps maintain a cleaner commit history.
    ```
    git rebase -i HEAD~[n]
    ```

## Naming Conventions for Branches, Commits, and Pull Requests

ClickUp uses alphanumeric task IDs in the format `CU-TASKID` (e.g., `CU-86bq6rz9p`). Include this ID in your branch names, commits, and PRs to automatically link GitHub activity to ClickUp tasks.

---

## Quick Reference


| Type              | Format                      | Example                                       |
| ------------------- | ----------------------------- | ----------------------------------------------- |
| **Branches**      |                             |                                               |
| Feature           | `feature-CU-TASKID-summary` | `feature-CU-86bq6rz9p-add-login-page`         |
| Development       | `dev-CU-TASKID-summary`     | `dev-CU-86bq6rz9p-update-api-endpoint`        |
| Bugfix            | `bugfix-CU-TASKID-summary`  | `bugfix-CU-86bq6rz9p-fix-dashboard-chart`     |
| **Commits**       |                             |                                               |
| All Types         | `CU-TASKID - summary`       | `CU-86bq6rz9p - Implement user setup flow`    |
| **Pull Requests** |                             |                                               |
| All Types         | `CU-TASKID - summary`       | `CU-86bq6rz9p - Add user authentication flow` |

---

## 1. Branch Naming

**Format:** `<type>-CU-TASKID-short-summary`

### Feature Branches

User Stories / New Features

```bash
feature-CU-TASKID-short-summary
```

**Example:**

```bash
feature-CU-86bq6rz9p-add-login-page
```

### Development Branches

Non-Story Development Work

```bash
dev-CU-TASKID-short-summary
```

**Example:**

```bash
dev-CU-86bq6rz9p-update-api-endpoint
```

### Bugfix Branches

Bug Fixes

```bash
bugfix-CU-TASKID-short-summary
```

**Example:**

```bash
bugfix-CU-86bq6rz9p-fix-dashboard-chart
```

---

## 2. Commit Messages

**Format:** `CU-TASKID - Short summary`

**Examples:**

```git
CU-86bq6rz9p - Implement user setup flow screens
CU-86bq6rz9p - Fix sidebar menu item alignment
CU-86bq6rz9p - Update material schema for migration
CU-86bq6rz9p - Add unit tests for authentication service
```

---

## 3. Pull Requests

**Format:** `CU-TASKID - Short descriptive title`

**Examples:**

```markdown
CU-86bq6rz9p - Add user authentication flow
CU-86bq6rz9p - Fix dashboard chart rendering issue
CU-86bq6rz9p - Update API endpoint for user data
```
