<script setup lang="ts">
/** The top of every page but the finder: a small label, a large title, one paragraph. */
withDefaults(defineProps<{
  eyebrow?: string
  title?: string
  description?: string
  /** Long titles, like a four tool comparison, step down a size. */
  size?: 'lg' | 'md'
}>(), { size: 'lg' })
</script>

<template>
  <header class="flex flex-col gap-8 pt-14 sm:pt-20 pb-12 sm:pb-16">
    <p
      v-if="eyebrow || $slots.eyebrow"
      class="eyebrow text-muted"
    >
      <slot name="eyebrow">
        {{ eyebrow }}
      </slot>
    </p>
    <slot name="leading" />
    <h1
      class="font-medium text-highlighted text-balance"
      :class="size === 'lg'
        ? 'text-5xl sm:text-7xl lg:text-8xl tracking-[-0.055em] leading-[0.92]'
        : 'text-4xl sm:text-6xl lg:text-7xl tracking-[-0.05em] leading-[0.95]'"
    >
      <slot name="title">
        {{ title }}
      </slot>
    </h1>
    <p
      v-if="description || $slots.description"
      class="max-w-2xl text-lg sm:text-xl leading-relaxed text-toned text-pretty"
    >
      <slot name="description">
        {{ description }}
      </slot>
    </p>
    <div
      v-if="$slots.links"
      class="flex flex-wrap items-center gap-2"
    >
      <slot name="links" />
    </div>
    <slot />
  </header>
</template>
