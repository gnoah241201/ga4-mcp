/**
 * One-time script to get a Google OAuth refresh token.
 * Run: node scripts/get-token.mjs
 */

import { createServer } from 'http'
import { createInterface } from 'readline'
import { google } from 'googleapis'

const PORT = 3456
const REDIRECT_URI = `http://localhost:${PORT}`
const SCOPES = ['https://www.googleapis.com/auth/analytics.readonly']

const rl = createInterface({ input: process.stdin, output: process.stdout })
const ask = (q) => new Promise(resolve => rl.question(q, resolve))

console.log('\n=== GA4 MCP — OAuth Token Setup ===\n')
console.log('Cần: Client ID và Client Secret từ Google Cloud Console')
console.log('(APIs & Services → Credentials → OAuth 2.0 Client IDs → Desktop app)\n')

const clientId = await ask('Client ID: ')
const clientSecret = await ask('Client Secret: ')

const oauth2Client = new google.auth.OAuth2(clientId.trim(), clientSecret.trim(), REDIRECT_URI)

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: SCOPES,
  prompt: 'consent',
})

console.log('\nMở URL này trong trình duyệt (dùng account đã có quyền GA4):\n')
console.log(authUrl)
console.log('\nĐang chờ Google redirect về localhost...')

const code = await new Promise((resolve, reject) => {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', REDIRECT_URI)
    const code = url.searchParams.get('code')
    const error = url.searchParams.get('error')

    if (error) {
      res.writeHead(400)
      res.end(`<h2>Lỗi: ${error}</h2>`)
      server.close()
      reject(new Error(error))
      return
    }

    if (code) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end('<h2>✓ Thành công! Bạn có thể đóng tab này.</h2>')
      server.close()
      resolve(code)
    }
  })

  server.listen(PORT, () => {
    console.log(`(Server đang lắng nghe tại ${REDIRECT_URI})`)
  })
})

const { tokens } = await oauth2Client.getToken(code)

console.log('\n✓ Thêm các dòng này vào file .env:\n')
console.log(`GOOGLE_CLIENT_ID=${clientId.trim()}`)
console.log(`GOOGLE_CLIENT_SECRET=${clientSecret.trim()}`)
console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`)
console.log('\nXóa dòng GOOGLE_APPLICATION_CREDENTIALS nếu còn trong .env.\n')

rl.close()
