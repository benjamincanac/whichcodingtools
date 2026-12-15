<script setup lang="ts">
import type { ToolSummary } from '#shared/types/tool'
import { deltaLabel, type MatchResult } from '#shared/utils/match'
import { entryPriceLabel } from '#shared/utils/pricing'

/**
 * One line of the index. With requirements set it says why the tool fits or what it misses,
 * without them it falls back to the description.
 */
const props = defineProps<{
  tool: ToolSummary
  rank: number
  match?: MatchResult
  eager?: boolean
}>()

const delta = computed(() => deltaLabel(props.match))
const price = computed(() => entryPriceLabel(props.tool))
const reasons = computed(() => {
  if (!props.match) return []
  const missing = props.match.missing.map(text => ({ text, ok: false }))
  if (delta.value) return [{ text: delta.value, ok: true }, ...missing]
  return missing
})
</script>

<template>
  <NuxtLink
    :to="`/tools/${tool.slug}`"
    class="group grid grid-cols-[2rem_minmax(0,1fr)_auto] sm:grid-cols-[3rem_minmax(0,1.1fr)_minmax(0,1.3fr)_9rem_1.5rem] gap-x-4 sm:gap-x-6 gap-y-2 items-center py-5 border-t border-default hover:bg-elevated/40 transition-colors focus-visible:outline-2 focus-visible:outline-inverted"
  >
    <span class="eyebrow text-muted tabular-nums">{{ String(rank).padStart(2, '0') }}</span>

    <span class="flex items-center gap-4 min-w-0">
      <ToolAvatar
        :tool="tool"
        size="xl"
        :eager="eager"
        class="rounded-xl shrink-0"
      />
      <span class="min-w-0">
        <span class="block text-xl sm:text-2xl font-medium tracking-[-0.03em] leading-tight text-highlighted">{{ tool.name }}</span>
        <span class="block eyebrow text-muted truncate mt-1">{{ tool.vendor }}</span>
      </span>
    </span>

    <span class="col-start-2 col-span-2 sm:col-start-auto sm:col-span-1 text-sm text-toned min-w-0">
      <template v-if="reasons.length">
        <span
          v-for="reason in reasons"
          :key="reason.text"
          class="flex items-baseline gap-2"
        >
          <span
            aria-hidden="true"
            class="font-mono"
            :class="reason.ok ? 'text-(--accent-text)' : 'text-muted'"
          >{{ reason.ok ? '✓' : '✕' }}</span>
          <span :class="reason.ok ? 'text-highlighted' : ''">{{ reason.text }}</span>
        </span>
      </template>
      <span
        v-else
        class="line-clamp-2"
      >{{ tool.description }}</span>
    </span>

    <span class="row-start-1 col-start-3 sm:row-start-auto sm:col-start-auto text-right">
      <span class="block text-lg sm:text-xl font-medium tracking-[-0.03em] text-highlighted whitespace-nowrap">{{ price }}</span>
      <span class="flex items-center justify-end gap-2 mt-0.5">
        <span
          v-if="tool.status === 'preview'"
          class="eyebrow text-warning"
        >Preview</span>
        <ToolFreshness
          v-if="tool.status !== 'sunset'"
          :freshness="tool.freshness"
          variant="dot"
        />
        <span
          v-else
          class="eyebrow text-muted"
        >Sunset</span>
      </span>
    </span>

    <UIcon
      name="i-lucide-arrow-up-right"
      class="hidden sm:block size-5 text-muted group-hover:text-highlighted transition-colors justify-self-end"
    />
  </NuxtLink>
</template>
