<template>
  <action
    :icon="isDark ? 'light_mode' : 'dark_mode'"
    :label="t(isDark ? 'settings.themes.light' : 'settings.themes.dark')"
    @action="changeTheme"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import Action from "./Action.vue";
import { getTheme, toggleTheme } from "@/utils/theme";

const { t } = useI18n();
const isDark = ref(getTheme() === "dark");
const changeTheme = () => {
  toggleTheme();
  isDark.value = getTheme() === "dark";
};
</script>
