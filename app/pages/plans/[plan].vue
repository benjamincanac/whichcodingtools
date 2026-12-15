<script setup lang="ts">
import { PLANS, type Plan } from '#shared/enums'
import { PLAN_GROUPS, PLAN_INTROS, planPageTitle } from '#shared/content/pages'
import { planAccess, matchTool, EMPTY_REQUIREMENTS } from '#shared/utils/match'

const route = useRoute()
const plan = PLANS.find(p => p.value === route.params.plan)
if (!plan) {
  throw createError({ statusCode: 404, statusMessage: 'No such plan', fatal: true })
}

const { tools, bySlug } = await useTools()

const groups = computed(() => {
  const req = { ...EMPTY_REQUIREMENTS, plans: [plan.value as Plan] }
  const entries = tools.value
    .map(tool => ({ tool, access: planAccess(tool, plan.value as Plan, bySlug.value), match: matchTool(tool, req, bySlug.value) }))
    .filter(e => e.access)
  const pick = {
    included: () => entries.filter(e => e.access!.included),
    signin: () => entries.filter(e => !e.access!.included && !e.access!.via),
    wraps: () => entries.filter(e => Boolean(e.access!.via))
  }
  return PLAN_GROUPS.map(group => ({ ...group, items: pick[group.key]() })).filter(g => g.items.length)
})

useSeoMeta({
  title: planPageTitle(plan),
  description: PLAN_INTROS[plan.value as Plan]
})

defineOgImage('ToolSatori', {
  headline: 'I already pay for',
  title: `What you can use with ${plan.label}`,
  description: PLAN_INTROS[plan.value as Plan]
})
</script>

<template>
  <UContainer>
    <PageHero
      eyebrow="I already pay for"
      :title="planPageTitle(plan)"
      :description="PLAN_INTROS[plan.value as Plan]"
      size="md"
    >
      <template #links>
        <UButton
          label="Open in the finder"
          :to="`/?plans=${plan.value}`"
          icon="i-lucide-sliders-horizontal"
          color="neutral"
          size="lg"
          class="rounded-full"
        />
      </template>
    </PageHero>

    <div class="flex flex-col gap-24 pb-24">
      <PageSection
        v-for="(group, groupIndex) in groups"
        :key="group.key"
        :index="groupIndex + 1"
        :label="`${group.items.length} tool${group.items.length === 1 ? '' : 's'}`"
        :title="group.title"
        :description="group.description"
      >
        <div class="border-b border-default">
          <ToolRow
            v-for="({ tool, match }, index) in group.items"
            :key="tool.slug"
            :tool="tool"
            :match="match"
            :rank="index + 1"
            :eager="groupIndex === 0 && index < 4"
          />
        </div>
      </PageSection>

      <UEmpty
        v-if="!groups.length"
        icon="i-lucide-wallet"
        title="Nothing in the directory uses this plan yet"
        :description="`No tool lists ${plan.label} as a plan it is part of or signs in with.`"
      />
    </div>
  </UContainer>
</template>
