export default defineEventHandler(async (event) => {
  const origin = getHeader(event, 'origin')

  const allowedOrigins = [
    'http://localhost:3000',
    'https://maskan.example.com',
  ]

  if (import.meta.dev || allowedOrigins.includes(origin || '')) {
    setHeader(event, 'Access-Control-Allow-Origin', origin || '*')
  }

  setHeader(event, 'Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  setHeader(event, 'Access-Control-Allow-Headers', 'Content-Type, Authorization')
  setHeader(event, 'Access-Control-Allow-Credentials', 'true')

  if (event.method === 'OPTIONS') {
    event.node.res.statusCode = 204
    event.node.res.statusMessage = 'No Content'
    return
  }
})