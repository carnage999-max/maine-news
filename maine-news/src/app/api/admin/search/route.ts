import { NextResponse } from 'next/server';
import { desc, ilike, or } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db';
import { authors, lotteryResults, maineMinute, posts, videos } from '@/db/schema';

export const dynamic = 'force-dynamic';

type SearchResult = {
    id: string;
    type: 'Article' | 'Video' | 'Author' | 'Maine Minute' | 'Lottery';
    title: string;
    detail: string;
    href: string;
    date?: Date | string;
    rank: number;
};

function matchRank(value: string, query: string) {
    const normalizedValue = value.toLocaleLowerCase();
    const normalizedQuery = query.toLocaleLowerCase();

    if (normalizedValue === normalizedQuery) return 0;
    if (normalizedValue.startsWith(normalizedQuery)) return 1;
    return 2;
}

export async function GET(request: Request) {
    const session = await auth();
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100) || '';
    if (query.length < 2) return NextResponse.json([]);

    const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`;

    try {
        const [articleRows, videoRows, authorRows, minuteRows, lotteryRows] = await Promise.all([
            db.select({
                id: posts.id,
                title: posts.title,
                slug: posts.slug,
                author: posts.author,
                category: posts.category,
                publishedDate: posts.publishedDate,
                summary: posts.summary,
            })
                .from(posts)
                .where(or(
                    ilike(posts.title, pattern),
                    ilike(posts.slug, pattern),
                    ilike(posts.author, pattern),
                    ilike(posts.category, pattern),
                    ilike(posts.summary, pattern),
                ))
                .orderBy(desc(posts.publishedDate))
                .limit(8),
            db.select({
                id: videos.id,
                title: videos.title,
                slug: videos.slug,
                category: videos.category,
                description: videos.description,
                publishedDate: videos.publishedDate,
            })
                .from(videos)
                .where(or(
                    ilike(videos.title, pattern),
                    ilike(videos.slug, pattern),
                    ilike(videos.category, pattern),
                    ilike(videos.description, pattern),
                ))
                .orderBy(desc(videos.publishedDate))
                .limit(5),
            db.select({
                id: authors.id,
                name: authors.name,
                role: authors.role,
                email: authors.email,
                createdAt: authors.createdAt,
            })
                .from(authors)
                .where(or(
                    ilike(authors.name, pattern),
                    ilike(authors.role, pattern),
                    ilike(authors.email, pattern),
                ))
                .orderBy(desc(authors.createdAt))
                .limit(5),
            db.select({
                id: maineMinute.id,
                date: maineMinute.date,
                tagline: maineMinute.tagline,
                createdAt: maineMinute.createdAt,
            })
                .from(maineMinute)
                .where(or(
                    ilike(maineMinute.date, pattern),
                    ilike(maineMinute.tagline, pattern),
                ))
                .orderBy(desc(maineMinute.date))
                .limit(5),
            db.select({
                id: lotteryResults.id,
                game: lotteryResults.game,
                drawDate: lotteryResults.drawDate,
                updatedAt: lotteryResults.updatedAt,
            })
                .from(lotteryResults)
                .where(or(
                    ilike(lotteryResults.game, pattern),
                    ilike(lotteryResults.drawDate, pattern),
                ))
                .orderBy(desc(lotteryResults.updatedAt))
                .limit(5),
        ]);

        const results: SearchResult[] = [
            ...articleRows.map((post) => ({
                id: post.id,
                type: 'Article' as const,
                title: post.title,
                detail: [post.author, post.category, new Date(post.publishedDate).toLocaleDateString()].filter(Boolean).join(' · '),
                href: `/admin/posts/edit/${post.id}`,
                date: post.publishedDate,
                rank: matchRank(post.title, query),
            })),
            ...videoRows.map((video) => ({
                id: video.id,
                type: 'Video' as const,
                title: video.title,
                detail: [video.category, new Date(video.publishedDate).toLocaleDateString()].filter(Boolean).join(' · '),
                href: `/admin/videos#video-${video.id}`,
                date: video.publishedDate,
                rank: matchRank(video.title, query),
            })),
            ...authorRows.map((author) => ({
                id: author.id,
                type: 'Author' as const,
                title: author.name,
                detail: author.role || 'Newsroom profile',
                href: `/admin/authors/${author.id}`,
                date: author.createdAt,
                rank: matchRank(author.name, query),
            })),
            ...minuteRows.map((minute) => ({
                id: minute.id,
                type: 'Maine Minute' as const,
                title: minute.tagline,
                detail: `Edition · ${minute.date}`,
                href: `/admin/maine-minute/edit/${minute.date}`,
                date: minute.date,
                rank: matchRank(minute.tagline, query),
            })),
            ...lotteryRows.map((result) => ({
                id: result.id,
                type: 'Lottery' as const,
                title: result.game.replace(/[-_]/g, ' '),
                detail: `Draw · ${result.drawDate}`,
                href: '/admin/lottery',
                date: result.updatedAt,
                rank: matchRank(result.game, query),
            })),
        ];

        results.sort((a, b) => {
            if (a.rank !== b.rank) return a.rank - b.rank;
            return new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
        });

        return NextResponse.json(results.slice(0, 12).map((result) => ({
            id: result.id,
            type: result.type,
            title: result.title,
            detail: result.detail,
            href: result.href,
        })));
    } catch (error) {
        console.error('Failed to search admin content:', error);
        return NextResponse.json({ error: 'Failed to search admin content' }, { status: 500 });
    }
}
