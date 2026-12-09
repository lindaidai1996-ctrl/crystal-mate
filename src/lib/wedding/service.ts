import { createHash, timingSafeEqual } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { normalizeWeddingName, type WeddingGuestSide, type WeddingList } from './shared';
import { weddingSubmissionSchema } from './validation';

// A guest's submission returns their own receipt without credentials or list management fields.
const receiptSelection = {
  id: true,
  name: true,
  jiangxiGuests: true,
  hubeiGuests: true,
  notes: true,
  version: true,
  updatedAt: true,
} as const;

export class WeddingError extends Error {
  constructor(
    public status: number,
    public code: string,
    public details: { version?: number; canUpdate?: boolean } = {},
  ) {
    super(code);
  }
}

function hashCode(code: string) {
  return createHash('sha256').update(code).digest('hex');
}

function hasMatchingCode(savedHash: string, code: string) {
  const saved = Buffer.from(savedHash, 'hex');
  const supplied = Buffer.from(hashCode(code), 'hex');
  return saved.length === supplied.length && timingSafeEqual(saved, supplied);
}

export async function submitWeddingRsvp(input: unknown) {
  const parsed = weddingSubmissionSchema.safeParse(input);
  if (!parsed.success) throw new WeddingError(400, 'INVALID_INPUT');
  const { name, jiangxiGuests, hubeiGuests, notes, editCode, confirmUpdate, expectedVersion } =
    parsed.data;
  const normalizedName = normalizeWeddingName(name);
  const data = { name, normalizedName, jiangxiGuests, hubeiGuests, notes };
  const existing = await db.weddingRsvp.findUnique({ where: { normalizedName } });
  if (!existing) {
    if (confirmUpdate) throw new WeddingError(409, 'RECEIPT_NOT_FOUND');
    try {
      const receipt = await db.weddingRsvp.create({
        data: { ...data, editCodeHash: hashCode(editCode) },
        select: receiptSelection,
      });
      return { created: true, receipt };
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002')
        throw error;
      // Another submission may have created this name after our first lookup.
      const winner = await db.weddingRsvp.findUniqueOrThrow({ where: { normalizedName } });
      throw new WeddingError(409, 'ALREADY_EXISTS', {
        version: winner.version,
        canUpdate: hasMatchingCode(winner.editCodeHash, editCode),
      });
    }
  }
  const canUpdate = hasMatchingCode(existing.editCodeHash, editCode);
  if (!confirmUpdate)
    throw new WeddingError(409, 'ALREADY_EXISTS', { version: existing.version, canUpdate });
  if (!canUpdate) throw new WeddingError(403, 'INVALID_EDIT_CODE');
  if (existing.version !== expectedVersion) {
    throw new WeddingError(409, 'VERSION_CHANGED', { version: existing.version, canUpdate: true });
  }
  try {
    const receipt = await db.weddingRsvp.update({
      where: { id: existing.id, version: expectedVersion },
      data: { ...data, version: { increment: 1 } },
      select: receiptSelection,
    });
    return { created: false, receipt };
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2025')
      throw error;
    const current = await db.weddingRsvp.findUnique({ where: { normalizedName } });
    throw new WeddingError(409, 'VERSION_CHANGED', { version: current?.version, canUpdate: true });
  }
}

export async function listWeddingRsvps(url: URL, includeAdminNotes = false): Promise<WeddingList> {
  const id = url.searchParams.get('id');
  const event = url.searchParams.get('event');
  const side = url.searchParams.get('side');
  const query = normalizeWeddingName(url.searchParams.get('q') ?? '').slice(0, 80);
  const requestedPage = Number(url.searchParams.get('page') ?? 1);
  const pageSize = 50;
  const where: Prisma.WeddingRsvpWhereInput = {
    ...(id ? { id } : {}),
    ...(query ? { normalizedName: { contains: query } } : {}),
    ...(event === 'jiangxi' ? { jiangxiGuests: { not: null } } : {}),
    ...(event === 'hubei' ? { hubeiGuests: { not: null } } : {}),
    ...(side === 'GROOM' || side === 'BRIDE' ? { guestSide: side } : {}),
    ...(side === 'unassigned' ? { guestSide: null } : {}),
  };
  return db.$transaction(
    async (tx) => {
      const total = await tx.weddingRsvp.count({ where });
      const page = Math.min(
        Math.max(1, Number.isSafeInteger(requestedPage) ? requestedPage : 1),
        Math.max(1, Math.ceil(total / pageSize)),
      );
      const [items, jiangxi, hubei] = await Promise.all([
        tx.weddingRsvp.findMany({
          where,
          select: { ...receiptSelection, guestSide: true, adminNote: includeAdminNotes },
          orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        tx.weddingRsvp.aggregate({
          _sum: { jiangxiGuests: true },
          _count: { jiangxiGuests: true },
        }),
        tx.weddingRsvp.aggregate({ _sum: { hubeiGuests: true }, _count: { hubeiGuests: true } }),
      ]);
      return {
        items: items.map((item) => ({ ...item, updatedAt: item.updatedAt.toISOString() })),
        total,
        page,
        pageSize,
        summary: {
          jiangxi: {
            replies: jiangxi._count.jiangxiGuests,
            guests: jiangxi._sum.jiangxiGuests ?? 0,
          },
          hubei: { replies: hubei._count.hubeiGuests, guests: hubei._sum.hubeiGuests ?? 0 },
        },
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
  );
}

export async function setWeddingGuestSide(id: string, guestSide: WeddingGuestSide | null) {
  // Classifying a guest is independent of their receipt version and RSVP timestamp.
  const count = await db.$executeRaw`
    UPDATE "WeddingRsvp" SET "guestSide" = ${guestSide}::"WeddingGuestSide" WHERE "id" = ${id}
  `;
  if (!count) throw new WeddingError(404, 'RECEIPT_NOT_FOUND');
}

export async function setWeddingAdminNote(id: string, adminNote: string, expectedNote: string) {
  // Compare the previous note without changing the guest's RSVP version or timestamp.
  const count = await db.$executeRaw`
    UPDATE "WeddingRsvp" SET "adminNote" = ${adminNote}
    WHERE "id" = ${id} AND "adminNote" IN (${expectedNote}, ${adminNote})
  `;
  if (!count) throw new WeddingError(409, 'ADMIN_NOTE_CHANGED');
}

export async function deleteWeddingRsvp(id: string) {
  // A retry after a lost response succeeds if this same receipt is already gone.
  await db.weddingRsvp.deleteMany({ where: { id } });
}
