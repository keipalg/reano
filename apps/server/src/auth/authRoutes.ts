import { Hono } from 'hono'
import { db } from '../db/dbClient.js'
import * as v from 'valibot'
import { sValidator } from '@hono/standard-validator'
import { AuthService } from './authService.js';

const authRoutes = new Hono()

const loginSchema = v.object({
  userId: v.string(),
  password: v.string()
})

authRoutes.post('/signup', sValidator('json', loginSchema), async (c) => {
  const { userId, password } = await c.req.valid('json');
  try {
    db.transaction(async (tx) => {
      const authService = new AuthService(tx);
      await authService.signUp(userId, password);
    })
    return c.json({ message: `Signup attempt for user ${userId}` });
  } catch {
    return c.json({ error: 'User creation failed' }, 500);
  }
})

authRoutes.post('/login', sValidator('json', loginSchema), async (c) => {
  const { userId, password } = await c.req.valid('json');
  try {
    db.transaction(async (tx) => {
      const authService = new AuthService(tx);
      await authService.login(userId, password);
    })
    return c.json({ message: `Login Succeeded for user ${userId}` });
  } catch {
    return c.json({ error: 'Login failed' }, 500);
  }
})

export default authRoutes;