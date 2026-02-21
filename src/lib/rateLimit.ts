const hits = new Map<string, { count: number; reset: number }>()

export function rateLimit(key: string, limit = 10, windowMs = 60_000) {
  const now = Date.now()
  const entry = hits.get(key)
  
  if (!entry || now > entry.reset) {
    hits.set(key, { count: 1, reset: now + windowMs })
    return { ok: true }
  }
  
  entry.count += 1
  if (entry.count > limit) {
    return { 
      ok: false, 
      retryAfter: Math.ceil((entry.reset - now) / 1000) 
    }
  }
  
  return { ok: true }
}

export function getClientIP(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const realIP = req.headers.get('x-real-ip')
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  if (realIP) {
    return realIP
  }
  
  return 'unknown'
}
