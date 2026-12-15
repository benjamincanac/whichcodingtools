<script setup lang="ts">
const { site } = useAppConfig()

const year = new Date().getFullYear()
const dataUrl = `https://github.com/${site.repo}/tree/main/content/tools`
</script>

<template>
  <footer class="border-t border-default">
    <UContainer class="overflow-hidden">
      <p
        aria-hidden="true"
        class="pt-10 pb-6 text-[clamp(3rem,11.6vw,11rem)] font-medium tracking-[-0.06em] leading-none whitespace-nowrap text-highlighted select-none"
      >
        {{ site.name.replace(/\.tools$/, '') }}<span class="text-(--accent-text)">.tools</span>
      </p>
      <div class="flex flex-col sm:flex-row sm:items-center gap-4 pb-10 eyebrow text-muted">
        <p>© {{ year }} {{ site.name }}</p>
        <p class="sm:flex-1 text-pretty">
          Prices read off vendor pages on the date shown. <ULink
            :to="dataUrl"
            target="_blank"
            class="text-highlighted underline underline-offset-4"
          >No affiliate links, data on GitHub.</ULink>
        </p>
        <ULink
          to="https://vercel.com"
          target="_blank"
          class="flex items-center gap-2 hover:text-highlighted"
        >
          <UIcon
            name="i-simple-icons-vercel"
            class="size-3.5"
          />
          Deployed on Vercel
        </ULink>
      </div>
    </UContainer>
  </footer>
</template>
