<script setup lang="ts">
import type { ToolSummary } from '#shared/types/tool'

/**
 * How the data is kept honest, shown on the most recently verified tool so the receipt is
 * always a real one: its own tiers, the date they were read, and the check that gates them.
 */
const props = defineProps<{
  tools: ToolSummary[]
}>()

const stats = computed(() => [
  { value: props.tools.length, label: 'Tools' },
  { value: props.tools.filter(t => t.open_source).length, label: 'Open source' },
  { value: props.tools.filter(t => t.has_free_tier).length, label: 'With a free tier' }
])

const receipt = computed(() => {
  const tool = props.tools
    .filter(t => t.status !== 'sunset' && !t.pricing.same_as && (t.pricing.tiers ?? []).filter(tier => tier.price !== null).length >= 2)
    .sort((a, b) => b.freshness.verified_at.localeCompare(a.freshness.verified_at))[0]
  if (!tool) return null
  const lines = (tool.pricing.tiers ?? [])
    .filter(tier => tier.price !== null)
    .slice(0, 5)
    .map(tier => ({ name: tier.name, price: tier.price === 0 ? '$0' : `${tier.price_from ? 'from ' : ''}$${tier.price}${tier.per === 'user' && tier.audience === 'team' ? '/seat' : '/mo'}` }))
  return { tool, lines }
})
</script>

<template>
  <section
    aria-labelledby="receipts-title"
    class="flex flex-wrap items-center gap-16"
  >
    <div class="flex-[1_1_28rem] min-w-0">
      <p class="eyebrow text-muted mb-6">
        03 / Receipts
      </p>
      <h2
        id="receipts-title"
        class="text-5xl sm:text-6xl lg:text-8xl font-medium tracking-[-0.045em] leading-[0.95] text-highlighted"
      >
        Every price has a <span class="text-(--accent-text)">receipt</span>.
      </h2>
      <p class="mt-7 max-w-lg text-lg text-toned text-pretty">
        Each figure is read from the vendor's own page and saved as text next to the data. If the capture doesn't contain the price, the build fails. No affiliate links, no benchmarks.
      </p>
      <dl class="flex flex-wrap gap-12 mt-12">
        <div
          v-for="stat in stats"
          :key="stat.label"
          class="flex flex-col-reverse"
        >
          <dt class="eyebrow text-muted mt-2">
            {{ stat.label }}
          </dt>
          <dd class="text-6xl font-medium tracking-[-0.05em] leading-none text-highlighted tabular-nums">
            {{ stat.value }}
          </dd>
        </div>
      </dl>
    </div>

    <div
      v-if="receipt"
      class="flex-[0_1_24rem] flex justify-center"
    >
      <NuxtLink
        :to="`/tools/${receipt.tool.slug}`"
        :aria-label="`${receipt.tool.name} pricing, verified ${receipt.tool.freshness.verified_at}`"
        class="block w-full max-w-sm px-7 pt-8 pb-11 bg-[#f2f2ee] text-[#0a0a0a] font-mono text-xs leading-relaxed -rotate-[2.5deg] hover:rotate-0 transition-transform duration-300 shadow-2xl shadow-black/40 [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/16px_100%]"
      >
        <p class="text-center text-sm font-medium uppercase">
          {{ receipt.tool.name }} / Pricing
        </p>
        <p class="text-center text-neutral-600">
          Read {{ receipt.tool.freshness.verified_at }}
        </p>
        <hr class="my-3.5 border-t border-dashed border-[#0a0a0a]">
        <p
          v-for="line in receipt.lines"
          :key="line.name"
          class="flex justify-between gap-4"
        >
          <span class="truncate">{{ line.name }}</span>
          <span>{{ line.price }}</span>
        </p>
        <hr class="my-3.5 border-t border-dashed border-[#0a0a0a]">
        <p class="flex justify-between font-medium">
          <span>pnpm validate</span><span>PASS</span>
        </p>
        <p
          aria-hidden="true"
          class="mt-3.5 text-center tracking-[0.3em]"
        >
          ||| || ||| | || |||| |
        </p>
      </NuxtLink>
    </div>
  </section>
</template>
