<script setup lang="ts">
import { WRAP_VIA, optionLabel } from '#shared/enums'
import type { ToolRecord, ToolSummary } from '#shared/types/tool'
import { costDelta, deltaText } from '#shared/utils/pricing'

// The page's own tool in full, because a wrap's `notes` are rendered here, and everything it
// links to as a summary: a name, a layer and the tier a cost delta is priced off.
const props = defineProps<{
  tool: ToolRecord
  bySlug: Map<string, ToolSummary>
}>()

const runs = computed(() => props.tool.wraps
  .map(wrap => ({ wrap, target: props.bySlug.get(wrap.tool), delta: costDelta(props.tool, wrap.tool, props.bySlug) }))
  .filter(item => item.target))

const runsInside = computed(() => props.tool.wrapped_by
  .map(slug => props.bySlug.get(slug))
  .filter((t): t is ToolSummary => Boolean(t))
  .map(host => ({ host, wrap: host.wraps.find(w => w.tool === props.tool.slug)!, delta: costDelta(host, props.tool.slug, props.bySlug) })))

/** One list alone gets the full width, split into two columns of rows. */
const single = computed(() => !runs.value.length || !runsInside.value.length)
</script>

<template>
  <div
    class="grid gap-x-10 gap-y-12"
    :class="single ? '' : 'sm:grid-cols-2'"
  >
    <div
      v-if="runs.length"
      class="flex flex-col gap-3"
    >
      <h3 class="eyebrow text-muted">
        Runs
      </h3>
      <ul
        class="grid gap-x-10"
        :class="single ? 'sm:grid-cols-2' : ''"
      >
        <li
          v-for="{ wrap, target, delta } in runs"
          :key="wrap.tool"
        >
          <NuxtLink
            :to="`/tools/${target!.slug}`"
            class="flex items-start gap-4 py-4 border-t border-default hover:bg-elevated/40 transition-colors focus-visible:outline-2 focus-visible:outline-inverted"
          >
            <ToolAvatar
              :tool="target!"
              size="lg"
              class="rounded-lg"
            />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-lg font-medium tracking-tight text-highlighted">{{ target!.name }}</span>
                <span class="eyebrow px-2 py-0.5 rounded-full border border-default text-muted">via {{ optionLabel(WRAP_VIA, wrap.via) }}</span>
              </div>
              <p class="text-sm text-muted mt-0.5">
                {{ deltaText(delta) }}
              </p>
              <p
                v-if="wrap.notes"
                class="text-xs text-toned mt-1"
              >
                {{ wrap.notes }}
              </p>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </div>

    <div
      v-if="runsInside.length"
      class="flex flex-col gap-3"
    >
      <h3 class="eyebrow text-muted">
        Runs inside
      </h3>
      <ul
        class="grid gap-x-10"
        :class="single ? 'sm:grid-cols-2' : ''"
      >
        <li
          v-for="{ host, wrap, delta } in runsInside"
          :key="host.slug"
        >
          <NuxtLink
            :to="`/tools/${host.slug}`"
            class="flex items-start gap-4 py-4 border-t border-default hover:bg-elevated/40 transition-colors focus-visible:outline-2 focus-visible:outline-inverted"
          >
            <ToolAvatar
              :tool="host"
              size="lg"
              class="rounded-lg"
            />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-lg font-medium tracking-tight text-highlighted">{{ host.name }}</span>
                <span class="eyebrow px-2 py-0.5 rounded-full border border-default text-muted">via {{ optionLabel(WRAP_VIA, wrap.via) }}</span>
              </div>
              <p class="text-sm text-muted mt-0.5">
                {{ deltaText(delta) }}
              </p>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </div>
</template>
