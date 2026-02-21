import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { prisma } from './db'
import bcrypt from 'bcryptjs'

export const { auth, handlers, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt' },
  providers: [
    Credentials({
      name: 'Credentials',
      credentials: { 
        email: { label: "Email", type: "email" }, 
        password: { label: "Password", type: "password" } 
      },
      async authorize(creds) {
        const email = String(creds?.email || '').toLowerCase().trim()
        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) return null
        const ok = await bcrypt.compare(String(creds?.password || ''), user.passwordHash)
        if (!ok) return null
        return { 
          id: user.id, 
          email: user.email, 
          name: user.handle, 
          isModerator: user.isModerator 
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.isModerator = (user as any).isModerator
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id
        (session.user as any).isModerator = token.isModerator
      }
      return session
    }
  },
  pages: { signIn: '/signin' }
})
