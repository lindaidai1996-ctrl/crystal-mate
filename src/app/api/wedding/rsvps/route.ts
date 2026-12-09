import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  createWeddingEditAccess,
  weddingEditCookie,
  weddingEditExpiresAt,
  weddingEditLifetime,
} from '@/lib/wedding/edit-access';
import { guardWeddingWrite, readWeddingInput } from '@/lib/wedding/http';
import {
  deleteWeddingRsvp,
  listWeddingRsvps,
  setWeddingAdminNote,
  setWeddingGuestSide,
  submitWeddingRsvp,
  WeddingError,
} from '@/lib/wedding/service';
import { weddingAdminNoteLimit } from '@/lib/wedding/shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const updateRsvpSchema = z.union([
  z.strictObject({
    id: z.string().cuid(),
    guestSide: z.enum(['GROOM', 'BRIDE']).nullable(),
  }),
  z.strictObject({
    id: z.string().cuid(),
    adminNote: z.string().max(weddingAdminNoteLimit).trim(),
    expectedAdminNote: z.string().max(weddingAdminNoteLimit),
  }),
]);
const deleteRsvpSchema = z.object({ id: z.string().cuid() });
const editAccessSchema = z.object({ password: z.string().regex(/^\d{6}$/) });

function requireEditAccess(request: NextRequest) {
  guardWeddingWrite(request);
  if (!weddingEditExpiresAt(request.cookies.get(weddingEditCookie)?.value)) {
    throw new WeddingError(401, 'EDIT_ACCESS_REQUIRED');
  }
}

function errorResponse(error: unknown) {
  if (error instanceof WeddingError) {
    return NextResponse.json(
      { error: error.code, ...error.details },
      {
        status: error.status,
        headers: { ...headers, ...(error.status === 429 ? { 'Retry-After': '60' } : {}) },
      },
    );
  }
  console.error('Wedding request failed', error instanceof Error ? error.name : 'UnknownError');
  return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500, headers });
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const includeAdminNotes =
      url.searchParams.get('includeAdminNotes') === '1' &&
      Boolean(weddingEditExpiresAt(request.cookies.get(weddingEditCookie)?.value));
    return NextResponse.json(await listWeddingRsvps(url, includeAdminNotes), { headers });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    requireEditAccess(request);
    const parsed = updateRsvpSchema.safeParse(await readWeddingInput(request));
    if (!parsed.success) throw new WeddingError(400, 'INVALID_INPUT');
    if ('adminNote' in parsed.data) {
      const { id, adminNote, expectedAdminNote } = parsed.data;
      await setWeddingAdminNote(id, adminNote, expectedAdminNote);
      return NextResponse.json({ adminNote }, { headers });
    }
    await setWeddingGuestSide(parsed.data.id, parsed.data.guestSide);
    return NextResponse.json({ guestSide: parsed.data.guestSide }, { headers });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    requireEditAccess(request);
    const parsed = deleteRsvpSchema.safeParse(await readWeddingInput(request));
    if (!parsed.success) throw new WeddingError(400, 'INVALID_INPUT');

    await deleteWeddingRsvp(parsed.data.id);
    return new NextResponse(null, { status: 204, headers });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    if (new URL(request.url).searchParams.get('action') === 'unlock') {
      guardWeddingWrite(request, 'edit-password');
      const parsed = editAccessSchema.safeParse(await readWeddingInput(request));
      if (!parsed.success) throw new WeddingError(400, 'INVALID_INPUT');
      const { expiresAt, value } = createWeddingEditAccess(parsed.data.password);
      const response = NextResponse.json({ expiresAt }, { headers });
      response.cookies.set(weddingEditCookie, value, {
        httpOnly: true,
        secure: request.headers.get('origin')?.startsWith('https://'),
        sameSite: 'lax',
        path: '/',
        maxAge: weddingEditLifetime,
      });
      return response;
    }
    guardWeddingWrite(request);
    const result = await submitWeddingRsvp(await readWeddingInput(request));
    return NextResponse.json(result, { status: result.created ? 201 : 200, headers });
  } catch (error) {
    return errorResponse(error);
  }
}
