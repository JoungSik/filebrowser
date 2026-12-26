import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import search from "@/api/search";
import { fetchURL, StatusError } from "@/api/utils";

vi.mock("@/api/utils", () => ({
  fetchURL: vi.fn(),
  removePrefix: (value: string) => value.replace(/^\/files/, ""),
  StatusError: class extends Error {
    constructor(
      message: string,
      public status: number,
      public is_canceled = false
    ) {
      super(message);
    }
  },
}));

describe("검색 응답", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it.each([true, false])(
    "스트리밍 %s: 여러 바이트 문자와 마지막 결과, 폴더 경로를 보존합니다",
    async (streaming) => {
      const fileName = "한글 Café #2.cbz".normalize("NFD");
      const body =
        JSON.stringify({ path: fileName, dir: false }) +
        "\n\n" +
        JSON.stringify({ path: "폴더 #1", dir: true });
      const bytes = new TextEncoder().encode(body);
      const response = streaming
        ? new Response(
            new ReadableStream({
              start(controller) {
                for (const byte of bytes) {
                  controller.enqueue(new Uint8Array([byte]));
                }
                controller.close();
              },
            })
          )
        : ({ body: {}, text: async () => body } as Response);
      vi.mocked(fetchURL).mockResolvedValue(response);
      const callback = vi.fn();
      const signal = new AbortController().signal;

      await search("/files/선택/", "한글 Café", signal, callback);

      expect(fetchURL).toHaveBeenCalledWith(
        `/api/search/선택/?query=${encodeURIComponent("한글 Café")}`,
        { signal }
      );
      expect(callback.mock.calls.map(([item]) => item)).toEqual([
        {
          path: fileName,
          dir: false,
          url: `/files/선택/${encodeURIComponent(fileName)}`,
        },
        {
          path: "폴더 #1",
          dir: true,
          url: `/files/선택/${encodeURIComponent("폴더 #1")}/`,
        },
      ]);
    }
  );

  it("취소된 검색의 결과를 전달하지 않습니다", async () => {
    vi.mocked(fetchURL).mockResolvedValue(
      new Response('{"path":"Book.cbz","dir":false}\n')
    );
    const controller = new AbortController();
    const callback = vi.fn();
    controller.abort();
    await search("/files/", "book", controller.signal, callback);
    expect(callback).not.toHaveBeenCalled();
  });

  it("TextDecoderStream이 없는 브라우저도 검색 결과를 읽습니다", async () => {
    vi.stubGlobal("TextDecoderStream", undefined);
    vi.mocked(fetchURL).mockResolvedValue(
      new Response('{"path":"한글.cbz","dir":false}\n')
    );
    const callback = vi.fn();
    await search("/files/", "한글", new AbortController().signal, callback);
    expect(callback).toHaveBeenCalledWith({
      path: "한글.cbz",
      dir: false,
      url: `/files/${encodeURIComponent("한글.cbz")}`,
    });
  });

  it("깨진 응답을 빈 검색 결과로 처리하지 않습니다", async () => {
    vi.mocked(fetchURL).mockResolvedValue(new Response("{invalid}\n"));
    await expect(
      search("/files/", "book", new AbortController().signal, vi.fn())
    ).rejects.toThrow(SyntaxError);
  });

  it("스트림 취소 오류를 구분합니다", async () => {
    vi.mocked(fetchURL).mockResolvedValue(
      new Response(
        new ReadableStream({
          start(controller) {
            controller.error(new DOMException("취소", "AbortError"));
          },
        })
      )
    );
    await expect(
      search("/files/", "book", new AbortController().signal, vi.fn())
    ).rejects.toEqual(new StatusError("000 No connection", 0, true));
  });
});
