import FarmingEvent from '@/models/FarmingEvent';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { connectMongoose, isMongoConfigured } from '@/lib/mongodb';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rateLimit';
import { logApiEvent, sanitizeText, toPublicError } from '@/lib/security/sanitize';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const searchParams = new URL(request.url).searchParams;
  const userId = sanitizeText(searchParams.get('userId'), 80);
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  if (!userId) {
    return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json([], { status: 200 });
  }

  try {
    await connectMongoose();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: Record<string, any> = { userId };

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
        query.date = { $gte: start, $lte: end };
      }
    }

    const events = await FarmingEvent.find(query).sort({ date: 1 }).limit(200);
    return NextResponse.json(events, { status: 200 });
  } catch (error) {
    logApiEvent('error', '/api/calendar/events', 'GET failed', {
      error: toPublicError(error, 'db_error'),
    });
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 503 });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const rateLimit = checkRateLimit(request, {
    bucket: 'calendar-events-post',
    limit: 30,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: 'Calendar database is not configured in this environment.' },
      { status: 503 }
    );
  }

  try {
    await connectMongoose();

    const body = await request.json();
    const userId = sanitizeText(body?.userId, 80);
    const title = sanitizeText(body?.title, 140);
    const dateVal = body?.date ? new Date(body.date) : null;

    if (!userId || !title || !dateVal || Number.isNaN(dateVal.getTime())) {
      return NextResponse.json(
        { error: 'Valid userId, title, and date are required' },
        { status: 400 }
      );
    }

    const event = new FarmingEvent({
      userId,
      title,
      date: dateVal,
      description: sanitizeText(body?.description, 500),
      category: sanitizeText(body?.category, 40) || 'other',
      startTime: sanitizeText(body?.startTime, 10),
      endTime: sanitizeText(body?.endTime, 10),
      priority: sanitizeText(body?.priority, 20) || 'medium',
      notes: sanitizeText(body?.notes, 500),
      tags: Array.isArray(body?.tags) ? body.tags.slice(0, 10).map((t: unknown) => sanitizeText(t, 30)) : [],
      reminder: Boolean(body?.reminder),
      reminderTime: sanitizeText(body?.reminderTime, 10),
    });

    await event.save();
    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    logApiEvent('error', '/api/calendar/events', 'POST failed', {
      error: toPublicError(error, 'db_create_failed'),
    });
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}
