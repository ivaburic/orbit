import { google } from 'googleapis'
import { createServiceClient } from '@/lib/supabase/server'

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
)

/** URL to redirect user to for Gmail consent */
export function getGmailAuthUrl(userId: string): string {
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile',
    ],
    state: userId,   // passed back in callback to identify user
  })
}

/** Exchange code for tokens and store in DB */
export async function handleGmailCallback(code: string, userId: string) {
  const { tokens } = await oauth2Client.getToken(code)
  const supabase = createServiceClient()

  await supabase.from('gmail_tokens').upsert({
    user_id:       userId,
    access_token:  tokens.access_token!,
    refresh_token: tokens.refresh_token!,
    expiry_date:   tokens.expiry_date ?? null,
    scope:         tokens.scope ?? null,
  })

  await supabase
    .from('profiles')
    .update({ gmail_connected: true })
    .eq('id', userId)

  return tokens
}

/** Build an authenticated Gmail client for a user */
export async function getGmailClient(userId: string) {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('gmail_tokens')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !data) throw new Error('No Gmail tokens found for user')

  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  )
  client.setCredentials({
    access_token:  data.access_token,
    refresh_token: data.refresh_token,
    expiry_date:   data.expiry_date,
  })

  // Auto-refresh and persist new token if needed
  client.on('tokens', async (newTokens) => {
    if (newTokens.access_token) {
      await supabase
        .from('gmail_tokens')
        .update({
          access_token: newTokens.access_token,
          expiry_date:  newTokens.expiry_date ?? null,
        })
        .eq('user_id', userId)
    }
  })

  return google.gmail({ version: 'v1', auth: client })
}
