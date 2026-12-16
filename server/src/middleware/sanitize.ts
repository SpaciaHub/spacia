import { NextFunction, Request, Response } from 'express'

// Removes object keys that start with "$" or contain "." from request bodies, so values like
// {"$ne": null} can never be passed into a MongoDB query or update as operators.
function clean(value: unknown, depth = 0): unknown {
  if (depth > 20 || value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map((item) => clean(item, depth + 1))
  const out: Record<string, unknown> = {}
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') continue
    out[key] = clean(inner, depth + 1)
  }
  return out
}

export function stripMongoOperators(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === 'object') req.body = clean(req.body)
  next()
}
