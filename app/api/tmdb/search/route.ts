import {NextRequest, NextResponse} from 'next/server';
import {searchTmdbTitles} from '@/lib/tmdb';

export async function GET(req: NextRequest) {
  const rawQuery = req.nextUrl.searchParams.get('q') ?? '';
  const query = rawQuery.trim();

  if (query.length < 2) {
    return NextResponse.json({results: []});
  }

  if (query.length > 100) {
    return NextResponse.json(
      {error: 'Search query must be 100 characters or fewer.'},
      {status: 400}
    );
  }

  const results = await searchTmdbTitles(query, 6);
  return NextResponse.json(
    {results},
    {
      headers: {
        'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
      },
    }
  );
}
