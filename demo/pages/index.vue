<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import StudioIcon from '../components/StudioIcon.vue'
import { useQrPreview } from '../composables/useQrPreview'
import {
	colorFields,
	correctionLevels,
	defaultOptions,
	dotStyles,
	examples,
	logoTypes,
	palettes,
} from '../utils/studio'
import type { StudioOptions } from '../utils/studio'
import '../assets/studio.css'

const initialText = 'https://example.com'
const text = ref(initialText)
const settings = reactive<StudioOptions>({ ...defaultOptions })
const logo = ref<{ src: string; name: string; scale: number }>()
const logoError = ref('')
const download = ref<HTMLAnchorElement>()
const correction = computed({
	get: () => (logo.value ? 'H' : settings.errorCorrectionLevel),
	set: level => {
		settings.errorCorrectionLevel = level
	},
})
const accentVisible = computed(() => settings.pattern !== 'solid')
const selectedPalette = computed(() =>
	palettes.find(
		({ colors }) =>
			colorFields.every(({ key }) => colors[key] === settings[key]) &&
			colors.pattern === settings.pattern,
	),
)
const { status, error, preview, downloadUrl } = useQrPreview(
	() => text.value,
	() => ({
		...settings,
		logo: logo.value && { src: logo.value.src, scale: logo.value.scale },
		errorCorrectionLevel: correction.value,
	}),
)
const statusLabels = {
	empty: 'No content',
	updating: 'Rendering',
	ready: 'Ready',
	error: 'Render failed',
}

function applyExample(example: (typeof examples)[number]) {
	removeLogo()
	text.value = example.data
	Object.assign(settings, defaultOptions, example.palette.colors, example.style)
}

function removeLogo() {
	const previous = logo.value
	logo.value = undefined
	logoError.value = ''
	if (previous) URL.revokeObjectURL(previous.src)
}

function selectLogo(event: Event) {
	const input = event.currentTarget as HTMLInputElement
	const file = input.files?.[0]
	input.value = ''
	if (!file) return
	if (!logoTypes.includes(file.type) || file.size > 2 * 1024 * 1024) {
		logoError.value = 'Choose a PNG, JPG, SVG, or WebP up to 2 MiB.'
		return
	}
	removeLogo()
	logo.value = { src: URL.createObjectURL(file), name: file.name, scale: 0.16 }
}

function reset() {
	removeLogo()
	text.value = initialText
	Object.assign(settings, defaultOptions)
}

onBeforeUnmount(removeLogo)
</script>

<template>
	<div class="studio">
		<header class="masthead wrap">
			<a class="wordmark" href="/" aria-label="CoolQR home"
				><span><StudioIcon name="mark" /></span> CoolQR</a
			>
			<nav aria-label="Project links">
				<a href="https://github.com/nazmirket/coolqr"
					>GitHub <StudioIcon name="arrow"
				/></a>
				<a href="https://www.npmjs.com/package/coolqr">npm <StudioIcon name="arrow" /></a>
				<a href="https://github.com/nazmirket/coolqr#api-reference"
					>API <StudioIcon name="arrow"
				/></a>
			</nav>
		</header>

		<main class="wrap">
			<div class="workbench">
				<section class="content" aria-labelledby="content-title">
					<header class="section-heading">
						<h1 id="content-title">QR code generator</h1>
						<button type="button" class="reset" @click="reset">
							<StudioIcon name="reset" /> Reset
						</button>
					</header>
					<div class="field-heading">
						<label for="payload">URL or text</label><span>{{ text.length }} / 2000</span>
					</div>
					<textarea
						id="payload"
						v-model="text"
						placeholder="https://example.com"
						maxlength="2000"
						rows="2"
						spellcheck="false"
						@keydown.ctrl.enter.prevent="download?.click()"
						@keydown.meta.enter.prevent="download?.click()"
					></textarea>
					<div class="examples">
						<span>Examples</span
						><button
							v-for="example in examples"
							:key="example.name"
							type="button"
							@click="applyExample(example)"
						>
							{{ example.name }}
						</button>
					</div>
				</section>

				<section id="preview" class="proof" aria-labelledby="preview-title" tabindex="-1">
					<header class="proof-heading">
						<h2 id="preview-title">Preview</h2>
						<span class="status" :data-status="status" role="status"
							><i></i>{{ statusLabels[status] }}</span
						>
					</header>
					<div class="proof-stage" :data-status="status">
						<div class="proof-frame">
							<div v-if="preview" :key="preview" class="proof-symbol">
								<img :src="preview" alt="Generated QR code" />
								<svg class="proof-guides" aria-hidden="true" viewBox="0 0 100 100">
									<path
										d="M8 1H1v7m91-7h7v7m0 84v7h-7M8 99H1v-7"
										vector-effect="non-scaling-stroke"
									/>
								</svg>
							</div>
							<div v-else class="preview-message">
								<StudioIcon :name="status === 'error' ? 'image' : 'mark'" />
								<p v-if="error" role="alert">{{ error }}</p>
								<p v-else>
									{{ status === 'empty' ? 'Enter a URL or text.' : 'Rendering QR code…' }}
								</p>
							</div>
						</div>
					</div>
					<div class="export">
						<label for="resolution">PNG size</label>
						<select id="resolution" v-model.number="settings.size">
							<option v-for="size in [512, 1024, 2048]" :key="size" :value="size">
								{{ size }} × {{ size }} px
							</option>
						</select>
						<a
							v-if="downloadUrl"
							ref="download"
							class="download"
							:href="downloadUrl"
							download="coolqr.png"
							><StudioIcon name="down" /> Download PNG</a
						>
						<button v-else class="download" type="button" disabled>
							<StudioIcon name="down" /> Download PNG
						</button>
					</div>
					<p class="proof-note">Text and logos stay in your browser.</p>
				</section>

				<section class="design" aria-labelledby="style-title">
					<header class="section-heading">
						<h2 id="style-title">Design</h2>
					</header>
					<fieldset class="palette-set">
						<legend>Color palette</legend>
						<div class="palettes">
							<label
								v-for="palette in palettes"
								:key="palette.name"
								class="choice"
								:style="{
									'--swatch-ink': palette.colors.foreground,
									'--swatch-accent': palette.colors.accent,
									'--swatch-paper': palette.colors.background,
								}"
							>
								<input
									type="radio"
									name="palette"
									:checked="selectedPalette === palette"
									@change="Object.assign(settings, palette.colors)"
								/>
								<span class="swatch" aria-hidden="true"><i></i><i></i><i></i></span
								>{{ palette.name }}
							</label>
						</div>
					</fieldset>
					<details>
						<summary>
							Shapes <small>{{ settings.dotStyle }} · {{ settings.dotLayout }}</small
							><StudioIcon name="chevron" />
						</summary>
						<div class="detail-body">
							<fieldset>
								<legend>Module shape</legend>
								<div class="shapes">
									<label v-for="shape in dotStyles" :key="shape" class="choice shape">
										<input
											v-model="settings.dotStyle"
											type="radio"
											name="shape"
											:value="shape"
										/>
										<i :data-shape="shape" aria-hidden="true"></i>{{ shape }}
									</label>
								</div>
							</fieldset>
							<div class="control-grid">
								<label
									>Layout<select v-model="settings.dotLayout">
										<option value="connected">Connected</option>
										<option value="isolated">Individual</option>
									</select></label
								>
								<label
									>Finder frame<select v-model="settings.finderStyle">
										<option value="square">Square</option>
										<option value="rounded">Rounded</option>
										<option value="circle">Circle</option>
									</select></label
								>
								<label
									>Finder center<select v-model="settings.finderInnerStyle">
										<option value="square">Square</option>
										<option value="rounded">Rounded</option>
										<option value="circle">Circle</option>
										<option value="diamond">Diamond</option>
									</select></label
								>
							</div>
						</div>
					</details>
					<details>
						<summary>
							Custom ink <small>{{ settings.pattern }}</small><StudioIcon
								name="chevron"
							/>
						</summary>
						<div class="detail-body">
							<div class="control-grid ink-grid">
								<label
									>Ink pattern<select v-model="settings.pattern">
										<option value="solid">Solid</option>
										<option value="linear">Linear gradient</option>
										<option value="radial">Radial gradient</option>
										<option value="checker">Checker</option>
									</select></label
								>
								<label
									v-for="field in colorFields.filter(
										({ key }) => key !== 'accent' || accentVisible,
									)"
									:key="field.key"
									>{{ field.label
									}}<span class="color"
										><input v-model="settings[field.key]" type="color" /><code>{{
											settings[field.key]
										}}</code></span
									></label
								>
							</div>
							<label v-if="settings.pattern === 'linear'" class="slider"
								>Gradient angle <output>{{ settings.patternAngle }}°</output
								><input
									v-model.number="settings.patternAngle"
									type="range"
									min="0"
									max="360"
							/></label>
						</div>
					</details>
					<details>
						<summary>
							Logo and error correction
							<small>{{ logo ? 'Logo' : 'No logo' }} · {{ correction }}</small
							><StudioIcon name="chevron" />
						</summary>
						<div class="detail-body">
							<input
								id="logo-file"
								class="visually-hidden"
								type="file"
								:accept="logoTypes.join(',')"
								@change="selectLogo"
							/>
							<label for="logo-file" class="upload"
								><StudioIcon name="plus" /><span
									>{{ logo ? 'Replace logo' : 'Choose a logo'
									}}<small>PNG, JPG, SVG, or WebP · Up to 2 MiB</small></span
								></label
							>
							<p v-if="logoError" class="upload-error" role="alert">{{ logoError }}</p>
							<div v-if="logo" class="logo-settings">
								<div class="logo-file">
									<img :src="logo.src" alt="" /><span>{{ logo.name }}</span
									><button type="button" @click="removeLogo">Remove</button>
								</div>
								<label class="slider"
									>Logo scale <output>{{ Math.round(logo.scale * 100) }}%</output
									><input
										v-model.number="logo.scale"
										type="range"
										min="0.06"
										max="0.2"
										step="0.01"
								/></label>
							</div>
							<label class="correction"
								>Error correction<select v-model="correction" :disabled="!!logo">
									<option
										v-for="(name, level) in correctionLevels"
										:key="level"
										:value="level"
									>
										{{ level }} — {{ name }}
									</option>
								</select></label
							>
							<p class="helper">
								{{
									logo
										? 'Logos require high error correction.'
										: 'Higher correction makes a code more resilient, but can make it denser.'
								}}
							</p>
						</div>
					</details>
					<a class="preview-jump" href="#preview"
						>Back to preview <StudioIcon name="arrow"
					/></a>
				</section>
			</div>
		</main>
	</div>
</template>
