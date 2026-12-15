<script setup lang="ts">
import { LAYERS } from '#shared/enums'
import type { ToolSummary } from '#shared/types/tool'

const props = defineProps<{
  tools: ToolSummary[]
}>()

const cells = computed(() => [
  ...LAYERS.map((layer) => {
    const items = props.tools.filter(t => t.layer === layer.value)
    return { key: layer.value, count: items.length, label: `${layer.label}s`, description: `${layer.description}.`, to: `/layers/${layer.value}`, sample: items.slice(0, 4) }
  }),
  { key: 'all', count: props.tools.length, label: 'Everything', description: 'The whole index, one row per tool.', to: '#index', sample: [] as ToolSummary[] }
])

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']
const heading = `${WORDS[LAYERS.length] ?? LAYERS.length} ways to work with an agent.`

/** The Everything cell fills what is left of the last row, so the grid never ends on a gap. */
const SM_SPAN: Record<number, string> = { 1: 'sm:col-span-1', 2: 'sm:col-span-2' }
const LG_SPAN: Record<number, string> = { 1: 'lg:col-span-1', 2: 'lg:col-span-2', 3: 'lg:col-span-3', 4: 'lg:col-span-4' }
const allSpan = `${SM_SPAN[2 - (LAYERS.length % 2)]} ${LG_SPAN[4 - (LAYERS.length % 4)]}`
</script>

<template>
  <section aria-labelledby="landscape-title">
    <div class="flex flex-wrap items-end justify-between gap-6 mb-10">
      <div>
        <p class="eyebrow text-muted mb-6">
          02 / Landscape
        </p>
        <h2
          id="landscape-title"
          class="text-4xl sm:text-5xl lg:text-6xl font-medium tracking-[-0.04em] leading-none text-highlighted"
        >
          {{ heading }}
        </h2>
      </div>
      <p class="max-w-sm text-toned text-pretty">
        Pick the layer first. Most people already know whether they live in a terminal, an editor or a browser tab.
      </p>
    </div>

    <div class="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-s border-default">
      <NuxtLink
        v-for="cell in cells"
        :key="cell.key"
        :to="cell.to"
        :class="cell.key === 'all' ? allSpan : ''"
        class="group flex flex-col gap-2 min-h-64 p-7 border-e border-b border-default hover:bg-elevated/40 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-inverted"
      >
        <span class="text-8xl font-medium tracking-[-0.06em] leading-[0.85] text-highlighted group-hover:text-(--accent-text) transition-colors tabular-nums">{{ cell.count }}</span>
        <span class="mt-4 text-xl font-medium tracking-tight text-highlighted">{{ cell.label }}</span>
        <span class="text-sm text-muted">{{ cell.description }}</span>
        <span
          v-if="cell.sample.length"
          class="flex mt-auto pt-4 -space-x-1.5"
        >
          <ToolAvatar
            v-for="tool in cell.sample"
            :key="tool.slug"
            :tool="tool"
            size="sm"
            class="rounded-md ring-2 ring-(--ui-bg)"
          />
        </span>
      </NuxtLink>
    </div>
  </section>
</template>
