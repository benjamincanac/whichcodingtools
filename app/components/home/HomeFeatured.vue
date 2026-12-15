<script setup lang="ts">
import { LAYERS, optionLabel } from '#shared/enums'
import type { ToolSummary } from '#shared/types/tool'
import { deltaLabel, deltaPrice, type MatchResult } from '#shared/utils/match'
import { entryPriceLabel } from '#shared/utils/pricing'

/** The best fit, given the room to say why: what it costs on top of what you already pay. */
const props = defineProps<{
  tool: ToolSummary
  match: MatchResult
}>()

const headline = computed(() => {
  const extra = deltaPrice(props.match)
  if (props.match.plan && extra === 0) return '$0 more'
  if (extra) return `+$${extra}/mo`
  return entryPriceLabel(props.tool)
})
const delta = computed(() => deltaLabel(props.match))
</script>

<template>
  <article class="relative grid lg:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)] gap-x-6 gap-y-8 p-6 sm:p-8 lg:-mx-8 rounded-3xl bg-elevated/60">
    <span class="hidden lg:block eyebrow text-(--accent-text) pt-5">01</span>

    <div class="flex flex-col sm:flex-row gap-5 items-start">
      <ToolAvatar
        :tool="tool"
        size="3xl"
        eager
        class="rounded-2xl shrink-0 ring-accented"
      />
      <div class="min-w-0">
        <h2 class="text-4xl sm:text-5xl font-medium tracking-[-0.04em] leading-none text-highlighted">
          <NuxtLink
            :to="`/tools/${tool.slug}`"
            class="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inverted"
          >{{ tool.name }}</NuxtLink>
        </h2>
        <p class="eyebrow text-muted mt-3 mb-5">
          {{ tool.vendor }} · {{ optionLabel(LAYERS, tool.layer) }}<span
            v-if="tool.status === 'preview'"
            class="text-warning"
          > · Preview</span><span
            v-else-if="tool.status === 'sunset'"
            class="text-highlighted"
          > · Sunset</span>
        </p>
        <p class="text-toned max-w-md text-pretty">
          {{ tool.description }}
        </p>
      </div>
    </div>

    <div class="flex flex-col gap-6 items-start">
      <div>
        <p class="text-5xl sm:text-6xl font-medium tracking-[-0.05em] leading-[0.9] text-(--accent-text)">
          {{ headline }}
        </p>
        <p
          v-if="delta"
          class="mt-3 text-toned"
        >
          {{ delta }}
        </p>
      </div>
      <ul class="flex flex-wrap gap-2">
        <li
          v-for="reason in match.satisfied"
          :key="reason"
          class="eyebrow px-2.5 py-1.5 rounded-full bg-accented/60 text-highlighted"
        >
          ✓ {{ reason }}
        </li>
      </ul>
      <span class="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-inverted text-inverted font-medium">
        Open {{ tool.name }}
        <UIcon
          name="i-lucide-arrow-right"
          class="size-4"
        />
      </span>
    </div>
  </article>
</template>
