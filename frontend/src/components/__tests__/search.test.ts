import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";
import Search from "@/components/Search.vue";
import { search } from "@/api";

const { layoutState, fileState, routeState, showError } = vi.hoisted(() => ({
  layoutState: {
    currentPromptName: null as any,
    closeHovers: vi.fn(),
    showHover: vi.fn(),
  },
  fileState: { isListing: true, reload: false },
  routeState: { path: "/files/선택/" },
  showError: vi.fn(),
}));

vi.mock("@/api", () => ({ search: vi.fn() }));
vi.mock("@/api/utils", () => ({
  StatusError: class extends Error {},
}));
vi.mock("@/stores/file", () => ({ useFileStore: () => fileState }));
vi.mock("@/stores/layout", () => ({ useLayoutStore: () => layoutState }));
vi.mock("pinia", () => ({ storeToRefs: (store: unknown) => store }));
vi.mock("vue-router", () => ({ useRoute: () => routeState }));
vi.mock("vue-i18n", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("vue", async (importOriginal) => {
  const original = await importOriginal<typeof import("vue")>();
  return {
    ...original,
    onMounted: vi.fn(),
    onUnmounted: vi.fn(),
    inject: () => showError,
    useSSRContext: () => ({}),
  };
});

function keyboardEvent(key: string, isComposing = false, keyCode = 0) {
  return {
    key,
    isComposing,
    keyCode,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  };
}

describe("검색 입력과 요청 수명", () => {
  let scope: ReturnType<typeof effectScope>;
  let component: any;

  beforeEach(async () => {
    vi.resetAllMocks();
    layoutState.currentPromptName = ref("search");
    fileState.isListing = true;
    routeState.path = "/files/선택/";
    scope = effectScope();
    component = scope.run(() => (Search as any).setup({}, { expose: vi.fn() }));
    component.prompt.value = "한글 Book";
    await nextTick();
  });

  afterEach(() => scope.stop());

  it("조합 입력 확정 Enter와 Safari의 229 키를 검색으로 처리하지 않습니다", () => {
    component.keydown(keyboardEvent("Enter", true));
    component.keydown(keyboardEvent("Enter", false, 229));
    expect(search).not.toHaveBeenCalled();
    component.keydown(keyboardEvent("Enter"));
    expect(search).toHaveBeenCalledWith(
      "/files/선택/",
      "한글 Book",
      expect.any(AbortSignal),
      expect.any(Function)
    );
  });

  it("방향키와 Shift로 결과를 지우지 않습니다", () => {
    component.results.value = [{ path: "한글 Book.cbz", dir: false }];
    component.keydown(keyboardEvent("ArrowLeft"));
    component.keydown(keyboardEvent("Shift"));
    expect(component.results.value).toHaveLength(1);
  });

  it("새 요청에 이전 결과나 완료 상태가 섞이지 않습니다", async () => {
    const first = Promise.withResolvers<void>();
    const second = Promise.withResolvers<void>();
    vi.mocked(search)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const firstSubmit = component.submit(keyboardEvent("Enter"));
    const firstCall = vi.mocked(search).mock.calls[0];
    const secondSubmit = component.submit(keyboardEvent("Enter"));
    const secondCall = vi.mocked(search).mock.calls[1];

    expect(firstCall[2].aborted).toBe(true);
    firstCall[3]({ path: "이전.cbz", dir: false, url: "" });
    secondCall[3]({ path: "현재.cbz", dir: false, url: "" });
    first.resolve();
    await firstSubmit;
    expect(component.results.value.map((item: any) => item.path)).toEqual([
      "현재.cbz",
    ]);
    expect(component.ongoing.value).toBe(true);

    second.resolve();
    await secondSubmit;
    expect(component.ongoing.value).toBe(false);
  });

  it("검색어가 바뀌면 이전 검색을 취소하고 결과를 초기화합니다", async () => {
    const pending = Promise.withResolvers<void>();
    vi.mocked(search).mockReturnValue(pending.promise);
    const submission = component.submit(keyboardEvent("Enter"));
    const [, , signal, callback] = vi.mocked(search).mock.calls[0];
    callback({ path: "이전.cbz", dir: false, url: "" });
    component.prompt.value = "새 검색어";
    await nextTick();
    callback({ path: "늦은 결과.cbz", dir: false, url: "" });
    expect(signal.aborted).toBe(true);
    expect(component.results.value).toEqual([]);
    expect(component.ongoing.value).toBe(false);
    pending.reject(new Error("이전 요청 오류"));
    await submission;
    expect(showError).not.toHaveBeenCalled();
  });

  it("파일 미리보기에서는 부모 폴더를 검색합니다", async () => {
    fileState.isListing = false;
    routeState.path = "/files/선택/Book.cbz";
    await component.submit(keyboardEvent("Enter"));
    expect(search).toHaveBeenCalledWith(
      "/files/선택/",
      "한글 Book",
      expect.any(AbortSignal),
      expect.any(Function)
    );
  });
});
