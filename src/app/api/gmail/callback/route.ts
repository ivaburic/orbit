import { NextRequest, NextResponse } from 'next/server'
import { handleGmailCallback } from '@/lib/gmail/client'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code   = searchParams.get('code')
  const userId = searchParams.get('state')   // we passed userId as state

  if (!code || !userId) {
    return NextResponse.redirect(
      new URL('/dashboard?error=gmail_failed', request.url)
    )
  }

  try {
    await handleGmailCallback(code, userId)
    // Kick off initial sync in the background
    fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/gmail/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    }).catch(() => {}) // fire-and-forget

    return NextResponse.redirect(
      new URL('/dashboard?connected=gmail', request.url)
    )
  } catch (err) {
    console.error('Gmail callback error:', err)
    return NextResponse.redirect(
      new URL('/dashboard?error=gmail_failed', request.url)
    )
  }
}
