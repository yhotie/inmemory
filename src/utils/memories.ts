import { type CollectionEntry, getCollection } from 'astro:content';
import { computeSearchIndexVersion } from './archive';

export async function getSortedMemories(): Promise<CollectionEntry<'memory'>[]> {
  const memories = await getCollection('memory');
  return memories.sort(
    (a, b) =>
      b.data.deathDate.valueOf() - a.data.deathDate.valueOf() || a.id.localeCompare(b.id)
  );
}

export function getMemoriesIndexVersion(
  memories: ReadonlyArray<CollectionEntry<'memory'>>
): string {
  return computeSearchIndexVersion(
    memories.map((memory) => ({
      id: memory.id,
      name: memory.data.name,
      description: memory.data.description,
      deathTimestamp: memory.data.deathDate.valueOf(),
    }))
  );
}
