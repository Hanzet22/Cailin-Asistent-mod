<script setup lang="ts">
import { computed, ref } from 'vue';

interface CommandItem {
  name: string;
  category: string;
  desc: string;
}

const props = defineProps<{ commands: CommandItem[] }>();
const query = ref('');

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return props.commands;
  return props.commands.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.desc.toLowerCase().includes(q)
  );
});
</script>

<template>
  <section class="max-w-4xl mx-auto p-6">
    <input
      v-model="query"
      type="search"
      placeholder="Cari perintah SFW..."
      class="w-full p-3 mb-6 border-4 border-black bg-white shadow-neo focus:outline-none"
    />
    <div class="grid gap-4 sm:grid-cols-2">
      <article
        v-for="cmd in filtered"
        :key="cmd.name"
        class="p-4 border-4 border-black bg-yellow-200 shadow-neo"
      >
        <div class="flex items-center justify-between mb-1">
          <strong class="text-lg">.{{ cmd.name }}</strong>
          <span class="px-2 py-0.5 text-xs font-bold border-2 border-black bg-lime-300">
            {{ cmd.category }}
          </span>
        </div>
        <p class="text-sm">{{ cmd.desc }}</p>
      </article>
    </div>
  </section>
</template>
