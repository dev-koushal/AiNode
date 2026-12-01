# Integration setup

The supported connections are Google (Gmail, Calendar, and YouTube) and Notion. Their OAuth credentials must stay in `backend/.env`; callback URLs must exactly match the provider dashboard configuration. YouTube uses the same Google OAuth client and adds read, analytics, upload, and video management scopes when the user connects YouTube.

Image analysis is a built-in capability and uses the server-side OpenAI API key. YouTube metadata drafting also uses that server-side key.
