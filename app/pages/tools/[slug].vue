<script setup lang="ts">
import { API_BASE } from '#shared/api'
import type { ButtonProps, PageLink } from '@nuxt/ui'
import { BYOK, LAYERS, LICENSE_KINDS, PLANS, STATUSES, optionLabel, optionLabelLower } from '#shared/enums'
import type { ToolRecord } from '#shared/types/tool'
import { toolPageTitle } from '#shared/content/pages'
import { featureOptions, findByAlias, platformOptions, providerOptions, toolFacts } from '#shared/utils/tools'
import { relativeDays } from '#shared/utils/freshness'
import { entryPriceLabel, resolvePricing } from '#shared/utils/pricing'

const route = useRoute()
const { site } = useAppConfig()
const slug = computed(() => String(route.params.slug))

// Both are registered before either is awaited: the corpus and this tool are independent
// requests, and awaiting them in turn cost a full round trip on every render.
const toolsRequest = useTools()
const toolRequest = useFetch<ToolRecord>(`${API_BASE}/tools/${slug.value}.json`, {
  key: `tool-${slug.value}`
})
const [{ tools, bySlug }, { data: tool, error }] = await Promise.all([toolsRequest, toolRequest])

if (!tool.value) {
  // Renamed tools keep their old URL: SSR answers with a real 301, client-side navigation replaces the route.
  const aliased = findByAlias(slug.value, tools.value)
  if (aliased) {
    await navigateTo(`/tools/${aliased.slug}`, { redirectCode: 301, replace: true })
  } else {
    throw createError({ statusCode: 404, statusMessage: `No tool called "${slug.value}"`, fatal: true, cause: error.value })
  }
}

const t = computed(() => tool.value!)

/**
 * A tool whose pricing mirrors another one renders that tool's tier table in full, and the
 * corpus is summary shaped, so its tiers carry only the columns a card reads. Fetch the one
 * record the table is actually about. Four tools point at another today.
 */
const mirrors = computed(() => t.value.pricing.same_as)
const { data: mirrored } = await useFetch<ToolRecord | null>(() => `${API_BASE}/tools/${mirrors.value}.json`, {
  key: () => `tool-pricing-${mirrors.value ?? 'own'}`,
  immediate: Boolean(mirrors.value),
  default: () => null
})

/** Full records for the two tools the pricing table can name, over the summary corpus. */
const pricingBySlug = computed(() => {
  const map = new Map<string, ToolRecord>([[t.value.slug, t.value]])
  if (mirrored.value) map.set(mirrored.value.slug, mirrored.value)
  return map
})

const layerLabel = computed(() => optionLabel(LAYERS, t.value.layer))
const platforms = computed(() => platformOptions(t.value))
const features = computed(() => featureOptions(t.value))
const providers = computed(() => providerOptions(t.value))
const inheritsProviders = computed(() => !t.value.models.providers?.length && t.value.effective_providers.length > 0)
const successor = computed(() => t.value.successor ? bySlug.value.get(t.value.successor) : undefined)
const signInPlans = computed(() => PLANS.filter(p => t.value.models.plans.includes(p.value)))
/** Plan pages worth pointing at: the plan the tool is part of, plus the ones it signs in with. */
const planLinks = computed(() => {
  const bundled = resolvePricing(t.value, pricingBySlug.value).bundled_with
  return PLANS.filter(p => p.value === bundled || t.value.models.plans.includes(p.value))
})

const priceLabel = computed(() => entryPriceLabel(t.value))

const headerLinks = computed(() => [
  { label: 'Website', to: t.value.homepage, target: '_blank', icon: 'i-lucide-globe', color: 'neutral' as const },
  t.value.links.pricing && { label: 'Pricing', to: t.value.links.pricing, target: '_blank', icon: 'i-lucide-tag', color: 'neutral' as const, variant: 'outline' as const },
  t.value.links.repo && { label: 'Repo', to: t.value.links.repo, target: '_blank', icon: 'i-lucide-github', color: 'neutral' as const, variant: 'outline' as const },
  t.value.links.docs && { label: 'Docs', to: t.value.links.docs, target: '_blank', icon: 'i-lucide-book-open', color: 'neutral' as const, variant: 'outline' as const },
  t.value.links.changelog && { label: 'Changelog', to: t.value.links.changelog, target: '_blank', icon: 'i-lucide-scroll-text', color: 'neutral' as const, variant: 'outline' as const }
].filter(Boolean) as ButtonProps[])

const yamlUrl = computed(() => `https://github.com/${site.repo}/blob/${site.branch}/content/tools/${t.value.slug}.yml`)
const issueUrl = useIssueUrl()
const renderedAt = computed(() => new Date(t.value.freshness.computed_at))
const outdatedUrl = computed(() => issueUrl('outdated', { title: `[Outdated] ${t.value.name}`, tool: t.value.slug }))

const exploreLinks = computed<PageLink[]>(() => [
  { label: 'Compare with another tool', to: `/compare?tools=${t.value.slug}`, icon: 'i-lucide-columns-3' },
  { label: `All ${optionLabelLower(LAYERS, t.value.layer)}s`, to: `/layers/${t.value.layer}`, icon: 'i-lucide-layers' },
  ...planLinks.value.map(plan => ({ label: `Everything on ${plan.label}`, to: `/plans/${plan.value}`, icon: plan.icon })),
  { label: 'JSON', to: `${API_BASE}/tools/${t.value.slug}.json`, target: '_blank', icon: 'i-lucide-braces' }
])

const maintainLinks = computed<PageLink[]>(() => [
  { label: 'Edit this tool', to: yamlUrl.value, target: '_blank', icon: 'i-lucide-pencil' },
  { label: 'Report outdated data', to: outdatedUrl.value, target: '_blank', icon: 'i-lucide-flag' }
])

const facts = computed(() => toolFacts(t.value))
/** SPDX expressions like `AGPL-3.0-only AND MIT` step down a size instead of being cut off. */
const license = computed(() => t.value.license.spdx === 'proprietary' ? 'Closed' : t.value.license.spdx)
const editors = computed(() => facts.value.find(f => f.label === 'Editors')?.value)
const checked = computed(() => relativeDays(t.value.freshness.verified_at, renderedAt.value))
const dotClass = computed(() => ({ success: 'bg-success', warning: 'bg-warning', error: 'bg-error' }[t.value.freshness.level]))

/** Sections number themselves, since Works with and Install only show when there is data. */
const sections = computed(() => {
  const keys = ['pricing', ...(t.value.wraps.length || t.value.wrapped_by.length ? ['wraps'] : []), 'models', ...(t.value.install.length ? ['install'] : []), 'sources']
  return Object.fromEntries(keys.map((key, i) => [key, i + 1])) as Record<string, number>
})

useSeoMeta({
  title: toolPageTitle(t.value),
  description: t.value.description
})

defineOgImage('ToolSatori', {
  headline: layerLabel.value,
  title: t.value.name,
  description: t.value.description,
  meta: priceLabel.value
})

useSchemaOrg([
  defineSoftwareApp({
    name: t.value.name,
    description: t.value.description,
    url: t.value.homepage,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: platforms.value.map(p => p.label).join(', '),
    offers: t.value.entry_price !== null
      ? { price: t.value.entry_price, priceCurrency: 'USD' }
      : undefined
  })
])
</script>

<template>
  <UContainer v-if="tool">
    <PageHero>
      <template #eyebrow>
        <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{{ t.vendor }}</span>
          <span aria-hidden="true">·</span>
          <ULink
            :to="`/layers/${t.layer}`"
            class="hover:text-highlighted"
          >{{ layerLabel }}</ULink>
          <template
            v-for="layer in t.secondary_layers"
            :key="layer"
          >
            <span aria-hidden="true">·</span>
            <span>{{ optionLabel(LAYERS, layer) }}</span>
          </template>
          <UBadge
            v-if="t.status !== 'active'"
            :color="t.status === 'sunset' ? 'error' : 'warning'"
            variant="subtle"
            size="sm"
            class="rounded-full ms-1"
          >
            {{ optionLabel(STATUSES, t.status) }}
          </UBadge>
        </span>
      </template>
      <template #leading>
        <ToolAvatar
          :tool="t"
          size="3xl"
          eager
          class="size-20 rounded-2xl text-3xl"
        />
      </template>
      <template #title>
        {{ t.name }}
      </template>
      <template #description>
        {{ t.description }}
      </template>
      <template #links>
        <UButton
          v-for="(link, index) in headerLinks"
          :key="link.label"
          v-bind="link"
          :variant="index === 0 ? 'solid' : 'outline'"
          size="lg"
          class="rounded-full"
        />
        <UButton
          label="Compare"
          trailing-icon="i-lucide-arrow-right"
          :to="`/compare?tools=${t.slug}`"
          color="neutral"
          variant="ghost"
          size="lg"
          class="rounded-full"
        />
      </template>
    </PageHero>

    <dl class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 border-y border-default">
      <div class="flex flex-col gap-3 py-7 pe-6 border-e border-default">
        <dt class="eyebrow text-muted">
          Starts at
        </dt>
        <dd class="text-2xl sm:text-3xl font-medium tracking-[-0.04em] text-highlighted">
          {{ priceLabel }}
        </dd>
      </div>
      <div class="flex flex-col gap-3 py-7 px-6 md:border-e border-default">
        <dt class="eyebrow text-muted">
          Free tier
        </dt>
        <dd class="text-2xl sm:text-3xl font-medium tracking-[-0.04em] text-highlighted">
          {{ t.has_free_tier ? 'Yes' : 'None' }}
        </dd>
      </div>
      <div class="flex flex-col gap-3 py-7 pe-6 md:px-6 border-e border-t md:border-t-0 border-default">
        <dt class="eyebrow text-muted">
          Runs on
        </dt>
        <dd class="text-base font-medium text-highlighted">
          {{ platforms.map(p => p.label).join(', ') }}
          <span
            v-if="editors"
            class="block text-sm font-normal text-muted mt-1"
          >In {{ editors }}</span>
        </dd>
      </div>
      <div class="flex flex-col gap-3 py-7 px-6 lg:border-e border-t lg:border-t-0 border-default">
        <dt class="eyebrow text-muted">
          License
        </dt>
        <dd
          class="font-medium tracking-[-0.04em] text-highlighted break-words"
          :class="license.length > 12 ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'"
        >
          {{ license }}
        </dd>
      </div>
      <div class="flex flex-col gap-3 py-7 pe-6 lg:ps-6 border-t lg:border-t-0 border-default">
        <dt class="eyebrow text-muted">
          Prices checked
        </dt>
        <dd class="flex items-center gap-3 text-2xl sm:text-3xl font-medium tracking-[-0.04em] text-highlighted">
          <span
            aria-hidden="true"
            class="size-2.5 rounded-full shrink-0"
            :class="dotClass"
          />
          {{ checked }}
        </dd>
      </div>
    </dl>

    <div class="grid lg:grid-cols-12 gap-16 lg:gap-12 py-20">
      <div class="lg:col-span-9 flex flex-col gap-24 min-w-0">
        <div
          v-if="t.aliases.length || t.status === 'sunset'"
          class="flex flex-col gap-3 -mb-12"
        >
          <ToolAliasBanner
            v-if="t.aliases.length"
            :name="t.name"
            :aliases="t.aliases"
          />
          <UAlert
            v-if="t.status === 'sunset'"
            color="error"
            variant="subtle"
            icon="i-lucide-archive"
            :title="`Discontinued${t.sunset_at ? ` on ${t.sunset_at}` : ''}`"
            :description="successor ? `Succeeded by ${successor.name}.` : undefined"
            :actions="successor ? [{ label: `Go to ${successor.name}`, to: `/tools/${successor.slug}`, color: 'neutral', variant: 'outline' }] : undefined"
          />
        </div>

        <PageSection
          :index="sections.pricing"
          label="Pricing"
          :title="`${priceLabel}.`"
        >
          <ToolPricing
            :tool="t"
            :by-slug="pricingBySlug"
          />
        </PageSection>

        <PageSection
          v-if="sections.wraps"
          :index="sections.wraps"
          label="Works with"
          title="What it runs, and what runs it."
          description="“With your existing login” means the wrapped tool's subscription is reused, no second bill."
        >
          <ToolWraps
            :tool="t"
            :by-slug="bySlug"
          />
        </PageSection>

        <PageSection
          :index="sections.models"
          label="Models and features"
        >
          <div class="grid gap-12 sm:grid-cols-2">
            <div class="flex flex-col gap-4">
              <h3 class="text-xl font-medium tracking-tight text-highlighted">
                Models
              </h3>
              <div class="flex flex-wrap gap-1.5">
                <UBadge
                  v-for="provider in providers"
                  :key="provider.value"
                  color="neutral"
                  variant="outline"
                  size="lg"
                  class="rounded-full"
                  :icon="provider.icon"
                >
                  {{ provider.label }}
                </UBadge>
                <UBadge
                  v-if="t.models.local"
                  color="neutral"
                  variant="outline"
                  size="lg"
                  class="rounded-full"
                  icon="i-lucide-hard-drive"
                >
                  Local models
                </UBadge>
                <UBadge
                  color="neutral"
                  :variant="t.models.byok === 'none' ? 'soft' : 'outline'"
                  size="lg"
                  class="rounded-full"
                  icon="i-lucide-key-round"
                >
                  {{ optionLabel(BYOK, t.models.byok) }}
                </UBadge>
              </div>
              <div
                v-if="signInPlans.length"
                class="flex flex-wrap items-center gap-1.5 text-sm text-muted"
              >
                <span>Signs in with</span>
                <UBadge
                  v-for="plan in signInPlans"
                  :key="plan.value"
                  :to="`/plans/${plan.value}`"
                  :icon="plan.icon"
                  color="neutral"
                  variant="outline"
                  size="lg"
                  class="rounded-full"
                >
                  {{ plan.label }}
                </UBadge>
              </div>
              <p
                v-if="inheritsProviders"
                class="text-xs text-muted"
              >
                Inherited from the tools it runs.
              </p>
              <p
                v-if="t.models.notes"
                class="text-sm text-toned text-pretty"
              >
                {{ t.models.notes }}
              </p>
            </div>

            <div class="flex flex-col gap-4">
              <h3 class="text-xl font-medium tracking-tight text-highlighted">
                Features
              </h3>
              <div
                v-if="features.length"
                class="flex flex-wrap gap-1.5"
              >
                <UTooltip
                  v-for="feature in features"
                  :key="feature.value"
                  :text="feature.description"
                >
                  <UBadge
                    color="neutral"
                    variant="outline"
                    size="lg"
                    class="rounded-full"
                  >
                    {{ feature.label }}
                  </UBadge>
                </UTooltip>
              </div>
              <p
                v-else
                class="text-sm text-muted"
              >
                No features recorded yet.
              </p>
            </div>
          </div>
        </PageSection>

        <PageSection
          v-if="sections.install"
          :index="sections.install"
          label="Install"
        >
          <ToolInstall :install="t.install" />
        </PageSection>

        <PageSection
          :index="sections.sources"
          label="License and sources"
          title="Every fact points at a vendor page."
          description="With the date someone last checked it."
        >
          <div class="flex flex-col gap-2">
            <p class="text-toned">
              <span class="font-medium text-highlighted">{{ t.license.spdx === 'proprietary' ? 'Proprietary' : t.license.spdx }}</span>
              <span class="text-muted"> · {{ optionLabel(LICENSE_KINDS, t.license.kind) }}</span>
              <template v-if="t.license.repo">
                ·
                <ULink
                  :to="t.license.repo"
                  target="_blank"
                  class="underline underline-offset-4"
                >{{ t.license.repo.replace(/^https?:\/\/(www\.)?/, '') }}</ULink>
              </template>
            </p>
            <p
              v-if="t.license.notes"
              class="text-sm text-muted"
            >
              {{ t.license.notes }}
            </p>
          </div>
          <ul class="flex flex-col border-b border-default">
            <li
              v-for="source in t.sources"
              :key="source.url"
              class="flex flex-col sm:flex-row sm:items-center gap-2 py-4 border-t border-default"
            >
              <ULink
                :to="source.url"
                target="_blank"
                class="flex-1 min-w-0 truncate text-highlighted hover:underline underline-offset-4"
              >
                {{ source.url.replace(/^https?:\/\//, '') }}
              </ULink>
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  v-for="cover in source.covers"
                  :key="cover"
                  class="eyebrow px-2 py-1 rounded-full bg-elevated text-toned"
                >
                  {{ cover }}
                </span>
                <span class="eyebrow text-muted whitespace-nowrap ms-2">
                  {{ relativeDays(source.verified_at, renderedAt) }}
                </span>
              </div>
            </li>
          </ul>
        </PageSection>
      </div>

      <aside class="lg:col-span-3">
        <div class="lg:sticky lg:top-24 flex flex-col gap-8">
          <UPageLinks
            title="Explore"
            :links="exploreLinks"
          />
          <UPageLinks
            title="Maintain"
            :links="maintainLinks"
          />
        </div>
      </aside>
    </div>

    <NuxtLink
      :to="yamlUrl"
      target="_blank"
      class="group flex flex-wrap items-center justify-between gap-6 mb-20 p-8 sm:p-10 rounded-3xl bg-(--accent) text-neutral-950 transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--accent-text)"
    >
      <span class="text-3xl sm:text-5xl font-medium tracking-[-0.045em] leading-none">Price changed? Fix it on GitHub.</span>
      <span class="eyebrow flex items-center gap-2">content/tools/{{ t.slug }}.yml <span
        aria-hidden="true"
        class="transition-transform group-hover:translate-x-1"
      >→</span></span>
    </NuxtLink>
  </UContainer>
</template>
