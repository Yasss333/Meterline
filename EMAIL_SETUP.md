# Report email setup

Set email variables on the Express backend. Keep passwords and tokens out of Git and Vercel frontend variables.

## Local development

Set `EMAIL_TRANSPORT=gmail-smtp`, `GMAIL_ADDRESS` to your sending Gmail address, and `GMAIL_APP_PASSWORD` to an [App Password](https://support.google.com/accounts/answer/185833) for that account in the root `.env.local`. Restart the server.

## Free Render deployment

1. Enable the Gmail API in Google Cloud and create an OAuth client. Authorize the sending Gmail account with the `https://www.googleapis.com/auth/gmail.send` scope and offline access to obtain a refresh token. For an OAuth app in external Testing mode, add the sender as a test user and expect the refresh token to expire after seven days.
2. Add `EMAIL_TRANSPORT=gmail-api`, `GMAIL_ADDRESS`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, and `GMAIL_REFRESH_TOKEN` to the Render backend environment. Set `SERVER_PUBLIC_URL` to the backend’s public HTTPS URL. Apply the settings and redeploy.
3. Create a report, enter a test recipient address, and check that the resulting email arrives and opens the correct saved report. The visitor supplies an email address and needs no Google authorization.

Existing deployments can keep `EMAIL_TRANSPORT=resend` with their current Resend settings.
