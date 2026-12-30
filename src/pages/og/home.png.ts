import type { APIRoute } from 'astro';
import { generateHomeOgPng } from '../../utils/og-image';

export const GET: APIRoute = async () => {
	const png = await generateHomeOgPng();

	return new Response(new Uint8Array(png), {
		headers: {
			'Content-Type': 'image/png',
			'Cache-Control': 'public, max-age=31536000, immutable',
		},
	});
};
