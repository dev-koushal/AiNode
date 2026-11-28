# Backend setup notes

The API expects OAuth callback URLs to match the callback registered with each provider:

- GitHub: `${GITHUB_REDIRECT_URI}` → `/api/integrations/github/callback`
- Notion: `${NOTION_REDIRECT_URI}` → `/api/integrations/notion/callback`

Add these credentials to `backend/.env` to enable each connection:

- GitHub: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI`
- Notion: `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET`, `NOTION_REDIRECT_URI`

GitHub access is used only for reading issues assigned to the connected user. The OAuth App requests only `read:user`; it does not request the broad `repo` scope because that scope also grants repository write access. If private-repository issue access is required, configure a GitHub App with fine-grained read-only Issues permission.

Notion access is used only to search and read pages shared with the connected integration. Configure the Notion integration with read-content access only.
