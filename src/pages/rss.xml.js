import { getCollection } from 'astro:content';
import rss from '@astrojs/rss';
import { SITE_DESCRIPTION, SITE_TITLE } from '../consts';

export async function GET(context) {
	const memories = (await getCollection('memory')).sort(
		(a, b) => b.data.deathDate.valueOf() - a.data.deathDate.valueOf(),
	);
	return rss({
		title: SITE_TITLE,
		description: SITE_DESCRIPTION,
		site: context.site,
		trailingSlash: false,
		items: memories.map((entry) => ({
			title: entry.data.name,
			description: entry.data.description,
			pubDate: entry.data.deathDate,
			link: `/memory/${entry.id}`,
		})),
	});
}
