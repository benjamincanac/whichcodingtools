<script setup lang="ts">
/** A numbered section: `01 / Pricing` over a large heading, with room for a control on the right. */
defineProps<{
  index?: number
  label: string
  title?: string
  description?: string
}>()
</script>

<template>
  <section class="flex flex-col gap-8">
    <div class="flex flex-wrap items-end justify-between gap-6">
      <div class="min-w-0">
        <!-- Without a title the label is the section's only heading, so it is the h2. -->
        <component
          :is="title ? 'p' : 'h2'"
          class="eyebrow text-muted mb-5"
        >
          <template v-if="index">
            {{ String(index).padStart(2, '0') }} /
          </template>{{ label }}
        </component>
        <h2
          v-if="title"
          class="text-3xl sm:text-5xl font-medium tracking-[-0.045em] leading-none text-highlighted text-balance"
        >
          {{ title }}
        </h2>
        <p
          v-if="description"
          class="mt-4 max-w-xl text-toned text-pretty"
        >
          {{ description }}
        </p>
      </div>
      <slot name="actions" />
    </div>
    <slot />
  </section>
</template>
