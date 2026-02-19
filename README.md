# wmdd-capstone
A monorepo for the WMDD capstone project.

## Prerequisites

- Node.js 16+ (or a supported LTS)
- pnpm (recommended package manager for this mono-repo)

## Install dependencies
Run this from the repository root (this will use pnpm-workspace.yaml to install all workspace packages):
```sh
pnpm install
```
## Running the app
### Development

Start both the server and client in development mode:
```sh
pnpm dev
```

This uses [Turborepo](https://turbo.build/) to run all `dev` scripts in parallel.

- **Server**: http://localhost:3000
- **Client**: Follow the Expo instructions printed in the terminal

### Run individually

Server only:
```sh
pnpm --filter @reano/server dev
```

Client only:
```sh
pnpm --filter @reano/client start
```

#### Development (VS Code Tasks)
You can launch the dev server and client via VS Code tasks (defined in [.vscode/tasks.json](.vscode/tasks.json)):

- Run both services at once:
  - Command Palette → `Tasks: Run Task` → select **Start All Reano Dev Services**
  - This runs the compound task that depends on **Run Reano Dev Server** and **Run Reano Dev Client (Expo)**.
  - You can also use a Keyboard shortcut (<kbd>Shift</kbd> + <kbd>Command</kbd> + <kbd>B</kbd> on Mac by default) to start this task.

- Run individually:
  - Command Palette → `Tasks: Run Task` → select **Run Reano Dev Server** or **Run Reano Dev Client (Expo)**.

- Stop tasks:
  - Terminal → `Task` panel → click the stop button for the running task.


## Project structure

```
apps/
  server/    # Hono backend API
  client/    # Expo React Native app
packages/
  db/        # Drizzle ORM schema & migrations (Neon PostgreSQL)
```

## Additional Development Documentations
- [Git Practices](docs/git-practices.md): Guidelines for branch naming, commit messages, and pull request titles.
- [Database Practices](docs/database-practices.md): Best practices for database schema design, migrations, and data management.
- [Development Environment Configuration](docs/dev-env-config.md): Instructions for setting up environment variables and other configurations for local development.