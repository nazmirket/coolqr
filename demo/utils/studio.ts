import type { DotStyle, ErrorCorrectionLevel, RenderOptions } from 'coolqr'

type Palette = Required<
	Pick<
		RenderOptions,
		| 'foreground'
		| 'accent'
		| 'background'
		| 'finderColor'
		| 'finderInnerColor'
		| 'pattern'
	>
>

export const palettes = [
	{
		name: 'Carbon',
		colors: {
			foreground: '#242520',
			accent: '#515044',
			background: '#ffffff',
			finderColor: '#242520',
			finderInnerColor: '#242520',
			pattern: 'solid',
		},
	},
	{
		name: 'Fern',
		colors: {
			foreground: '#173c2c',
			accent: '#2f6b4f',
			background: '#f4f8f1',
			finderColor: '#173c2c',
			finderInnerColor: '#2f6b4f',
			pattern: 'linear',
		},
	},
	{
		name: 'Blueprint',
		colors: {
			foreground: '#192851',
			accent: '#31558a',
			background: '#f1f5ff',
			finderColor: '#192851',
			finderInnerColor: '#31558a',
			pattern: 'radial',
		},
	},
	{
		name: 'Mulberry',
		colors: {
			foreground: '#651d43',
			accent: '#9d3264',
			background: '#fff5f9',
			finderColor: '#651d43',
			finderInnerColor: '#9d3264',
			pattern: 'checker',
		},
	},
] as const satisfies readonly { name: string; colors: Palette }[]

export const dotStyles: DotStyle[] = [
	'square',
	'rounded',
	'circle',
	'diamond',
	'hexagon',
	'octagon',
	'squircle',
	'leaf',
	'horizontal',
	'vertical',
]

export const colorFields = [
	{ key: 'foreground', label: 'Ink' },
	{ key: 'background', label: 'Paper' },
	{ key: 'accent', label: 'Accent ink' },
	{ key: 'finderColor', label: 'Finder frame' },
	{ key: 'finderInnerColor', label: 'Finder center' },
] as const

export const examples = [
	{
		name: 'Portfolio',
		data: 'https://example.com/portfolio',
		palette: palettes[1],
		style: { dotStyle: 'rounded', finderInnerStyle: 'diamond' },
	},
	{
		name: 'Guest Wi-Fi',
		data: 'WIFI:T:WPA;S:Studio Guest;P:hello-coolqr;;',
		palette: palettes[0],
		style: { dotStyle: 'circle', dotLayout: 'isolated', finderStyle: 'square' },
	},
	{
		name: 'Event invite',
		data: 'You are invited! Friday at 19:00. Bring a friend.',
		palette: palettes[2],
		style: { dotStyle: 'diamond', finderStyle: 'circle', finderInnerStyle: 'circle' },
	},
] as const satisfies readonly {
	name: string
	data: string
	palette: (typeof palettes)[number]
	style: RenderOptions
}[]

export const defaultOptions = {
	...palettes[0].colors,
	size: 512,
	dotLayout: 'connected',
	dotStyle: 'rounded',
	finderStyle: 'rounded',
	finderInnerStyle: 'square',
	patternAngle: 45,
	errorCorrectionLevel: 'M',
} satisfies RenderOptions

export type StudioOptions = Required<Omit<RenderOptions, 'logo'>>

export const correctionLevels = {
	L: 'Low',
	M: 'Medium',
	Q: 'Quartile',
	H: 'High',
} satisfies Record<ErrorCorrectionLevel, string>

export const logoTypes = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']
