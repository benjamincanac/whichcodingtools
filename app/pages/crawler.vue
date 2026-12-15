<script setup lang="ts">
import { CRAWLER_PAGE } from '#shared/content/crawler'

useSeoMeta({
  title: CRAWLER_PAGE.title,
  description: CRAWLER_PAGE.description
})

defineOgImage('ToolSatori', {
  headline: 'Crawler',
  title: 'What the agent reads, and how to reach a person about it',
  description: CRAWLER_PAGE.description
})

/**
 * The one bit of markup in the prose: the user agent and the robots tokens are code. Split on
 * the backticks, so the odd segments are code and nothing goes through `v-html`.
 */
function segments(text: string): { code: boolean, text: string }[] {
  return text.split('`').map((part, i) => ({ code: i % 2 === 1, text: part })).filter(s => s.text)
}
</script>

<template>
  <UContainer>
    <PageHero
      eyebrow="Crawler"
      :title="CRAWLER_PAGE.title"
      :description="CRAWLER_PAGE.description"
      size="md"
    />

    <div class="flex flex-col gap-20 pb-24 max-w-3xl">
      <PageSection
        v-for="(section, index) in CRAWLER_PAGE.sections"
        :key="section.title"
        :index="index + 1"
        :label="section.title"
      >
        <div class="flex flex-col gap-4">
          <p
            v-for="paragraph in section.paragraphs"
            :key="paragraph"
            class="text-lg leading-relaxed text-toned text-pretty"
          >
            <template
              v-for="(segment, i) in segments(paragraph)"
              :key="i"
            >
              <code
                v-if="segment.code"
                class="font-mono text-base text-highlighted"
              >{{ segment.text }}</code>
              <span v-else>{{ segment.text }}</span>
            </template>
          </p>
        </div>
      </PageSection>

      <PageSection
        :index="CRAWLER_PAGE.sections.length + 1"
        :label="CRAWLER_PAGE.contact.title"
      >
        <p class="text-lg leading-relaxed text-toned text-pretty">
          {{ CRAWLER_PAGE.contact.text }}
        </p>
        <UButton
          :to="CRAWLER_PAGE.contact.href"
          target="_blank"
          icon="i-simple-icons-github"
          color="neutral"
          size="lg"
          class="rounded-full self-start"
          :label="CRAWLER_PAGE.contact.label"
        />
      </PageSection>
    </div>
  </UContainer>
</template>
