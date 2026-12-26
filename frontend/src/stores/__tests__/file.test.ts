import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useFileStore } from "../file";

const listing = (names: string[]): Resource =>
  ({
    isDir: true,
    items: names.map((name, index) => ({ name, index, url: `/files/${name}` })),
  }) as Resource;

describe("파일 선택 상태", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("정렬 뒤에도 같은 파일의 선택을 새 인덱스로 유지합니다", () => {
    const store = useFileStore();
    store.updateRequest(listing(["가", "나", "다"]));
    store.selected = [0, 2];
    store.updateRequest(listing(["다", "가", "나"]));
    expect(store.selected).toEqual([0, 1]);
  });

  it("사라진 파일과 유효하지 않은 인덱스의 선택을 제거합니다", () => {
    const store = useFileStore();
    store.updateRequest(listing(["가", "나"]));
    store.selected = [1, 99];
    store.updateRequest(listing(["가"]));
    expect(store.selected).toEqual([]);
    store.updateRequest(null);
    expect(store.selectedIndexes.size).toBe(0);
  });

  it("선택 인덱스를 재사용하며 추가·해제·초기화를 반영합니다", () => {
    const store = useFileStore();
    store.selected = [1, 3];
    const indexes = store.selectedIndexes;
    expect(store.selectedIndexes).toBe(indexes);
    store.selected.push(5);
    expect(store.selectedIndexes.has(5)).toBe(true);
    store.removeSelected(3);
    expect(store.selectedIndexes.has(3)).toBe(false);
    store.clearFile();
    expect(store.selectedIndexes.size).toBe(0);
  });

  it("대량 선택 뒤 순서를 바꾸어도 모든 선택을 유지합니다", () => {
    const store = useFileStore();
    const names = Array.from({ length: 10000 }, (_, index) => `파일-${index}`);
    store.updateRequest(listing(names));
    store.selected = names.map((_, index) => index);
    store.updateRequest(listing(names.toReversed()));
    expect(store.selectedCount).toBe(names.length);
    expect(store.selectedIndexes.has(names.length - 1)).toBe(true);
  });
});
