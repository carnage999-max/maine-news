import { serveMedia } from '@/lib/serveMedia';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ path: string[] }> },
) {
    const { path: segments } = await params;
    return serveMedia(segments || []);
}
