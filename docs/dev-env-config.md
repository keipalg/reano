# Additional Development Environment Configuration
This document provides additional configuration details for setting up the development environment for the Reano project.

## `.env` File
The `.env` file is used to store environment variables that are required for the application to run properly. This file should be located in the following paths:
- For server related environment variables: [apps/server/.env](apps/server/.env)
- For client (Expo) related environment variables: [apps/client/.env](apps/client/.env)
- For connecting Neon with Drizzle: [packages/db/.env](packages/db/.env)

### Example Server `.env` File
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

## Example Client `.env` File
```env
EXPO_PUBLIC_API_BASE_URL=http://<YOUR_LOCAL_IP>:8080
EXPO_PUBLIC_ENABLE_AR=true
DEV_NAME=<YOUR_NAME>
```
Set the API base URL to your machine's local IP.  d
Find your local IP with ifconfig (use the inet address for your primary interface, e.g. en0 or wlan0). Using localhost will not work for Expo on a device/ Android emulator. Use the machine IP instead.

Add the following variable to the client .env to enable or disable AR features in the Expo app: EXPO_PUBLIC_ENABLE_AR=true

Add your name to the folliwing variable to set the bundle id dynamically: DEV_NAME=<YOUR_NAME>

## Example db package `.env` File
```env
DATABASE_URL="<your-database-url-here>"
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
