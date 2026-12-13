import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { connectToDatabase, isMongoConfigured } from '@/lib/mongodb';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rateLimit';
import { logApiEvent, sanitizeText, toPublicError } from '@/lib/security/sanitize';

interface MessageDocument {
  _id?: ObjectId;
  content: string;
  createdAt: Date;
  replies: Array<{
    _id: ObjectId;
    content: string;
    createdAt: Date;
  }>;
}

export async function GET(): Promise<NextResponse> {
  if (!isMongoConfigured()) {
    return NextResponse.json([], { status: 200 });
  }

  try {
    const { db } = await connectToDatabase();

    const messages = await db
      .collection<MessageDocument>('messages')
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    const formattedMessages = messages.map((msg) => ({
      ...msg,
      _id: msg._id?.toString(),
      replies:
        msg.replies?.map((reply) => ({
          ...reply,
          _id: reply._id?.toString(),
        })) || [],
    }));

    return NextResponse.json(formattedMessages, { status: 200 });
  } catch (error) {
    logApiEvent('error', '/api/messages', 'Failed to fetch messages', {
      error: toPublicError(error, 'db_error'),
    });
    return NextResponse.json(
      { error: 'Community messages service is temporarily unavailable.' },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const rateLimit = checkRateLimit(request, {
    bucket: 'messages-post',
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: 'Community storage is not configured in this environment.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const content = sanitizeText(body?.content, 1000);

    if (!content) {
      return NextResponse.json(
        { error: 'Content is required and must be non-empty' },
        { status: 400 }
      );
    }

    const { db } = await connectToDatabase();

    const newMessage: MessageDocument = {
      content,
      createdAt: new Date(),
      replies: [],
    };

    const result = await db.collection<MessageDocument>('messages').insertOne(newMessage);

    return NextResponse.json(
      {
        _id: result.insertedId.toString(),
        content: newMessage.content,
        createdAt: newMessage.createdAt,
        replies: [],
      },
      { status: 201 }
    );
  } catch (error) {
    logApiEvent('error', '/api/messages', 'Failed to create message', {
      error: toPublicError(error, 'db_insert_failed'),
    });
    return NextResponse.json({ error: 'Failed to create message' }, { status: 500 });
  }
}
