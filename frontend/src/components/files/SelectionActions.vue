<template>
  <action
    v-for="action in availableActions"
    :key="action.prompt"
    :id="primary ? `${action.prompt}-button` : undefined"
    :icon="action.icon"
    :label="t(action.label)"
    :show="action.prompt"
  />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useAuthStore } from "@/stores/auth";
import { useFileStore } from "@/stores/file";
import Action from "@/components/header/Action.vue";

defineProps<{ primary?: boolean }>();
const { t } = useI18n();
const authStore = useAuthStore();
const fileStore = useFileStore();
const availableActions = computed(() => {
  const permissions = authStore.user?.perm;
  const count = fileStore.selectedCount;
  return [
    {
      prompt: "share",
      icon: "share",
      label: "buttons.share",
      enabled: count === 1 && permissions?.share && permissions?.download,
    },
    {
      prompt: "rename",
      icon: "mode_edit",
      label: "buttons.rename",
      enabled: count === 1 && permissions?.rename,
    },
    {
      prompt: "copy",
      icon: "content_copy",
      label: "buttons.copyFile",
      enabled: count > 0 && permissions?.create,
    },
    {
      prompt: "move",
      icon: "forward",
      label: "buttons.moveFile",
      enabled: count > 0 && permissions?.rename,
    },
    {
      prompt: "delete",
      icon: "delete",
      label: "buttons.delete",
      enabled: count > 0 && permissions?.delete,
    },
  ].filter((action) => action.enabled);
});
</script>
