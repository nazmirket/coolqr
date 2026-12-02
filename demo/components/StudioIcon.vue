<script setup lang="ts">
defineProps<{ name: keyof typeof paths }>()

const paths = {
	mark: 'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h3v3h3v3h-6zM12 7v5h5m-5 0H7m14 0v1',
	arrow: 'M6 18 18 6M8 6h10v10',
	down: 'M12 4v11m-5-5 5 5 5-5M5 17v3h14v-3',
	reset: 'M3 11a9 9 0 1 1 3 8M3 5v6h6',
	image: 'M3 4h18v16H3zM3 16l5-5 4 4 2-2 7 6M16 8h.01',
	plus: 'M12 5v14M5 12h14',
	chevron: 'm6 9 6 6 6-6',
	check: 'm5 12 4 4L19 6',
}
</script>

<template>
	<svg
		aria-hidden="true"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.75"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path :d="paths[name]" />
	</svg>
</template>
