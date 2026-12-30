import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const memory = defineCollection({
	loader: glob({ base: './src/content/memory', pattern: '**/*.{md,mdx}' }),
	schema: ({ image }) =>
		z.object({
			name: z.string(),
			description: z.string(),
			birthDate: z.coerce.date(),
			deathDate: z.coerce.date(),
			heroImage: z.optional(image()),
		}),
});

export const collections = { memory };
