<script setup lang="ts">
import { LAYERS, type Layer } from '#shared/enums'
import { LAYER_INTROS, LAYER_SECONDARY_INTRO, layerPageTitle, layerSecondaryTitle } from '#shared/content/pages'

const route = useRoute()
const layer = LAYERS.find(l => l.value === route.params.layer)
if (!layer) {
  throw createError({ statusCode: 404, statusMessage: 'No such layer', fatal: true })
}

const { tools } = await useTools()
const primary = computed(() => tools.value.filter(t => t.layer === layer.value))
const secondary = computed(() => tools.value.filter(t => t.secondary_layers.includes(layer.value as Layer)))

useSeoMeta({
  title: layerPageTitle(layer),
  description: LAYER_INTROS[layer.value as Layer]
})

defineOgImage('ToolSatori', {
  headline: 'Layer',
  title: `${layer.label}s`,
  description: LAYER_INTROS[layer.value as Layer]
})
</script>

<template>
  <UContainer>
    <PageHero
      eyebrow="Layer"
      :title="`${layer.label}s`"
      :description="LAYER_INTROS[layer.value as Layer]"
    >
      <template #links>
        <UButton
          label="Open in the finder"
          :to="`/?where=${layer.value}`"
          icon="i-lucide-sliders-horizontal"
          color="neutral"
          size="lg"
          class="rounded-full"
        />
        <UButton
          label="Compare all"
          :to="`/compare?tools=${primary.slice(0, 4).map(t => t.slug).join(',')}`"
          icon="i-lucide-columns-3"
          color="neutral"
          variant="outline"
          size="lg"
          class="rounded-full"
        />
      </template>
      <p class="flex items-end gap-4">
        <span class="text-7xl sm:text-8xl font-medium tracking-[-0.06em] leading-[0.8] text-(--accent-text) tabular-nums">{{ primary.length }}</span>
        <span class="eyebrow text-muted">in the index</span>
      </p>
    </PageHero>

    <div class="flex flex-col gap-24 pb-24">
      <div class="border-b border-default">
        <ToolRow
          v-for="(tool, index) in primary"
          :key="tool.slug"
          :tool="tool"
          :rank="index + 1"
          :eager="index < 4"
        />
      </div>

      <PageSection
        v-if="secondary.length"
        label="Also"
        :title="`${layerSecondaryTitle(layer)} (${secondary.length})`"
        :description="LAYER_SECONDARY_INTRO"
      >
        <div class="border-b border-default">
          <ToolRow
            v-for="(tool, index) in secondary"
            :key="tool.slug"
            :tool="tool"
            :rank="index + 1"
          />
        </div>
      </PageSection>
    </div>
  </UContainer>
</template>
