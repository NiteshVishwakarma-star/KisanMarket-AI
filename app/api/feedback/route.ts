import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase, isMongoConfigured } from '@/lib/mongodb';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rateLimit';
import { logApiEvent, toPublicError } from '@/lib/security/sanitize';
import { parseFeedbackInput } from '@/lib/security/schemas';

export async function GET(): Promise<NextResponse> {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        summary: {
          totalResponses: 0,
          avgSatisfaction: null,
          avgUsefulness: null,
          avgLanguageClarity: null,
        },
        recent: [],
        databaseConfigured: false,
      },
      { status: 200 }
    );
  }

  try {
    const { db } = await connectToDatabase();
    const collection = db.collection('farmer_feedback');

    const docs = await collection
      .find({})
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    const total = await collection.countDocuments();
    const agg = await collection
      .aggregate([
        {
          $group: {
            _id: null,
            avgSatisfaction: { $avg: '$satisfaction' },
            avgUsefulness: { $avg: '$adviceUsefulness' },
            avgLanguageClarity: { $avg: '$languageClarity' },
          },
        },
      ])
      .toArray();

    const stats = agg[0];
    return NextResponse.json(
      {
        summary: {
          totalResponses: total,
          avgSatisfaction: stats ? Number(stats.avgSatisfaction.toFixed(1)) : null,
          avgUsefulness: stats ? Number(stats.avgUsefulness.toFixed(1)) : null,
          avgLanguageClarity: stats ? Number(stats.avgLanguageClarity.toFixed(1)) : null,
        },
        recent: docs.map((d) => ({
          id: d._id?.toString(),
          feature: d.feature,
          satisfaction: d.satisfaction,
          adviceUsefulness: d.adviceUsefulness,
          languageClarity: d.languageClarity,
          language: d.language,
          comments: d.comments || '',
          createdAt: d.createdAt,
        })),
        databaseConfigured: true,
      },
      { status: 200 }
    );
  } catch (error) {
    logApiEvent('error', '/api/feedback', 'Failed to load feedback', {
      error: toPublicError(error, 'feedback_fetch_failed'),
    });
    return NextResponse.json(
      { error: 'Unable to fetch feedback metrics right now.' },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const rateLimit = checkRateLimit(request, {
    bucket: 'feedback-post',
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 });
  }

  const parsed = parseFeedbackInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        error: 'Database is not configured on this environment. Saved locally on your device instead.',
        offlineSavedRecommended: true,
        databaseConfigured: false,
      },
      { status: 503 }
    );
  }

  try {
    const { db } = await connectToDatabase();
    const doc = {
      ...parsed.data,
      createdAt: new Date(),
    };
    const res = await db.collection('farmer_feedback').insertOne(doc);

    logApiEvent('info', '/api/feedback', 'Feedback recorded', {
      feature: parsed.data.feature,
      satisfaction: parsed.data.satisfaction,
    });

    return NextResponse.json(
      {
        id: res.insertedId.toString(),
        ...doc,
      },
      { status: 201 }
    );
  } catch (error) {
    logApiEvent('error', '/api/feedback', 'Failed to store feedback', {
      error: toPublicError(error, 'feedback_insert_failed'),
    });
    return NextResponse.json(
      {
        error: 'Feedback server storage failed. You can retry or keep it saved locally.',
        offlineSavedRecommended: true,
      },
      { status: 503 }
    );
  }
}
