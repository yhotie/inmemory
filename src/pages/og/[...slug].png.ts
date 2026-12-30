import type { APIRoute, GetStaticPaths } from 'astro';
import { type CollectionEntry, getCollection } from 'astro:content';
import { generateMemoryOgPng, resolveHeroImagePath } from '../../utils/og-image';

export const getStaticPaths: GetStaticPaths = async () => {
	const memories = await getCollection('memory');
	return memories.map((memory) => ({
		params: { slug: memory.id },
		props: { memory },
	}));
};

export const GET: APIRoute = async ({ props }) => {
	const { memory } = props as { memory: CollectionEntry<'memory'> };
	const heroImagePath = await resolveHeroImagePath(memory.filePath);

	const png = await generateMemoryOgPng({
		name: memory.data.name,
		birthDate: memory.data.birthDate,
		deathDate: memory.data.deathDate,
		heroImagePath,
	});

	return new Response(new Uint8Array(png), {
		headers: {
			'Content-Type': 'image/png',
			'Cache-Control': 'public, max-age=31536000, immutable',
		},
	});
};
