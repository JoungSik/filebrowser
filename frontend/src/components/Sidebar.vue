<template>
  <div v-show="active" @click="closeHovers" class="overlay"></div>
  <nav id="sidebar" :class="{ active }">
    <router-link class="sidebar-brand" to="/files/" @click="closeHovers">
      <img :src="logoURL" alt="" />
      <span>{{ name }}</span>
    </router-link>
    <template v-if="isLoggedIn">
      <button
        class="action"
        @click="toRoot"
        :class="{ 'is-current': isFiles }"
        :aria-label="$t('sidebar.myFiles')"
        :title="$t('sidebar.myFiles')"
      >
        <i class="material-icons">folder</i>
        <span>{{ $t("sidebar.myFiles") }}</span>
      </button>

      <div v-if="user.perm.create">
        <button
          @click="showHover('newDir')"
          class="action"
          :aria-label="$t('sidebar.newFolder')"
          :title="$t('sidebar.newFolder')"
        >
          <i class="material-icons">create_new_folder</i>
          <span>{{ $t("sidebar.newFolder") }}</span>
        </button>

        <button
          @click="showHover('newFile')"
          class="action"
          :aria-label="$t('sidebar.newFile')"
          :title="$t('sidebar.newFile')"
        >
          <i class="material-icons">note_add</i>
          <span>{{ $t("sidebar.newFile") }}</span>
        </button>
      </div>

      <div v-if="user.perm.admin">
        <button
          class="action"
          @click="toGlobalSettings"
          :aria-label="$t('sidebar.settings')"
          :title="$t('sidebar.settings')"
        >
          <i class="material-icons">settings_applications</i>
          <span>{{ $t("sidebar.settings") }}</span>
        </button>
      </div>
      <button
        v-if="canLogout"
        @click="logout"
        class="action"
        id="logout"
        :aria-label="$t('sidebar.logout')"
        :title="$t('sidebar.logout')"
      >
        <i class="material-icons">exit_to_app</i>
        <span>{{ $t("sidebar.logout") }}</span>
      </button>
    </template>
    <template v-else>
      <router-link
        v-if="!hideLoginButton"
        class="action"
        to="/login"
        :aria-label="$t('sidebar.login')"
        :title="$t('sidebar.login')"
      >
        <i class="material-icons">exit_to_app</i>
        <span>{{ $t("sidebar.login") }}</span>
      </router-link>

      <router-link
        v-if="signup"
        class="action"
        to="/login"
        :aria-label="$t('sidebar.signup')"
        :title="$t('sidebar.signup')"
      >
        <i class="material-icons">person_add</i>
        <span>{{ $t("sidebar.signup") }}</span>
      </router-link>
    </template>

    <div class="sidebar-bottom">
      <div class="sidebar-storage" v-if="isFiles && !disableUsedPercentage">
        <span
          ><i class="material-icons" aria-hidden="true">storage</i
          >{{ $t("sidebar.storage") }}</span
        >
        <template v-if="usage">
          <progress
            :value="usage.usedPercentage"
            max="100"
            :aria-label="$t('sidebar.storage')"
          ></progress>
          <small>{{
            $t("sidebar.diskUsed", { used: usage.used, total: usage.total })
          }}</small>
        </template>
        <small v-else>{{ $t("sidebar.storageUnavailable") }}</small>
      </div>
      <button
        v-if="isLoggedIn"
        @click="toAccountSettings"
        class="action sidebar-account"
        :title="$t('settings.profileSettings')"
      >
        <span class="account-avatar">{{
          user.username.slice(0, 2).toUpperCase()
        }}</span>
        <span>{{ user.username }}</span>
        <i class="material-icons" aria-hidden="true">manage_accounts</i>
      </button>

      <p class="credits">
        <span>
          <span v-if="disableExternal">File Browser</span>
          <a
            v-else
            rel="noopener noreferrer"
            target="_blank"
            href="https://github.com/filebrowser/filebrowser"
            >File Browser</a
          >
          <span> {{ " " }} {{ version }}</span>
        </span>
        <span>
          <a @click="help">{{ $t("sidebar.help") }}</a>
        </span>
      </p>
    </div>
  </nav>
</template>

<script>
import { ref } from "vue";
import { mapActions, mapState } from "pinia";
import { useAuthStore } from "@/stores/auth";
import { useFileStore } from "@/stores/file";
import { useLayoutStore } from "@/stores/layout";

import * as auth from "@/utils/auth";
import {
  version,
  signup,
  hideLoginButton,
  disableExternal,
  disableUsedPercentage,
  noAuth,
  logoutPage,
  loginPage,
  name,
  logoURL,
} from "@/utils/constants";
import { files as api } from "@/api";
import prettyBytes from "pretty-bytes";

export default {
  name: "sidebar",
  setup() {
    const usage = ref(null);
    return { usage, usageAbortController: new AbortController() };
  },
  inject: ["$showError"],
  computed: {
    ...mapState(useAuthStore, ["user", "isLoggedIn"]),
    ...mapState(useFileStore, ["isFiles", "req"]),
    ...mapState(useLayoutStore, ["currentPromptName"]),
    active() {
      return this.currentPromptName === "sidebar";
    },
    signup: () => signup,
    name: () => name,
    logoURL: () => logoURL,
    hideLoginButton: () => hideLoginButton,
    version: () => version,
    disableExternal: () => disableExternal,
    disableUsedPercentage: () => disableUsedPercentage,
    canLogout: () => !noAuth && (loginPage || logoutPage !== "/login"),
  },
  methods: {
    ...mapActions(useLayoutStore, ["closeHovers", "showHover"]),
    abortOngoingFetchUsage() {
      this.usageAbortController.abort();
    },
    async fetchUsage() {
      this.abortOngoingFetchUsage();
      this.usage = null;
      if (this.disableUsedPercentage || !this.req?.isDir || !this.isLoggedIn)
        return;
      const controller = new AbortController();
      this.usageAbortController = controller;
      try {
        const usage = await api.usage(this.req.url, controller.signal);
        if (controller.signal.aborted) return;
        this.usage = {
          used: prettyBytes(usage.used, { binary: true }),
          total: prettyBytes(usage.total, { binary: true }),
          usedPercentage:
            usage.total > 0
              ? Math.min(
                  100,
                  Math.max(0, Math.round((usage.used / usage.total) * 100))
                )
              : 0,
        };
      } catch {
        if (!controller.signal.aborted) this.usage = null;
      }
    },
    toRoot() {
      this.$router.push({ path: "/files" });
      this.closeHovers();
    },
    toAccountSettings() {
      this.$router.push({ path: "/settings/profile" });
      this.closeHovers();
    },
    toGlobalSettings() {
      this.$router.push({ path: "/settings/global" });
      this.closeHovers();
    },
    help() {
      this.showHover("help");
    },
    logout: auth.logout,
  },
  watch: {
    req: {
      handler() {
        this.fetchUsage();
      },
      immediate: true,
    },
  },
  unmounted() {
    this.abortOngoingFetchUsage();
  },
};
</script>
