import { inject } from "vue";
import { useRoute } from "vue-router";
import { useLayoutStore } from "@/stores/layout";
import { useFileStore } from "@/stores/file";
import { removePrefix } from "@/api/utils";
import * as upload from "@/utils/upload";
import buttons from "@/utils/buttons";

export function useFileUpload() {
  const route = useRoute();
  const layoutStore = useLayoutStore();
  const fileStore = useFileStore();
  const showError = inject<IToastError>("$showError")!;

  const submitUpload = async (entries: UploadList, path: string) => {
    if (!entries.length) return;
    const preselect =
      removePrefix(path) + (entries[0].fullPath || entries[0].name);
    const queueUpload = () => {
      if (!entries.length) return;
      upload.handleFiles(entries, path);
      fileStore.preselect = preselect;
    };

    buttons.loading("upload");
    try {
      const conflict = await upload.checkConflict(entries, path);
      if (!conflict.length) {
        queueUpload();
        return;
      }
      layoutStore.showHover({
        prompt: "resolve-conflict",
        props: { conflict, isUploadAction: true },
        confirm: (event: Event, result: ConflictingResource[]) => {
          event.preventDefault();
          layoutStore.closeHovers();
          for (let index = result.length - 1; index >= 0; index--) {
            const decision = result[index];
            if (decision.checked.length === 2) continue;
            if (
              decision.checked.length === 1 &&
              decision.checked[0] === "origin"
            ) {
              entries[decision.index].overwrite = true;
            } else {
              entries.splice(decision.index, 1);
            }
          }
          queueUpload();
        },
      });
    } catch (error) {
      showError(error instanceof Error ? error : String(error));
    } finally {
      buttons.done("upload");
    }
  };

  const uploadInput = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    if (!input.files?.length) return;
    const entries: UploadList = Array.from(input.files, (file) => ({
      file,
      name: file.name,
      size: file.size,
      isDir: false,
      fullPath: file.webkitRelativePath || undefined,
    }));
    input.value = "";
    const path = route.path.endsWith("/") ? route.path : `${route.path}/`;
    await submitUpload(entries, path);
  };

  return { uploadInput, submitUpload };
}
