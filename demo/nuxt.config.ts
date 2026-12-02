import { defineNuxtConfig } from 'nuxt/config'

const title = 'CoolQR | QR code generator'
const description = 'Create and download QR codes in your browser with CoolQR.'
const imageAlt = 'CoolQR and a sample QR code'

export default defineNuxtConfig({
	srcDir: '.',
	compatibilityDate: '2024-04-03',
	devtools: { enabled: false },
	app: {
		head: {
			htmlAttrs: {
				lang: 'en',
			},
			title,
			meta: [
				{
					charset: 'utf-8',
				},
				{
					name: 'viewport',
					content: 'width=device-width, initial-scale=1',
				},
				{
					name: 'description',
					content: description,
				},
				{
					name: 'robots',
					content: 'index, follow',
				},
				{
					name: 'theme-color',
					content: '#0e1211',
				},
				{
					name: 'application-name',
					content: 'CoolQR',
				},
				{
					property: 'og:type',
					content: 'website',
				},
				{
					property: 'og:title',
					content: title,
				},
				{
					property: 'og:description',
					content: description,
				},
				{
					property: 'og:url',
					content: 'https://qr.mirket.dev/',
				},
				{
					property: 'og:image',
					content: 'https://qr.mirket.dev/og-image.png',
				},
				{
					property: 'og:image:alt',
					content: imageAlt,
				},
				{
					property: 'og:image:type',
					content: 'image/png',
				},
				{
					property: 'og:image:width',
					content: '1200',
				},
				{
					property: 'og:image:height',
					content: '630',
				},
				{
					name: 'twitter:card',
					content: 'summary_large_image',
				},
				{
					name: 'twitter:title',
					content: title,
				},
				{
					name: 'twitter:description',
					content: description,
				},
				{
					name: 'twitter:image',
					content: 'https://qr.mirket.dev/og-image.png',
				},
				{
					name: 'twitter:image:alt',
					content: imageAlt,
				},
			],
			link: [
				{
					rel: 'canonical',
					href: 'https://qr.mirket.dev/',
				},
				{
					rel: 'icon',
					type: 'image/x-icon',
					href: '/favicon.ico',
				},
				{
					rel: 'icon',
					type: 'image/svg+xml',
					href: '/favicon.svg',
				},
				{
					rel: 'icon',
					type: 'image/png',
					sizes: '192x192',
					href: '/icon-192.png',
				},
				{
					rel: 'apple-touch-icon',
					sizes: '180x180',
					href: '/apple-touch-icon.png',
				},
				{
					rel: 'manifest',
					href: '/site.webmanifest',
				},
			],
			script: [
				{
					type: 'application/ld+json',
					innerHTML: JSON.stringify({
						'@context': 'https://schema.org',
						'@type': 'WebApplication',
						name: 'CoolQR',
						url: 'https://qr.mirket.dev/',
						description,
						applicationCategory: 'UtilitiesApplication',
						operatingSystem: 'Any',
						isAccessibleForFree: true,
						sameAs: [
							'https://github.com/nazmirket/coolqr',
							'https://www.npmjs.com/package/coolqr',
						],
					}),
				},
			],
		},
	},
	devServer: {
		port: 9393,
	},

	ssr: true,
})
