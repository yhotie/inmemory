import fs from 'node:fs/promises';
import path from 'node:path';
import satori from 'satori';
import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 630;

const PHOTO_SIZE = 276;
const FRAME_SIZE = 300;
const WREATH_SIZE = 440;
const HOME_WREATH_SIZE = 500;
const HOME_WREATH_OPACITY = 0.2;

// Left portrait column center inside the 1200x630 canvas
const PORTRAIT_CENTER_X = 286;
const PORTRAIT_CENTER_Y = 315;

// Right typography block bounds inside the inner frame (42..1158 x 42..588)
const TEXT_BOX_LEFT = 516;
const TEXT_BOX_TOP = 55;
const TEXT_BOX_WIDTH = 610;
const TEXT_BOX_HEIGHT = 520;

// Centered typography block bounds for the homepage brand OG card inside inner frame (44..1156 x 44..586)
const HOME_TEXT_BOX_LEFT = 80;
const HOME_TEXT_BOX_TOP = 60;
const HOME_TEXT_BOX_WIDTH = 1040;
const HOME_TEXT_BOX_HEIGHT = 510;

export interface OgMemoryInput {
	name: string;
	birthDate: Date;
	deathDate: Date;
	heroImagePath?: string;
}

interface LoadedFonts {
	playfairSemiBold: Buffer;
	cormorantRegular: Buffer;
	cormorantSemiBold: Buffer;
	cormorantItalic: Buffer;
}

let cachedFonts: Promise<LoadedFonts> | null = null;
let cachedWreath: Promise<Buffer> | null = null;
let cachedHomeWreath: Promise<Buffer> | null = null;
let cachedBaseCard: Promise<Buffer> | null = null;
let cachedFrame: Promise<Buffer> | null = null;

function loadFonts(): Promise<LoadedFonts> {
	if (!cachedFonts) {
		const root = process.cwd();
		cachedFonts = Promise.all([
			fs.readFile(
				path.join(
					root,
					'node_modules/@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2',
				),
			),
			fs.readFile(
				path.join(
					root,
					'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2',
				),
			),
			fs.readFile(
				path.join(
					root,
					'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2',
				),
			),
			fs.readFile(
				path.join(
					root,
					'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2',
				),
			),
		]).then(([playfairSemiBold, cormorantRegular, cormorantSemiBold, cormorantItalic]) => ({
			playfairSemiBold,
			cormorantRegular,
			cormorantSemiBold,
			cormorantItalic,
		}));
	}
	return cachedFonts;
}

function loadWreath(): Promise<Buffer> {
	if (!cachedWreath) {
		const wreathPath = path.join(process.cwd(), 'src/assets/floral_wreath.webp');
		cachedWreath = sharp(wreathPath)
			.resize(WREATH_SIZE, WREATH_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
			.png()
			.toBuffer();
	}
	return cachedWreath;
}

function loadHomeWreath(): Promise<Buffer> {
	if (!cachedHomeWreath) {
		const wreathPath = path.join(process.cwd(), 'src/assets/floral_wreath.webp');
		const alphaMask = Buffer.from([255, 255, 255, Math.round(255 * HOME_WREATH_OPACITY)]);
		cachedHomeWreath = sharp(wreathPath)
			.resize(HOME_WREATH_SIZE, HOME_WREATH_SIZE, {
				fit: 'contain',
				background: { r: 0, g: 0, b: 0, alpha: 0 },
			})
			.ensureAlpha()
			.composite([
				{
					input: alphaMask,
					raw: { width: 1, height: 1, channels: 4 },
					tile: true,
					blend: 'dest-in',
				},
			])
			.png()
			.toBuffer();
	}
	return cachedHomeWreath;
}

function loadBaseCard(): Promise<Buffer> {
	if (!cachedBaseCard) {
		const baseSvg = Buffer.from(
			`<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
				<rect x="0" y="0" width="${WIDTH}" height="${HEIGHT}" fill="#e8e7e2" />
				<rect x="28" y="28" width="${WIDTH - 56}" height="${HEIGHT - 56}" rx="8" ry="8" fill="#f9f9f7" stroke="#6b7280" stroke-opacity="0.24" stroke-width="1.5" />
				<rect x="44" y="44" width="${WIDTH - 88}" height="${HEIGHT - 88}" rx="4" ry="4" fill="none" stroke="#6b7280" stroke-opacity="0.16" stroke-width="1" />
			</svg>`,
		);
		cachedBaseCard = sharp(baseSvg).png().toBuffer();
	}
	return cachedBaseCard;
}

function loadPortraitFrame(): Promise<Buffer> {
	if (!cachedFrame) {
		const r = FRAME_SIZE / 2;
		const frameSvg = Buffer.from(
			`<svg width="${FRAME_SIZE}" height="${FRAME_SIZE}" xmlns="http://www.w3.org/2000/svg">
				<circle cx="${r}" cy="${r}" r="${r - 2}" fill="#f0efeb" stroke="#2d2d2d" stroke-width="4" />
			</svg>`,
		);
		cachedFrame = sharp(frameSvg).png().toBuffer();
	}
	return cachedFrame;
}

function buildCircleMaskSvg(size: number): Buffer {
	const r = size / 2;
	return Buffer.from(
		`<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${r}" cy="${r}" r="${r}" fill="#ffffff"/></svg>`,
	);
}

function buildPlaceholderAvatarSvg(size: number): Buffer {
	const r = size / 2;
	return Buffer.from(
		`<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
			<circle cx="${r}" cy="${r}" r="${r}" fill="#d6d3cd" />
			<circle cx="${r}" cy="${r - 30}" r="36" fill="#9ca3af" />
			<path d="M ${r - 68} ${r + 74} C ${r - 68} ${r + 24}, ${r + 68} ${r + 24}, ${r + 68} ${r + 74} Z" fill="#9ca3af" />
		</svg>`,
	);
}

async function createCircularPortrait(heroImagePath?: string): Promise<Buffer> {
	if (!heroImagePath) {
		return sharp(buildPlaceholderAvatarSvg(PHOTO_SIZE)).png().toBuffer();
	}

	const cropped = await sharp(heroImagePath)
		.rotate()
		.resize(PHOTO_SIZE, PHOTO_SIZE, {
			fit: 'cover',
			position: 'top',
		})
		.modulate({ saturation: 0.65 })
		.linear(1.04, -4)
		.ensureAlpha()
		.toBuffer();

	return sharp(cropped)
		.composite([{ input: buildCircleMaskSvg(PHOTO_SIZE), blend: 'dest-in' }])
		.png()
		.toBuffer();
}

function getNameFontSize(name: string): number {
	if (name.length > 26) return 40;
	if (name.length > 18) return 48;
	return 56;
}

export async function resolveHeroImagePath(markdownFilePath?: string): Promise<string | undefined> {
	if (!markdownFilePath) return undefined;
	try {
		const absoluteMdPath = path.isAbsolute(markdownFilePath)
			? markdownFilePath
			: path.join(process.cwd(), markdownFilePath);
		const content = await fs.readFile(absoluteMdPath, 'utf-8');
		const frontmatterMatch = content.match(/^---\s*\n([\s\S]*?)\n---/);
		if (!frontmatterMatch) return undefined;
		const heroMatch = frontmatterMatch[1].match(/^heroImage:\s*["']?([^"'\n]+)["']?/m);
		if (!heroMatch) return undefined;
		return path.resolve(path.dirname(absoluteMdPath), heroMatch[1].trim());
	} catch {
		return undefined;
	}
}

export async function generateMemoryOgPng(input: OgMemoryInput): Promise<Buffer> {
	const [fonts, baseCard, wreathBuffer, frameBuffer, portraitBuffer] = await Promise.all([
		loadFonts(),
		loadBaseCard(),
		loadWreath(),
		loadPortraitFrame(),
		createCircularPortrait(input.heroImagePath),
	]);

	const birthYear = input.birthDate.getUTCFullYear();
	const deathYear = input.deathDate.getUTCFullYear();
	const nameFontSize = getNameFontSize(input.name);

	const textSvg = await satori(
		{
			type: 'div',
			props: {
				style: {
					width: `${TEXT_BOX_WIDTH}px`,
					height: `${TEXT_BOX_HEIGHT}px`,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					textAlign: 'center',
					paddingLeft: '16px',
					paddingRight: '16px',
				},
				children: [
					{
						type: 'div',
						props: {
							style: {
								fontFamily: 'Cormorant Garamond',
								fontWeight: 600,
								fontSize: '18px',
								letterSpacing: '0.32em',
								color: '#6b7280',
								textTransform: 'uppercase',
								marginBottom: '18px',
							},
							children: 'TURUT BERDUKA CITA',
						},
					},
					{
						type: 'div',
						props: {
							style: {
								fontFamily: 'Cormorant Garamond',
								fontWeight: 400,
								fontSize: '15px',
								letterSpacing: '0.26em',
								color: '#9ca3af',
								textTransform: 'uppercase',
								marginBottom: '10px',
							},
							children: 'ATAS WAFATNYA :',
						},
					},
					{
						type: 'div',
						props: {
							style: {
								fontFamily: 'Playfair Display',
								fontWeight: 600,
								fontSize: `${nameFontSize}px`,
								lineHeight: 1.15,
								color: '#1f2937',
								marginBottom: '18px',
								display: 'flex',
								justifyContent: 'center',
							},
							children: input.name,
						},
					},
					{
						type: 'div',
						props: {
							style: {
								width: '120px',
								height: '1px',
								backgroundImage:
									'linear-gradient(to right, transparent, #6b7280, transparent)',
								marginBottom: '16px',
								display: 'flex',
							},
						},
					},
					{
						type: 'div',
						props: {
							style: {
								fontFamily: 'Cormorant Garamond',
								fontWeight: 600,
								fontSize: '26px',
								letterSpacing: '0.22em',
								color: '#4b5563',
								marginBottom: '26px',
							},
							children: `${birthYear} - ${deathYear}`,
						},
					},
					{
						type: 'div',
						props: {
							style: {
								width: '560px',
								borderTop: '1px solid rgba(107, 114, 128, 0.22)',
								borderBottom: '1px solid rgba(107, 114, 128, 0.22)',
								padding: '16px 14px',
								fontFamily: 'Cormorant Garamond',
								fontWeight: 400,
								fontStyle: 'italic',
								fontSize: '22px',
								lineHeight: 1.5,
								color: '#4b5563',
								display: 'flex',
								justifyContent: 'center',
								marginBottom: '22px',
							},
							children:
								'Semoga amal ibadahnya diterima oleh Allah SWT, dan keluarga yang ditinggalkan diberi ketabahan.',
						},
					},
					{
						type: 'div',
						props: {
							style: {
								fontFamily: 'Cormorant Garamond',
								fontWeight: 400,
								fontSize: '16px',
								letterSpacing: '0.2em',
								color: '#9ca3af',
							},
							children: 'inmemory.yhotie.com',
						},
					},
				],
			},
		},
		{
			width: TEXT_BOX_WIDTH,
			height: TEXT_BOX_HEIGHT,
			fonts: [
				{
					name: 'Playfair Display',
					data: fonts.playfairSemiBold,
					weight: 600,
					style: 'normal',
				},
				{
					name: 'Cormorant Garamond',
					data: fonts.cormorantRegular,
					weight: 400,
					style: 'normal',
				},
				{
					name: 'Cormorant Garamond',
					data: fonts.cormorantSemiBold,
					weight: 600,
					style: 'normal',
				},
				{
					name: 'Cormorant Garamond',
					data: fonts.cormorantItalic,
					weight: 400,
					style: 'italic',
				},
			],
		},
	);

	const textLayer = await sharp(Buffer.from(textSvg)).png().toBuffer();

	return sharp(baseCard)
		.composite([
			{
				input: wreathBuffer,
				left: Math.round(PORTRAIT_CENTER_X - WREATH_SIZE / 2),
				top: Math.round(PORTRAIT_CENTER_Y - WREATH_SIZE / 2),
			},
			{
				input: frameBuffer,
				left: Math.round(PORTRAIT_CENTER_X - FRAME_SIZE / 2),
				top: Math.round(PORTRAIT_CENTER_Y - FRAME_SIZE / 2),
			},
			{
				input: portraitBuffer,
				left: Math.round(PORTRAIT_CENTER_X - PHOTO_SIZE / 2),
				top: Math.round(PORTRAIT_CENTER_Y - PHOTO_SIZE / 2),
			},
			{
				input: textLayer,
				left: TEXT_BOX_LEFT,
				top: TEXT_BOX_TOP,
			},
		])
		.png({ compressionLevel: 9 })
		.toBuffer();
}

export async function generateHomeOgPng(): Promise<Buffer> {
	const [fonts, baseCard, wreathBuffer] = await Promise.all([
		loadFonts(),
		loadBaseCard(),
		loadHomeWreath(),
	]);

	const textSvg = await satori(
		{
			type: 'div',
			props: {
				style: {
					width: `${HOME_TEXT_BOX_WIDTH}px`,
					height: `${HOME_TEXT_BOX_HEIGHT}px`,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					textAlign: 'center',
					paddingLeft: '24px',
					paddingRight: '24px',
				},
				children: [
					{
						type: 'div',
						props: {
							style: {
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								marginBottom: '22px',
							},
							children: [
								{
									type: 'div',
									props: {
										style: {
											width: '48px',
											height: '1px',
											backgroundColor: 'rgba(107, 114, 128, 0.45)',
											display: 'flex',
										},
									},
								},
								{
									type: 'div',
									props: {
										style: {
											width: '6px',
											height: '6px',
											backgroundColor: '#9ca3af',
											transform: 'rotate(45deg)',
											marginLeft: '14px',
											marginRight: '14px',
											display: 'flex',
										},
									},
								},
								{
									type: 'div',
									props: {
										style: {
											width: '48px',
											height: '1px',
											backgroundColor: 'rgba(107, 114, 128, 0.45)',
											display: 'flex',
										},
									},
								},
							],
						},
					},
					{
						type: 'div',
						props: {
							style: {
								fontFamily: 'Playfair Display',
								fontWeight: 600,
								fontSize: '78px',
								lineHeight: 1.1,
								letterSpacing: '0.02em',
								color: '#1f2937',
								marginBottom: '18px',
								display: 'flex',
								justifyContent: 'center',
							},
							children: 'In Memory',
						},
					},
					{
						type: 'div',
						props: {
							style: {
								width: '140px',
								height: '1px',
								backgroundImage:
									'linear-gradient(to right, transparent, #6b7280, transparent)',
								marginBottom: '20px',
								display: 'flex',
							},
						},
					},
					{
						type: 'div',
						props: {
							style: {
								fontFamily: 'Cormorant Garamond',
								fontWeight: 600,
								fontSize: '28px',
								letterSpacing: '0.12em',
								color: '#4b5563',
								marginBottom: '28px',
								display: 'flex',
								justifyContent: 'center',
							},
							children: 'Ruang Kenangan & Poster Duka Cita',
						},
					},
					{
						type: 'div',
						props: {
							style: {
								width: '620px',
								borderTop: '1px solid rgba(107, 114, 128, 0.22)',
								borderBottom: '1px solid rgba(107, 114, 128, 0.22)',
								padding: '18px 20px',
								fontFamily: 'Cormorant Garamond',
								fontWeight: 400,
								fontStyle: 'italic',
								fontSize: '24px',
								lineHeight: 1.5,
								color: '#4b5563',
								display: 'flex',
								justifyContent: 'center',
								marginBottom: '30px',
							},
							children:
								'Sebuah ruang untuk mengenang mereka yang telah pergi, menjaga kenangan agar tetap hidup selamanya.',
						},
					},
					{
						type: 'div',
						props: {
							style: {
								fontFamily: 'Cormorant Garamond',
								fontWeight: 600,
								fontSize: '18px',
								letterSpacing: '0.24em',
								color: '#6b7280',
								display: 'flex',
								justifyContent: 'center',
							},
							children: 'inmemory.yhotie.com',
						},
					},
				],
			},
		},
		{
			width: HOME_TEXT_BOX_WIDTH,
			height: HOME_TEXT_BOX_HEIGHT,
			fonts: [
				{
					name: 'Playfair Display',
					data: fonts.playfairSemiBold,
					weight: 600,
					style: 'normal',
				},
				{
					name: 'Cormorant Garamond',
					data: fonts.cormorantRegular,
					weight: 400,
					style: 'normal',
				},
				{
					name: 'Cormorant Garamond',
					data: fonts.cormorantSemiBold,
					weight: 600,
					style: 'normal',
				},
				{
					name: 'Cormorant Garamond',
					data: fonts.cormorantItalic,
					weight: 400,
					style: 'italic',
				},
			],
		},
	);

	const textLayer = await sharp(Buffer.from(textSvg)).png().toBuffer();

	return sharp(baseCard)
		.composite([
			{
				input: wreathBuffer,
				left: Math.round((WIDTH - HOME_WREATH_SIZE) / 2),
				top: Math.round((HEIGHT - HOME_WREATH_SIZE) / 2),
			},
			{
				input: textLayer,
				left: HOME_TEXT_BOX_LEFT,
				top: HOME_TEXT_BOX_TOP,
			},
		])
		.png({ compressionLevel: 9 })
		.toBuffer();
}
