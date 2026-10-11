export default defineEventHandler(async (event) => {
  const url = getRequestURL(event)

  if (url.pathname.startsWith('/api/')) {
    setResponseHeader(event, 'Content-Type', 'application/json')
  }
})
