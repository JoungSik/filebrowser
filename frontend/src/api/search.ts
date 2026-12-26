// 수정: 검색 응답의 폴더 필드와 스트림 마지막 결과를 일관되게 처리합니다.
import { fetchURL, removePrefix, StatusError } from "./utils";
import url from "../utils/url";

export interface SearchResult {
  path: string;
  dir: boolean;
  url: string;
}

export default async function search(
  base: string,
  query: string,
  signal: AbortSignal,
  callback: (item: SearchResult) => void
) {
  base = removePrefix(base);
  query = encodeURIComponent(query);

  if (!base.endsWith("/")) {
    base += "/";
  }

  const res = await fetchURL(`/api/search${base}?query=${query}`, { signal });
  if (!res.body) {
    throw new StatusError("000 No connection", 0);
  }

  const emitResult = (line: string) => {
    if (!line || signal.aborted) return;
    const item = JSON.parse(line) as SearchResult;
    item.url = `/files${base}` + url.encodePath(item.path);
    if (item.dir) {
      item.url += "/";
    }
    callback(item);
  };

  try {
    if (
      typeof TextDecoderStream === "function" &&
      typeof res.body.pipeThrough === "function"
    ) {
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          buffer += value || "";
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            emitResult(line);
          }
          if (done) break;
        }
        emitResult(buffer);
      } finally {
        reader.releaseLock();
      }
    } else {
      // Fallback for browsers without streaming support (e.g., Safari)
      const text = await res.text();
      const lines = text.split(/\n/);
      for (const line of lines) {
        emitResult(line);
      }
    }
  } catch (e) {
    // Check if the error is an intentional cancellation
    if (e instanceof Error && e.name === "AbortError") {
      throw new StatusError("000 No connection", 0, true);
    }
    throw e;
  }
}
