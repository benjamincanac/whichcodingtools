<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { LAYERS, PLANS, PLATFORMS, optionLabel } from '#shared/enums'
import type { Requirements } from '#shared/utils/match'
import { articleFor } from '#shared/utils/text'

/**
 * The four requirements most visits start from, written as a sentence the visitor edits in
 * place. Each word opens a menu that sets one value. Several values picked in the full panel
 * still read correctly here, the word just summarises them.
 */
const props = defineProps<{
  requirements: Requirements
}>()

const emit = defineEmits<{
  update: [key: keyof Requirements, value: Requirements[keyof Requirements]]
}>()

function set<K extends keyof Requirements>(key: K, value: Requirements[K]) {
  emit('update', key, value)
}

/** Same stops as the panel's slider. */
const BUDGETS: { value: number | null, label: string }[] = [
  { value: 0, label: 'nothing' },
  { value: 10, label: 'under $10 a month' },
  { value: 20, label: 'under $20 a month' },
  { value: 50, label: 'under $50 a month' },
  { value: null, label: 'whatever it takes' }
]

function choices<T extends string>(key: 'where' | 'platforms' | 'plans', none: string, options: readonly { value: T, label: string }[], label: (o: { label: string }) => string = o => o.label): DropdownMenuItem[] {
  const current = props.requirements[key] as string[]
  return [
    { label: none, type: 'checkbox', checked: current.length === 0, onSelect: () => set(key, []) },
    { type: 'separator' },
    ...options.map(option => ({
      label: label(option),
      type: 'checkbox' as const,
      checked: current.length === 1 && current[0] === option.value,
      onSelect: () => set(key, [option.value] as Requirements[typeof key])
    }))
  ]
}

const tokens = computed(() => {
  const { where, platforms, plans, budget } = props.requirements
  return {
    where: {
      text: where.length === 0 ? 'any kind of tool' : where.length === 1 ? articleFor(optionLabel(LAYERS, where[0]!)) : `${where.length} kinds of tool`,
      items: choices('where', 'any kind of tool', LAYERS, o => articleFor(o.label))
    },
    platforms: {
      text: platforms.length === 0 ? 'any platform' : platforms.map(p => optionLabel(PLATFORMS, p)).join(' and '),
      items: choices('platforms', 'any platform', PLATFORMS)
    },
    plans: {
      text: plans.length === 0 ? 'nothing' : plans.map(p => optionLabel(PLANS, p)).join(' and '),
      items: choices('plans', 'nothing', PLANS)
    },
    budget: {
      text: BUDGETS.find(b => b.value === budget)?.label ?? `under $${budget} a month`,
      items: BUDGETS.map(b => ({
        label: b.label,
        type: 'checkbox' as const,
        checked: b.value === budget,
        onSelect: () => set('budget', b.value)
      }))
    }
  }
})

const tokenClass = 'inline-flex items-baseline gap-[0.08em] text-highlighted underline decoration-(--accent-text) decoration-[0.06em] underline-offset-[0.14em] hover:decoration-[0.1em] rounded-sm cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inverted transition-[text-decoration-thickness]'
</script>

<template>
  <p class="text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.035em] leading-[1.15] text-dimmed text-balance max-w-5xl">
    I'm after
    <UDropdownMenu
      :items="tokens.where.items"
      :content="{ align: 'start' }"
      size="lg"
    >
      <button
        type="button"
        :class="tokenClass"
        :aria-label="`Kind of tool: ${tokens.where.text}`"
      >
        {{ tokens.where.text }}
      </button>
    </UDropdownMenu>
    on
    <UDropdownMenu
      :items="tokens.platforms.items"
      :content="{ align: 'start' }"
      size="lg"
    >
      <button
        type="button"
        :class="tokenClass"
        :aria-label="`Platform: ${tokens.platforms.text}`"
      >
        {{ tokens.platforms.text }}
      </button>
    </UDropdownMenu>.
    I already pay for
    <UDropdownMenu
      :items="tokens.plans.items"
      :content="{ align: 'start' }"
      size="lg"
    >
      <button
        type="button"
        :class="tokenClass"
        :aria-label="`Subscription you already pay for: ${tokens.plans.text}`"
      >
        {{ tokens.plans.text }}
      </button>
    </UDropdownMenu>
    and can spend
    <UDropdownMenu
      :items="tokens.budget.items"
      :content="{ align: 'start' }"
      size="lg"
    >
      <button
        type="button"
        :class="tokenClass"
        :aria-label="`Budget: ${tokens.budget.text}`"
      >
        {{ tokens.budget.text }}
      </button>
    </UDropdownMenu><span
      aria-hidden="true"
      class="inline-block w-[0.42em] h-[0.78em] ms-[0.08em] align-[-0.04em] bg-(--accent) motion-safe:animate-[blink_1.1s_steps(1)_infinite]"
    />
  </p>
</template>
