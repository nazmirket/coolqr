import eslint from '@eslint/js'
import typescriptEslint from '@typescript-eslint/eslint-plugin'
import prettierConfig from 'eslint-config-prettier/flat'
import nodePlugin from 'eslint-plugin-n'
import prettierPlugin from 'eslint-plugin-prettier'
import globals from 'globals'

export default [
	{
		ignores: ['dist/**', 'demo/**', '.work/**'],
	},
	eslint.configs.recommended,
	...typescriptEslint.configs['flat/recommended'],
	nodePlugin.configs['flat/recommended'],
	{
		files: ['**/*.{js,cjs,mjs,ts}'],
		languageOptions: {
			globals: globals.node,
		},
		plugins: {
			prettier: prettierPlugin,
		},
		rules: {
			'prettier/prettier': 'error',
			'no-console': 'error',
		},
	},
	{
		files: [
			'src/Render.ts',
			'src/logo.ts',
			'src/types.ts',
			'tests/consumer.ts',
			'scripts/check-{demo,rendering}.mjs',
		],
		languageOptions: { globals: globals.browser },
	},
	{
		files: ['**/*.ts'],
		rules: {
			'n/no-missing-import': 'off',
		},
	},
	{
		files: ['scripts/**/*.mjs', 'tests/*.cjs'],
		settings: { node: { version: '>=24.0.0' } },
	},
	{
		files: ['tests/*.cjs'],
		rules: {
			'@typescript-eslint/no-require-imports': 'off',
			// These tests require the compiled library, which is absent before build.
			'n/no-missing-require': 'off',
		},
	},
	prettierConfig,
]
