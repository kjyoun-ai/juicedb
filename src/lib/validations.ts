import { z } from 'zod'

export const reviewSchema = z.object({
  juiceId: z.string().cuid(),
  rating: z.number().int().min(1).max(10),
  title: z.string().max(120).optional(),
  body: z.string().min(20).max(5000),
  purchaseVerified: z.boolean().optional(),
  deviceUsed: z.string().max(120).optional(),
  nicStrength: z.number().int().min(0).max(60).optional()
})

export const brandCreateSchema = z.object({
  name: z.string().min(2).max(60),
  country: z.string().max(60).optional(),
  website: z.string().url().optional()
})

export const juiceCreateSchema = z.object({
  brandId: z.string().cuid(),
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  vgRatio: z.number().int().min(0).max(100).optional(),
  pgRatio: z.number().int().min(0).max(100).optional(),
  nicTypes: z.array(z.enum(['freebase','salt'])).default(['freebase']),
  nicStrengths: z.array(z.number().int().min(0).max(60)).default([]),
  flavorSummary: z.string().max(180).optional()
})

export const userSignupSchema = z.object({
  email: z.string().email(),
  handle: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(8).max(100)
})

export const userSigninSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
})
