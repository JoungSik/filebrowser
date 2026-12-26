import { beforeEach, describe, expect, it, vi } from "vitest";
import Sidebar from "../Sidebar.vue";
import { files } from "@/api";

vi.mock("@/api", () => ({ files: { usage: vi.fn() } }));
vi.mock("@/utils/auth", () => ({ logout: vi.fn() }));
vi.mock("@/utils/constants", () => ({
  version: "test",
  signup: false,
  hideLoginButton: false,
  disableExternal: true,
  disableUsedPercentage: false,
  noAuth: false,
  logoutPage: "/login",
  loginPage: true,
  name: "File Browser",
  logoURL: "/logo.svg",
}));
vi.mock("@/stores/auth", () => ({ useAuthStore: vi.fn() }));

function sidebar() {
  return {
    ...(Sidebar as any).methods,
    req: { isDir: true, url: "/files/가/" },
    isLoggedIn: true,
    disableUsedPercentage: false,
    usage: null as any,
    usageAbortController: new AbortController(),
  };
}

describe("저장 공간 조회", () => {
  beforeEach(() => vi.resetAllMocks());

  it("이전 폴더의 늦은 응답이 현재 정보를 덮어쓰지 않습니다", async () => {
    const first = Promise.withResolvers<any>();
    const second = Promise.withResolvers<any>();
    vi.mocked(files.usage)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const component = sidebar();
    const firstFetch = component.fetchUsage();
    component.req.url = "/files/나/";
    const secondFetch = component.fetchUsage();
    expect(vi.mocked(files.usage).mock.calls[0][1].aborted).toBe(true);
    second.resolve({ used: 50, total: 100 });
    await secondFetch;
    first.resolve({ used: 10, total: 100 });
    await firstFetch;
    expect(component.usage.usedPercentage).toBe(50);
  });

  it("총 용량이 0이면 유효한 사용률을 표시합니다", async () => {
    vi.mocked(files.usage).mockResolvedValue({ used: 0, total: 0 });
    const component = sidebar();
    await component.fetchUsage();
    expect(component.usage.usedPercentage).toBe(0);
  });

  it("조회 실패를 0바이트 사용으로 표시하지 않습니다", async () => {
    vi.mocked(files.usage).mockRejectedValue(new Error("조회 실패"));
    const component = sidebar();
    await component.fetchUsage();
    expect(component.usage).toBeNull();
  });

  it("비활성화되거나 파일을 열면 조회하지 않습니다", async () => {
    const component = sidebar();
    component.disableUsedPercentage = true;
    await component.fetchUsage();
    component.disableUsedPercentage = false;
    component.req.isDir = false;
    await component.fetchUsage();
    expect(files.usage).not.toHaveBeenCalled();
  });
});
