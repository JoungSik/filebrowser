import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { reactive } from "vue";
import { useFileStore } from "@/stores/file";
import FileListing from "../FileListing.vue";
import SelectionActions from "@/components/files/SelectionActions.vue";

const harness = vi.hoisted(() => ({
  auth: { user: null as IUser | null, updateUser: vi.fn() },
  layout: {
    currentPrompt: null as unknown,
    showHover: vi.fn(),
    closeHovers: vi.fn(),
  },
  update: vi.fn(),
  showError: vi.fn(),
}));

vi.mock("@/stores/auth", () => ({ useAuthStore: () => harness.auth }));
vi.mock("@/stores/layout", () => ({ useLayoutStore: () => harness.layout }));
vi.mock("@/api", () => ({ users: { update: harness.update }, files: {} }));
vi.mock("@/api/utils", () => ({
  removePrefix: (path: string) => path.replace(/^\/files/, ""),
}));
vi.mock("@/utils/constants", () => ({ enableExec: false }));
vi.mock("@/utils/upload", () => ({}));
vi.mock("@/components/Search.vue", () => ({ default: {} }));
vi.mock("@/components/files/ListingItem.vue", () => ({ default: {} }));
vi.mock("@/components/header/ThemeToggle.vue", () => ({ default: {} }));
vi.mock("vue-router", () => ({
  useRoute: () => ({ path: "/files/" }),
  onBeforeRouteUpdate: vi.fn(),
}));
vi.mock("vue-i18n", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("vue", async (importOriginal) => ({
  ...(await importOriginal<typeof import("vue")>()),
  onMounted: vi.fn(),
  onBeforeUnmount: vi.fn(),
  watch: vi.fn(),
  inject: () => harness.showError,
  useSSRContext: () => ({}),
}));

const setup = (component: unknown) =>
  (component as any).setup({}, { expose: vi.fn() });
const keyEvent = (key: string, editing = false) => ({
  key,
  ctrlKey: true,
  preventDefault: vi.fn(),
  target: { closest: () => (editing ? {} : null) },
});

describe("파일 목록 조작", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    setActivePinia(createPinia());
    vi.stubGlobal("window", { innerWidth: 1440, innerHeight: 900 });
    harness.auth.user = reactive({
      id: 0,
      viewMode: "list",
      perm: {
        create: true,
        delete: true,
        rename: true,
        share: true,
        download: true,
      },
    }) as IUser;
    harness.auth.updateUser.mockImplementation((changes) =>
      Object.assign(harness.auth.user!, changes)
    );
    harness.layout.currentPrompt = null;
    useFileStore().req = {
      items: [
        { index: 0, url: "/files/가" },
        { index: 1, url: "/files/나" },
      ],
      sorting: { by: "name", asc: true },
    } as Resource;
  });
  afterEach(() => vi.unstubAllGlobals());

  it("아직 렌더링하지 않은 파일까지 선택하고 전체 해제합니다", () => {
    const store = useFileStore();
    store.req!.items = Array.from(
      { length: 5000 },
      (_, index) => ({ index }) as ResourceItem
    );
    const component = setup(FileListing);
    component.toggleSelectAll();
    expect(store.selectedCount).toBe(5000);
    expect(component.allSelected.value).toBe(true);
    component.toggleSelectAll();
    expect(store.selectedCount).toBe(0);
    component.keyEvent(keyEvent("a"));
    expect(store.selectedCount).toBe(5000);
  });

  it("입력 중에는 파일 선택과 삭제 단축키를 실행하지 않습니다", () => {
    const store = useFileStore();
    store.selected = [0];
    const component = setup(FileListing);
    component.keyEvent(keyEvent("a", true));
    component.keyEvent(keyEvent("Delete", true));
    expect(store.selected).toEqual([0]);
    expect(harness.layout.showHover).not.toHaveBeenCalled();
    component.keyEvent(keyEvent("k"));
    expect(harness.layout.showHover).toHaveBeenCalledWith("search");
  });

  it("보기 설정 저장을 기다리고 중복 요청을 막습니다", async () => {
    const pending = Promise.withResolvers<void>();
    harness.update.mockReturnValue(pending.promise);
    const component = setup(FileListing);
    const saving = component.switchView("mosaic");
    await component.switchView("mosaic gallery");
    expect(harness.update).toHaveBeenCalledTimes(1);
    expect(harness.auth.user!.viewMode).toBe("list");
    pending.resolve();
    await saving;
    expect(harness.auth.user!.viewMode).toBe("mosaic");
  });

  it("설정 저장 실패 시 기존 보기와 정렬을 유지합니다", async () => {
    harness.update.mockRejectedValue(new Error("저장 실패"));
    const component = setup(FileListing);
    await component.switchView("mosaic");
    await component.sort("size");
    expect(harness.auth.user!.viewMode).toBe("list");
    expect(useFileStore().req!.sorting).toEqual({ by: "name", asc: true });
    expect(useFileStore().reload).toBe(false);
    expect(harness.showError).toHaveBeenCalledTimes(2);
    expect(component.isSavingPreference.value).toBe(false);
  });

  it("사용자 ID가 0이어도 정렬을 저장한 뒤 다시 조회합니다", async () => {
    const component = setup(FileListing);
    await component.sort("name");
    expect(harness.update).toHaveBeenCalledWith(
      { id: 0, sorting: { by: "name", asc: false } },
      ["sorting"]
    );
    expect(useFileStore().reload).toBe(true);
  });

  it("선택 개수와 권한으로 모든 위치의 작업 버튼을 결정합니다", () => {
    const store = useFileStore();
    const component = setup(SelectionActions);
    expect(component.availableActions.value).toEqual([]);
    store.selected = [0];
    expect(
      component.availableActions.value.map((action: any) => action.prompt)
    ).toEqual(["share", "rename", "copy", "move", "delete"]);
    harness.auth.user!.perm.download = false;
    store.selected = [0, 1];
    expect(
      component.availableActions.value.map((action: any) => action.prompt)
    ).toEqual(["copy", "move", "delete"]);
  });
});
