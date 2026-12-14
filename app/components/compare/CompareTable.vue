<script setup lang="ts">
import type { ToolSummary } from '#shared/types/tool'
import { compareTools, type CompareRow } from '#shared/utils/compare'

const props = defineProps<{
  tools: ToolSummary[]
  bySlug: Map<string, ToolSummary>
}>()

/** A row differs when any two cells read differently. Identical rows dim so the rest stand out. */
function differs(row: CompareRow) {
  return new Set(row.cells.map(cell => `${cell.text}\u0000${cell.detail ?? ''}`)).size > 1
}

const onlyDifferences = ref(false)

const all = computed(() => compareTools(props.tools, props.bySlug)
  .map(group => ({ ...group, rows: group.rows.map(row => ({ ...row, differs: differs(row) })) })))

const groups = computed(() => all.value
  // With one tool left nothing differs, and the toggle is hidden, so the filter must not apply.
  .map(group => ({ ...group, rows: onlyDifferences.value && props.tools.length > 1 ? group.rows.filter(row => row.differs) : group.rows }))
  .filter(group => group.rows.length))

const counts = computed(() => {
  const rows = all.value.flatMap(group => group.rows)
  return { differ: rows.filter(row => row.differs).length, total: rows.length }
})
</script>

<template>
  <div class="flex flex-col gap-10">
    <div
      v-if="tools.length > 1"
      class="flex flex-wrap items-center gap-x-6 gap-y-4 p-6 sm:px-8 rounded-3xl bg-elevated/60"
    >
      <span class="text-5xl font-medium tracking-[-0.05em] leading-none text-(--accent-text) tabular-nums">{{ counts.differ }}</span>
      <span class="text-lg leading-snug text-toned">of {{ counts.total }} things differ.{{ onlyDifferences ? "" : " Matching rows are dimmed." }}</span>
      <div
        role="group"
        aria-label="Rows to show"
        class="flex gap-1 p-1 ms-auto rounded-full border border-default"
      >
        <UButton
          label="Everything"
          color="neutral"
          :variant="onlyDifferences ? 'ghost' : 'solid'"
          class="rounded-full"
          :aria-pressed="!onlyDifferences"
          @click="onlyDifferences = false"
        />
        <UButton
          label="Only differences"
          color="neutral"
          :variant="onlyDifferences ? 'solid' : 'ghost'"
          class="rounded-full"
          :aria-pressed="onlyDifferences"
          @click="onlyDifferences = true"
        />
      </div>
    </div>

    <div class="overflow-x-auto relative">
      <table class="w-full min-w-160">
        <thead>
          <tr>
            <th class="w-1/5 pb-6" />
            <th
              v-for="tool in tools"
              :key="tool.slug"
              class="pb-6 pe-6 text-left align-bottom"
            >
              <ULink
                :to="`/tools/${tool.slug}`"
                class="group flex flex-col gap-3"
              >
                <ToolAvatar
                  :tool="tool"
                  size="xl"
                  class="rounded-xl"
                />
                <span class="text-2xl sm:text-3xl font-medium tracking-[-0.04em] leading-none text-highlighted group-hover:underline underline-offset-4">{{ tool.name }}</span>
                <ToolFreshness
                  :freshness="tool.freshness"
                  variant="dot"
                />
              </ULink>
            </th>
          </tr>
        </thead>
        <tbody
          v-for="group in groups"
          :key="group.key"
        >
          <tr>
            <th
              :colspan="tools.length + 1"
              class="pt-10 pb-3 text-left eyebrow font-normal text-muted"
            >
              {{ group.label }}
            </th>
          </tr>
          <tr
            v-for="row in group.rows"
            :key="row.key"
            class="border-t border-default"
          >
            <th
              scope="row"
              class="py-4 pe-6 text-left eyebrow font-normal text-muted align-top"
            >
              {{ row.label }}
            </th>
            <td
              v-for="(cell, index) in row.cells"
              :key="index"
              class="py-4 pe-6 align-top whitespace-pre-wrap max-w-72"
            >
              <div class="flex items-start gap-2">
                <UIcon
                  v-if="cell.ok !== undefined"
                  :name="cell.ok ? 'i-lucide-check' : 'i-lucide-minus'"
                  class="mt-1 size-4 shrink-0"
                  :class="cell.ok ? 'text-(--accent-text)' : 'text-dimmed'"
                />
                <div class="min-w-0">
                  <ULink
                    v-if="cell.href"
                    :to="cell.href"
                    target="_blank"
                    class="break-all text-highlighted underline underline-offset-4"
                  >
                    {{ cell.text }}
                  </ULink>
                  <div
                    v-else
                    class="text-base sm:text-lg tracking-tight"
                    :class="cell.ok === false || !row.differs ? 'text-muted' : 'font-medium text-highlighted'"
                  >
                    {{ cell.text }}
                  </div>
                  <div
                    v-if="cell.detail"
                    class="text-sm text-muted"
                  >
                    {{ cell.detail }}
                  </div>
                </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
