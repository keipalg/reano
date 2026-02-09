# Additional Development Environment Configuration
This document provides additional configuration details for setting up the development environment for the Reano project.

## `.env` File
The `.env` file is used to store environment variables that are required for the application to run properly. This file should be located in the following paths:
- For server related environment variables: `apps/server/.env`
- For connecting Neon with Drizzle: `packages/db/.env`
### Example `.env` File
```env
# Database Configuration for Drizzle CLI
DATABASE_URL="<your-database-url-here>"

# JWT Configuration
# Used for authentication tokens in the server
JWT_SECRET="your-secret-key-here"

# Node Environment
NODE_ENV="development"

# Optional: Enable Drizzle query logging in development
LOGGER="true"

# AI API Keys
OPENAI_API_KEY=<your-openai-api-key-here>
REPLICATE_API_TOKEN=<your-replicate-api-token-here>
```

## Code Auto Formatting
The configuration for formatting is located under the `.vscode/settings.json` file in the root directory of the project. 
Example configuration:
```json
{
    "editor.defaultFormatter": "esbenp.prettier-vscode",
    "editor.formatOnSave": true
}
```
