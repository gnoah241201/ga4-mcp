import { google } from 'googleapis'

const SCOPES = ['https://www.googleapis.com/auth/analytics.readonly']

function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      'Missing env vars: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN. ' +
      'Run "node scripts/get-token.js" to get a refresh token.'
    )
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, 'http://localhost:3456')
  oauth2Client.setCredentials({ refresh_token: refreshToken })
  return oauth2Client
}

export function getDataClient() {
  return google.analyticsdata({ version: 'v1beta', auth: getOAuth2Client() })
}

export function getAdminClient() {
  return google.analyticsadmin({ version: 'v1beta', auth: getOAuth2Client() })
}

export function resolvePropertyId(propertyId?: string): string {
  const id = propertyId ?? process.env.GA4_DEFAULT_PROPERTY_ID
  if (!id) throw new Error('property_id is required (or set GA4_DEFAULT_PROPERTY_ID in env)')
  return `properties/${id}`
}
