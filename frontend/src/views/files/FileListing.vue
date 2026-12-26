<template>
  <div class="file-browser">
    <header-bar showMenu showLogo>
      <search />
      <title />
      <action
        class="search-button"
        icon="search"
        :label="t('buttons.search')"
        @action="openSearch()"
      />

      <template #actions>
        <theme-toggle />
        <selection-actions v-if="!isMobile" primary />

        <action
          v-if="headerButtons.shell"
          icon="code"
          :label="t('buttons.shell')"
          @action="layoutStore.toggleShell"
        />
        <action
          v-if="headerButtons.download"
          icon="file_download"
          :label="t('buttons.download')"
          @action="download"
          :counter="fileStore.selectedCount"
        />
        <action icon="info" :label="t('buttons.info')" show="info" />
        <action
          icon="check_circle"
          :label="t('buttons.selectMultiple')"
          @action="toggleMultipleSelection"
        />
      </template>
    </header-bar>
    <input
      hidden
      type="file"
      id="upload-input"
      @change="uploadInput"
      multiple
    />
    <input
      hidden
      type="file"
      id="upload-folder-input"
      @change="uploadInput"
      webkitdirectory
      multiple
    />

    <div
      v-if="isMobile && fileStore.selectedCount > 0"
      id="file-selection"
      :class="{
        'file-selection-margin-bottom': fileStore.multiple,
      }"
    >
      <span v-if="fileStore.selectedCount > 0">
        {{ t("prompts.filesSelected", fileStore.selectedCount) }}
      </span>
      <selection-actions primary />
    </div>

    <div v-if="layoutStore.loading">
      <h2 class="message delayed">
        <div class="spinner">
          <div class="bounce1"></div>
          <div class="bounce2"></div>
          <div class="bounce3"></div>
        </div>
        <span>{{ t("files.loading") }}</span>
      </h2>
    </div>
    <template v-else>
      <div class="listing-heading">
        <div>
          <h1>{{ fileStore.req?.name || t("sidebar.myFiles") }}</h1>
          <p>{{ t("files.manageFiles") }}</p>
        </div>
        <div class="listing-heading-actions" v-if="headerButtons.upload">
          <button class="button" @click="layoutStore.showHover('newDir')">
            <i class="material-icons" aria-hidden="true">create_new_folder</i>
            {{ t("sidebar.newFolder") }}
          </button>
          <button
            id="upload-button"
            class="button button--blue"
            @click="uploadFunc"
          >
            <i class="material-icons" aria-hidden="true">file_upload</i>
            {{ t("buttons.upload") }}
          </button>
        </div>
      </div>
      <section class="file-panel" :aria-label="t('files.files')">
        <div class="listing-toolbar">
          <label class="listing-select-all">
            <input
              type="checkbox"
              :checked="allSelected"
              :indeterminate="fileStore.selectedCount > 0 && !allSelected"
              :disabled="!fileStore.req?.items.length"
              @change="toggleSelectAll"
            />
            <span>{{ t("files.selectAll") }}</span>
            <span class="listing-count">{{
              fileStore.req?.items.length ?? 0
            }}</span>
          </label>
          <div class="listing-controls">
            <select
              :aria-label="t('files.sortBy')"
              :value="fileStore.req?.sorting.by"
              :disabled="isSavingPreference"
              @change="changeSort"
            >
              <option value="name">{{ t("files.sortByName") }}</option>
              <option value="modified">
                {{ t("files.sortByLastModified") }}
              </option>
              <option value="size">{{ t("files.sortBySize") }}</option>
            </select>
            <action
              :icon="ascOrdered ? 'arrow_upward' : 'arrow_downward'"
              :label="t(ascOrdered ? 'files.descending' : 'files.ascending')"
              :disabled="isSavingPreference"
              @action="sort(fileStore.req?.sorting.by || 'name')"
            />
            <div
              class="listing-view-options"
              role="group"
              :aria-label="t('buttons.switchView')"
            >
              <action
                v-for="mode in viewModes"
                :key="mode.value"
                :icon="mode.icon"
                :label="t(mode.label)"
                :aria-pressed="authStore.user?.viewMode === mode.value"
                :disabled="isSavingPreference"
                @action="switchView(mode.value)"
              />
            </div>
          </div>
        </div>
        <div
          v-if="
            (fileStore.req?.numDirs ?? 0) + (fileStore.req?.numFiles ?? 0) == 0
          "
        >
          <h2 class="message">
            <i class="material-icons">sentiment_dissatisfied</i>
            <span>{{ t("files.lonely") }}</span>
          </h2>
        </div>
        <div
          v-else
          id="listing"
          ref="listing"
          class="file-icons"
          data-clear-on-click="true"
          :class="authStore.user?.viewMode ?? ''"
          @click="handleEmptyAreaClick"
        >
          <div>
            <div class="item header">
              <div>
                <p
                  :class="{ active: nameSorted }"
                  class="name"
                  role="button"
                  tabindex="0"
                  @click="sort('name')"
                  @keydown.enter.prevent="sort('name')"
                  @keydown.space.prevent="sort('name')"
                  :title="t('files.sortByName')"
                  :aria-label="t('files.sortByName')"
                >
                  <span>{{ t("files.name") }}</span>
                  <i class="material-icons">{{ nameIcon }}</i>
                </p>

                <p
                  :class="{ active: sizeSorted }"
                  class="size"
                  role="button"
                  tabindex="0"
                  @click="sort('size')"
                  @keydown.enter.prevent="sort('size')"
                  @keydown.space.prevent="sort('size')"
                  :title="t('files.sortBySize')"
                  :aria-label="t('files.sortBySize')"
                >
                  <span>{{ t("files.size") }}</span>
                  <i class="material-icons">{{ sizeIcon }}</i>
                </p>
                <p
                  :class="{ active: modifiedSorted }"
                  class="modified"
                  role="button"
                  tabindex="0"
                  @click="sort('modified')"
                  @keydown.enter.prevent="sort('modified')"
                  @keydown.space.prevent="sort('modified')"
                  :title="t('files.sortByLastModified')"
                  :aria-label="t('files.sortByLastModified')"
                >
                  <span>{{ t("files.lastModified") }}</span>
                  <i class="material-icons">{{ modifiedIcon }}</i>
                </p>
              </div>
            </div>
          </div>

          <template v-for="group in visibleGroups" :key="group.label">
            <h2 data-clear-on-click="true">{{ t(group.label) }}</h2>
            <div
              class="listing-group"
              data-clear-on-click="true"
              @contextmenu="showContextMenu"
            >
              <item
                v-for="item in group.items"
                :key="item.url"
                :index="item.index"
                :name="item.name"
                :is-dir="item.isDir"
                :url="item.url"
                :modified="item.modified"
                :type="item.type"
                :size="item.size"
                :path="item.path"
              />
            </div>
          </template>

          <div :class="{ active: fileStore.multiple }" id="multiple-selection">
            <p>{{ t("files.multipleSelectionEnabled") }}</p>
            <div
              @click="() => (fileStore.multiple = false)"
              tabindex="0"
              role="button"
              :title="t('buttons.clear')"
              :aria-label="t('buttons.clear')"
              class="action"
            >
              <i class="material-icons">clear</i>
            </div>
          </div>
        </div>
        <footer class="listing-footer" role="status">
          <span
            >{{
              t("files.folderCount", { count: fileStore.req?.numDirs ?? 0 })
            }}
            ·
            {{
              t("files.fileCount", { count: fileStore.req?.numFiles ?? 0 })
            }}</span
          >
          <span>{{
            t("files.selectionCount", { count: fileStore.selectedCount })
          }}</span>
        </footer>
      </section>
    </template>
    <context-menu
      :show="isContextMenuVisible"
      :pos="contextMenuPos"
      @hide="hideContextMenu"
    >
      <selection-actions />
      <action
        v-if="headerButtons.download"
        icon="file_download"
        :label="t('buttons.download')"
        @action="download"
        :counter="fileStore.selectedCount"
      />
      <action icon="info" :label="t('buttons.info')" show="info" />
    </context-menu>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from "@/stores/auth";
import { useClipboardStore } from "@/stores/clipboard";
import { useFileStore } from "@/stores/file";
import { useLayoutStore } from "@/stores/layout";

import { users, files as api } from "@/api";
import { enableExec } from "@/utils/constants";
import * as upload from "@/utils/upload";
import { useFileUpload } from "@/composables/useFileUpload";
import { throttle } from "lodash-es";

import HeaderBar from "@/components/header/HeaderBar.vue";
import Action from "@/components/header/Action.vue";
import Search from "@/components/Search.vue";
import Item from "@/components/files/ListingItem.vue";
import SelectionActions from "@/components/files/SelectionActions.vue";
import ContextMenu from "@/components/ContextMenu.vue";
import ThemeToggle from "@/components/header/ThemeToggle.vue";
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useRoute, onBeforeRouteUpdate } from "vue-router";
import { useI18n } from "vue-i18n";
import { storeToRefs } from "pinia";
import { removePrefix } from "@/api/utils";

const showLimit = ref<number>(50);
const dragCounter = ref<number>(0);
const width = ref<number>(window.innerWidth);
const itemWeight = ref<number>(0);
const isContextMenuVisible = ref<boolean>(false);
const contextMenuPos = ref<{ x: number; y: number }>({ x: 0, y: 0 });

const $showError = inject<IToastError>("$showError")!;

const clipboardStore = useClipboardStore();
const authStore = useAuthStore();
const fileStore = useFileStore();
const layoutStore = useLayoutStore();

const { req } = storeToRefs(fileStore);
const { uploadInput, submitUpload } = useFileUpload();

const route = useRoute();
onBeforeRouteUpdate(() => {
  hideContextMenu();
});

const { t } = useI18n();

const listing = ref<HTMLElement | null>(null);
const isSavingPreference = ref(false);
const viewModes: { value: ViewModeType; icon: string; label: string }[] = [
  { value: "list", icon: "view_list", label: "files.listView" },
  { value: "mosaic", icon: "grid_view", label: "files.gridView" },
  {
    value: "mosaic gallery",
    icon: "photo_library",
    label: "files.galleryView",
  },
];
const allSelected = computed(
  () =>
    !!fileStore.req?.items.length &&
    fileStore.selectedCount === fileStore.req.items.length
);
const toggleSelectAll = () => {
  fileStore.selected = allSelected.value
    ? []
    : (fileStore.req?.items.map((item) => item.index) ?? []);
};
const changeSort = (event: Event) => {
  const by = (event.target as HTMLSelectElement).value;
  void sort(by, by === "name");
};

const nameSorted = computed(() =>
  fileStore.req ? fileStore.req.sorting.by === "name" : false
);

const sizeSorted = computed(() =>
  fileStore.req ? fileStore.req.sorting.by === "size" : false
);

const modifiedSorted = computed(() =>
  fileStore.req ? fileStore.req.sorting.by === "modified" : false
);

const ascOrdered = computed(() =>
  fileStore.req ? fileStore.req.sorting.asc : false
);

const items = computed(() => {
  const dirs: ResourceItem[] = [];
  const files: ResourceItem[] = [];

  fileStore.req?.items.forEach((item) => {
    if (item.isDir) {
      dirs.push(item);
    } else {
      files.push(item);
    }
  });

  return { dirs, files };
});

const visibleGroups = computed(() =>
  [
    {
      label: "files.folders",
      items: items.value.dirs.slice(0, showLimit.value),
    },
    {
      label: "files.files",
      items: items.value.files.slice(
        0,
        Math.max(0, showLimit.value - items.value.dirs.length)
      ),
    },
  ].filter((group) => group.items.length > 0)
);

const nameIcon = computed(() => {
  if (nameSorted.value && !ascOrdered.value) {
    return "arrow_upward";
  }

  return "arrow_downward";
});

const sizeIcon = computed(() => {
  if (sizeSorted.value && ascOrdered.value) {
    return "arrow_downward";
  }

  return "arrow_upward";
});

const modifiedIcon = computed(() => {
  if (modifiedSorted.value && ascOrdered.value) {
    return "arrow_downward";
  }

  return "arrow_upward";
});

const headerButtons = computed(() => {
  return {
    upload: authStore.user?.perm.create,
    download: authStore.user?.perm.download,
    shell: authStore.user?.perm.execute && enableExec,
  };
});

const isMobile = computed(() => {
  return width.value <= 736;
});

watch(req, () => {
  // Reset the show value
  showLimit.value = 50;

  nextTick(() => {
    // Ensures that the listing is displayed
    // How much every listing item affects the window height
    setItemWeight();

    // Scroll to the item opened previously
    if (!revealPreviousItem()) {
      // Fill and fit the window with listing items
      fillWindow(true);
    }
  });
});

onMounted(() => {
  // How much every listing item affects the window height
  setItemWeight();

  // Scroll to the item opened previously
  if (!revealPreviousItem()) {
    // Fill and fit the window with listing items
    fillWindow(true);
  }

  // Add the needed event listeners to the window and document.
  window.addEventListener("keydown", keyEvent);
  window.addEventListener("scroll", scrollEvent);
  window.addEventListener("resize", windowsResize);

  if (!authStore.user?.perm.create) return;
  document.addEventListener("dragover", preventDefault);
  document.addEventListener("dragenter", dragEnter);
  document.addEventListener("dragleave", dragLeave);
  document.addEventListener("drop", drop);
});

onBeforeUnmount(() => {
  // Remove event listeners before destroying this page.
  window.removeEventListener("keydown", keyEvent);
  window.removeEventListener("scroll", scrollEvent);
  window.removeEventListener("resize", windowsResize);
  scrollEvent.cancel();
  windowsResize.cancel();

  if (authStore.user && !authStore.user?.perm.create) return;
  document.removeEventListener("dragover", preventDefault);
  document.removeEventListener("dragenter", dragEnter);
  document.removeEventListener("dragleave", dragLeave);
  document.removeEventListener("drop", drop);
});

const keyEvent = (event: KeyboardEvent) => {
  if (event.isComposing) return;
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k" &&
    layoutStore.currentPrompt === null
  ) {
    event.preventDefault();
    openSearch();
    return;
  }
  const target = event.target as HTMLElement;
  if (target?.closest?.('input, textarea, select, [contenteditable="true"]'))
    return;
  // No prompts are shown
  if (layoutStore.currentPrompt !== null) {
    return;
  }

  if (event.key === "Escape") {
    // Reset files selection.
    fileStore.selected = [];
  }

  if (event.key === "Delete") {
    if (!authStore.user?.perm.delete || fileStore.selectedCount == 0) return;

    // Show delete prompt.
    layoutStore.showHover("delete");
  }

  if (event.key === "F2") {
    if (!authStore.user?.perm.rename || fileStore.selectedCount !== 1) return;

    // Show rename prompt.
    layoutStore.showHover("rename");
  }

  // Ctrl is pressed
  if (!event.ctrlKey && !event.metaKey) {
    return;
  }

  switch (event.key) {
    case "f":
    case "F":
      if (event.shiftKey) {
        event.preventDefault();
        layoutStore.showHover("search");
      }
      break;
    case "c":
    case "x":
      copyCut(event);
      break;
    case "v":
      paste(event);
      break;
    case "a":
      event.preventDefault();
      fileStore.selected = fileStore.req?.items.map((item) => item.index) ?? [];
      break;
    case "s":
      event.preventDefault();
      document.getElementById("download-button")?.click();
      break;
  }
};

const preventDefault = (event: Event) => {
  // Wrapper around prevent default.
  event.preventDefault();
};

const copyCut = (event: Event | KeyboardEvent): void => {
  if ((event.target as HTMLElement).tagName?.toLowerCase() === "input") return;

  if (fileStore.req === null) return;

  const items = [];

  for (const i of fileStore.selected) {
    items.push({
      from: fileStore.req.items[i].url,
      name: fileStore.req.items[i].name,
      size: fileStore.req.items[i].size,
      isDir: fileStore.req.items[i].isDir,
      modified: fileStore.req.items[i].modified,
    });
  }

  if (items.length === 0) {
    return;
  }

  clipboardStore.$patch({
    key: (event as KeyboardEvent).key,
    items,
    path: route.path,
  });
};

const paste = async (event: Event) => {
  if ((event.target as HTMLElement).tagName?.toLowerCase() === "input") return;

  // TODO router location should it be
  const items: any[] = [];

  for (const item of clipboardStore.items) {
    const from = item.from.endsWith("/") ? item.from.slice(0, -1) : item.from;
    const to = route.path + encodeURIComponent(item.name);
    items.push({
      from,
      to,
      name: item.name,
      size: item.size,
      isDir: item.isDir,
      modified: item.modified,
      overwrite: false,
      rename: clipboardStore.path == route.path,
    });
  }

  if (items.length === 0) {
    return;
  }

  const preselect = removePrefix(route.path) + items[0].name;

  let action = (overwrite?: boolean, rename?: boolean) => {
    api
      .copy(items, overwrite, rename)
      .then(() => {
        fileStore.preselect = preselect;
        fileStore.reload = true;
      })
      .catch($showError);
  };

  if (clipboardStore.key === "x") {
    action = (overwrite, rename) => {
      api
        .move(items, overwrite, rename)
        .then(() => {
          clipboardStore.resetClipboard();
          fileStore.preselect = preselect;
          fileStore.reload = true;
        })
        .catch($showError);
    };
  }

  const path = route.path.endsWith("/") ? route.path : route.path + "/";
  const conflict = await upload.checkConflict(items, path, true);

  if (conflict.length > 0) {
    layoutStore.showHover({
      prompt: "resolve-conflict",
      props: {
        conflict: conflict,
      },
      confirm: (event: Event, result: Array<ConflictingResource>) => {
        event.preventDefault();
        layoutStore.closeHovers();
        for (let i = result.length - 1; i >= 0; i--) {
          const item = result[i];
          if (item.checked.length == 2) {
            items[item.index].rename = true;
          } else if (item.checked.length == 1 && item.checked[0] == "origin") {
            items[item.index].overwrite = true;
          } else {
            items.splice(item.index, 1);
          }
        }
        if (items.length > 0) {
          action();
        }
      },
    });

    return;
  }

  action(false, false);
};

const scrollEvent = throttle(() => {
  const totalItems =
    (fileStore.req?.numDirs ?? 0) + (fileStore.req?.numFiles ?? 0);

  // All items are displayed
  if (showLimit.value >= totalItems || itemWeight.value <= 0) return;

  const currentPos = window.innerHeight + window.scrollY;

  // Trigger at the 75% of the window height
  const triggerPos = document.body.offsetHeight - window.innerHeight * 0.25;

  if (currentPos > triggerPos) {
    // Quantity of items needed to fill 2x of the window height
    const showQuantity = Math.ceil((window.innerHeight * 2) / itemWeight.value);

    // Increase the number of displayed items
    showLimit.value += showQuantity;
  }
}, 100);

const dragEnter = () => {
  dragCounter.value++;

  // When the user starts dragging an item, put every
  // file on the listing with 50% opacity.
  const items = document.getElementsByClassName("item");

  Array.from(items).forEach((file: Element) => {
    (file as HTMLElement).style.opacity = "0.5";
  });
};

const dragLeave = () => {
  dragCounter.value--;

  if (dragCounter.value == 0) {
    resetOpacity();
  }
};

const drop = async (event: DragEvent) => {
  event.preventDefault();
  dragCounter.value = 0;
  resetOpacity();

  const dt = event.dataTransfer;
  let el: HTMLElement | null = event.target as HTMLElement;

  if (fileStore.req === null || dt === null || dt.files.length <= 0) return;

  for (let i = 0; i < 5; i++) {
    if (el !== null && !el.classList.contains("item")) {
      el = el.parentElement;
    }
  }

  const files: UploadList = (await upload.scanFiles(dt)) as UploadList;
  let path = route.path.endsWith("/") ? route.path : route.path + "/";

  if (
    el !== null &&
    el.classList.contains("item") &&
    el.dataset.dir === "true"
  ) {
    if (!el.dataset.url) return;
    path = el.dataset.url;

    try {
      (await api.fetch(path)).items;
    } catch (error: any) {
      $showError(error);
      return;
    }
  }

  await submitUpload(files, path);
};

const resetOpacity = () => {
  const items = document.getElementsByClassName("item");

  Array.from(items).forEach((file: Element) => {
    (file as HTMLElement).style.opacity = "1";
  });
};

const sort = async (
  by: string,
  asc = fileStore.req?.sorting.by === by ? !ascOrdered.value : by === "name"
) => {
  if (isSavingPreference.value || !authStore.user) return;
  isSavingPreference.value = true;
  try {
    await users.update({ id: authStore.user.id, sorting: { by, asc } }, [
      "sorting",
    ]);
    authStore.updateUser({ sorting: { by, asc } });
    fileStore.reload = true;
  } catch (e: any) {
    $showError(e);
  } finally {
    isSavingPreference.value = false;
  }
};

const openSearch = () => {
  layoutStore.showHover("search");
};

const toggleMultipleSelection = () => {
  fileStore.toggleMultiple();
  layoutStore.closeHovers();
};

const windowsResize = throttle(() => {
  width.value = window.innerWidth;

  // Listing element is not displayed
  if (listing.value == null) return;

  // How much every listing item affects the window height
  setItemWeight();

  // Fill but not fit the window
  fillWindow();
}, 100);

const download = () => {
  if (fileStore.req === null) return;

  if (
    fileStore.selectedCount === 1 &&
    !fileStore.req.items[fileStore.selected[0]].isDir
  ) {
    api.download(null, fileStore.req.items[fileStore.selected[0]].url);
    return;
  }

  layoutStore.showHover({
    prompt: "download",
    confirm: (format: any) => {
      layoutStore.closeHovers();

      const files = [];

      if (fileStore.selectedCount > 0 && fileStore.req !== null) {
        for (const i of fileStore.selected) {
          files.push(fileStore.req.items[i].url);
        }
      } else {
        files.push(route.path);
      }

      api.download(format, ...files);
    },
  });
};

const switchView = async (viewMode: ViewModeType) => {
  if (
    isSavingPreference.value ||
    !authStore.user ||
    authStore.user.viewMode === viewMode
  )
    return;
  layoutStore.closeHovers();
  isSavingPreference.value = true;
  try {
    await users.update({ id: authStore.user.id, viewMode }, ["viewMode"]);
    authStore.updateUser({ viewMode });
    await nextTick();
    setItemWeight();
    fillWindow();
  } catch (error) {
    $showError(error instanceof Error ? error : String(error));
  } finally {
    isSavingPreference.value = false;
  }
};

const uploadFunc = () => {
  if (
    typeof window.DataTransferItem !== "undefined" &&
    typeof DataTransferItem.prototype.webkitGetAsEntry !== "undefined"
  ) {
    layoutStore.showHover("upload");
  } else {
    document.getElementById("upload-input")?.click();
  }
};

const setItemWeight = () => {
  // Listing element is not displayed
  if (listing.value === null || fileStore.req === null) return;

  let itemQuantity = fileStore.req.numDirs + fileStore.req.numFiles;
  if (itemQuantity > showLimit.value) itemQuantity = showLimit.value;

  // How much every listing item affects the window height
  itemWeight.value =
    itemQuantity > 0 ? listing.value.offsetHeight / itemQuantity : 0;
};

const fillWindow = (fit = false) => {
  if (fileStore.req === null || itemWeight.value <= 0) return;

  const totalItems = fileStore.req.numDirs + fileStore.req.numFiles;

  // More items are displayed than the total
  if (showLimit.value >= totalItems && !fit) return;

  const windowHeight = window.innerHeight;

  // Quantity of items needed to fill 2x of the window height
  const showQuantity = Math.ceil(
    (windowHeight + windowHeight * 2) / itemWeight.value
  );

  // Less items to display than current
  if (showLimit.value > showQuantity && !fit) return;

  // Set the number of displayed items
  showLimit.value = showQuantity > totalItems ? totalItems : showQuantity;
};

const revealPreviousItem = () => {
  if (!fileStore.req || !fileStore.oldReq) return;

  const index = fileStore.selected[0];
  if (index === undefined || itemWeight.value <= 0) return;

  showLimit.value =
    index + Math.ceil((window.innerHeight * 2) / itemWeight.value);

  nextTick(() => {
    document
      .querySelector('#listing .item[aria-selected="true"]')
      ?.scrollIntoView({ block: "center" });
  });

  return true;
};

const showContextMenu = (event: MouseEvent) => {
  event.preventDefault();
  isContextMenuVisible.value = true;
  contextMenuPos.value = {
    x: event.clientX + 8,
    y: event.clientY + Math.floor(window.scrollY),
  };
};

const hideContextMenu = () => {
  isContextMenuVisible.value = false;
};

const handleEmptyAreaClick = (e: MouseEvent) => {
  const target = e.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.dataset.clearOnClick === "true") {
    fileStore.selected = [];
  }
};
</script>
<style scoped>
.file-selection-margin-bottom {
  margin-bottom: 3.5rem;
}
</style>
