import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../lib/prisma'
import { createRateLimiter, getIP } from '../../../../lib/rateLimit'
import { getSessionSecret, runnerSessionOptions, type RunnerSessionData } from '../../../../lib/session'

export const dynamic = 'force-dynamic'

// Max 10 login requests per 10 minutes per IP
const claimLimiter = createRateLimiter(10 * 60 * 1000, 10, 'runner-claim')

export async function POST(req: NextRequest) {
  const ip = getIP(req)
  const rateCheck = await claimLimiter.check(ip)
  if (!rateCheck.allowed) {
    return NextResponse.json({ error: 'Too many requests. Please try again in a few minutes.' }, { status: 429 })
  }

  const secret = getSessionSecret()
  if (!secret || secret.length < 32) {
    return NextResponse.json({ error: 'Session configuration error' }, { status: 500 })
  }

  try {
    const body = await req.json().catch(() => null)
    const runnerId = typeof body?.runnerId === 'string' ? body.runnerId.trim() : null
    if (!runnerId) {
      return NextResponse.json({ error: 'Missing runner ID' }, { status: 400 })
    }

    const runner = await prisma.user.findUnique({
      where: { id: runnerId },
      select: { id: true, name: true },
    })

    if (!runner) {
      return NextResponse.json({ error: 'Runner not found' }, { status: 404 })
    }

    // Set signed session cookie so runner has full dashboard ownership & log access
    const session = await getIronSession<RunnerSessionData>(await cookies(), {
      ...runnerSessionOptions,
      password: secret,
    })
    session.runnerId = runner.id
    await session.save()

    return NextResponse.json({
      success: true,
      runner: { id: runner.id, name: runner.name },
    })
  } catch (error: any) {
    console.error('Runner profile claim failed:', error)
    return NextResponse.json({ error: 'Failed to access runner profile' }, { status: 500 })
  }
}
