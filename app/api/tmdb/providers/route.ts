import {NextRequest, NextResponse} from 'next/server';
import {getWatchProviders} from '@/lib/tmdb';

export async function GET(req: NextRequest) {
  const typeParam = req.nextUrl.searchParams.get('type');
  const idParam = req.nextUrl.searchParams.get('id');
  const countryParam = (req.nextUrl.searchParams.get('country') ?? 'US')
    .trim()
    .toUpperCase();

  if (typeParam !== 'movie' && typeParam !== 'tv') {
    return NextResponse.json(
      {error: 'Invalid media type. Expected "movie" or "tv".'},
      {status: 400}
    );
  }

  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      {error: 'Invalid title id.'},
      {status: 400}
    );
  }

  if (!/^[A-Z]{2}$/.test(countryParam)) {
    return NextResponse.json(
      {error: 'Invalid ISO country code.'},
      {status: 400}
    );
  }

  const availability = await getWatchProviders(typeParam, id, countryParam);
  return NextResponse.json(availability, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
    },
  });
}
