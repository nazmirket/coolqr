import type { RenderOptions } from 'coolqr'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type Status = 'empty' | 'updating' | 'ready' | 'error'

export function useQrPreview(data: () => string, options: () => RenderOptions) {
	const status = ref<Status>('updating')
	const error = ref('')
	const preview = ref('')
	const downloadUrl = computed(() =>
		status.value === 'ready' ? preview.value : undefined,
	)
	let sequence = 0
	let timer: ReturnType<typeof setTimeout> | undefined

	function replacePreview(url = '') {
		if (preview.value) URL.revokeObjectURL(preview.value)
		preview.value = url
	}

	async function render(ticket: number, text: string, settings: RenderOptions) {
		try {
			const { renderQR } = await import('coolqr')
			if (ticket !== sequence) return
			const canvas = await renderQR(text, settings)
			if (ticket !== sequence) return
			const png = await new Promise<Blob | null>(resolve =>
				canvas.toBlob(resolve, 'image/png'),
			)
			if (ticket !== sequence) return
			if (!png) throw new Error('Unable to export this QR code as a PNG.')
			replacePreview(URL.createObjectURL(png))
			status.value = 'ready'
		} catch (cause) {
			if (ticket !== sequence) return
			replacePreview()
			error.value =
				cause instanceof Error ? cause.message : 'Unable to generate a QR code.'
			status.value = 'error'
		}
	}

	function schedule(delay: number) {
		clearTimeout(timer)
		const ticket = ++sequence
		const text = data()
		error.value = ''
		if (!text.trim()) {
			replacePreview()
			status.value = 'empty'
			return
		}
		status.value = 'updating'
		const settings = options()
		timer = setTimeout(() => void render(ticket, text, settings), delay)
	}

	watch([data, options], () => schedule(90), { flush: 'sync' })
	onMounted(() => schedule(0))
	onBeforeUnmount(() => {
		sequence++
		clearTimeout(timer)
		replacePreview()
	})

	return { status, error, preview, downloadUrl }
}
