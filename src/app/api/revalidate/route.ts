import { API_URL } from '@/lib/api';
import { revalidateTag } from 'next/cache';

const PRIVATE_HEADERS = { 'Cache-Control': 'no-store' };

export async function POST(request: Request) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return Response.json({ message: 'Unauthorized.' }, { status: 401, headers: PRIVATE_HEADERS });
  }

  let verification: Response;
  try {
    verification = await fetch(`${API_URL}/api/v1/admin/me`, {
      headers: { Authorization: authorization },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return Response.json(
      { message: 'Admin authorization could not be verified.' },
      { status: 503, headers: PRIVATE_HEADERS },
    );
  }

  if (!verification.ok) {
    const status = verification.status === 401 ? 401 : 403;
    return Response.json({ message: 'Unauthorized.' }, { status, headers: PRIVATE_HEADERS });
  }

  revalidateTag('primecare-public-content', { expire: 0 });
  return Response.json({ success: true }, { headers: PRIVATE_HEADERS });
}
