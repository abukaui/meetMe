const extractBearerToken = (authHeader) => {
  if (!authHeader || typeof authHeader !== 'string') return null
  const match = authHeader.trim().match(/^Bearer\s+(.+)$/i)
  if (!match) return null
  const token = match[1].trim().replace(/^"(.*)"$/, '$1')
  return token || null
}

export default extractBearerToken
