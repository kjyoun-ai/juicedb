import { prisma } from '@/lib/db'
import { userSignupSchema } from '@/lib/validations'
import bcrypt from 'bcryptjs'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = userSignupSchema.safeParse(body)
    
    if (!parsed.success) {
      return new Response(JSON.stringify(parsed.error.flatten()), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const { email, handle, password } = parsed.data

    // Check if email or handle already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          { handle: handle.toLowerCase() }
        ]
      }
    })

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        return new Response(JSON.stringify({ error: 'Email already exists' }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        })
      } else {
        return new Response(JSON.stringify({ error: 'Username already exists' }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        })
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10)

    // Create user
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        handle: handle.toLowerCase(),
        passwordHash,
        isModerator: false,
        reputation: 0
      }
    })

    // Return user without password hash
    const { passwordHash: _, ...userWithoutPassword } = user
    
    return Response.json(userWithoutPassword, { status: 201 })
  } catch (error) {
    console.error('Error creating user:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
