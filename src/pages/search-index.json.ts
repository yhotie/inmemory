import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import type { SearchIndexItem } from '../utils/archive';
import { formatIndonesianDateUtc, getUtcYear } from '../utils/dates';
import { getSortedMemories } from '../utils/memories';

export const GET: APIRoute = async () => {
  const memories = await getSortedMemories();

  const items: SearchIndexItem[] = await Promise.all(
    memories.map(async (memory) => {
      const { name, description, birthDate, deathDate, heroImage } = memory.data;
      const imageUrl = heroImage
        ? (await getImage({ src: heroImage, width: 400, height: 300 })).src
        : null;

      return {
        id: memory.id,
        name,
        description,
        birthDateFormatted: formatIndonesianDateUtc(birthDate),
        deathDateFormatted: formatIndonesianDateUtc(deathDate),
        birthYear: getUtcYear(birthDate),
        deathYear: getUtcYear(deathDate),
        imageUrl,
      };
    })
  );

  return new Response(JSON.stringify(items), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
