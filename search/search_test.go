package search

import (
	"context"
	"os"
	"path"
	"reflect"
	"testing"

	"github.com/spf13/afero"
	"golang.org/x/text/unicode/norm"
)

type searchChecker func(string) bool

func (check searchChecker) Check(name string) bool { return check(name) }

func TestSearchUnicode(t *testing.T) {
	t.Parallel()
	tests := []struct {
		name, fileName, query string
		wantMatch             bool
	}{
		{"한글 완성형 검색", norm.NFD.String("한글 2권.cbz"), "한글", true},
		{"한글 분리형 검색", "한글 2권.cbz", norm.NFD.String("한글"), true},
		{"전체 파일명", norm.NFD.String("한글 Book 2.cbz"), `"한글 book 2.cbz"`, true},
		{"영문 대소문자", "Book 2.CBZ", "BOOK", true},
		{"악센트 완성형 검색", norm.NFD.String("Café 2.cbz"), "CAFÉ", true},
		{"악센트 분리형 검색", "Café 2.cbz", norm.NFD.String("CAFÉ"), true},
		{"독일어 대소문자", "Straße.cbz", "STRASSE", true},
		{"그리스어 대소문자", "ΟΣ.cbz", "ος", true},
		{"대소문자 구분", "Book.cbz", "case:sensitive book", false},
		{"대소문자 구분 일치", "Book.cbz", "case:sensitive Book", true},
		{"대소문자 구분 시 정규화", norm.NFD.String("Café.cbz"), "case:sensitive Café", true},
		{"악센트 보존", "Café.cbz", "cafe", false},
		{"호환 문자 보존", "①.cbz", "1", false},
		{"중국어 부분 검색", "中文書籍.cbz", "書籍", true},
		{"일본어 정규화", norm.NFD.String("ガイド.cbz"), "ガイド", true},
		{"연속 공백 제외", "other.cbz", "한글  book", false},
		{"기존 여러 검색어 중 일치", "Book.cbz", "한글 book", true},
		{"따옴표 내부 공백 유지", "Book  2.cbz", `"Book  2"`, true},
		{"따옴표 구문 구분", "Book 2.cbz", `"Book  2"`, false},
		{"종류 필터와 정규화", norm.NFD.String("한글.cbz"), "type:cbz 한글", true},
		{"종류 필터 불일치", "한글.txt", "type:cbz 한글", false},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			fs := afero.NewMemMapFs()
			filePath := path.Join("/", test.fileName)
			if err := afero.WriteFile(fs, filePath, []byte("원본"), 0600); err != nil {
				t.Fatal(err)
			}
			var matches []string
			err := Search(context.Background(), fs, "/", test.query, searchChecker(func(string) bool { return true }),
				func(relativePath string, info os.FileInfo) error {
					if info.Name() != test.fileName {
						t.Fatalf("원본 파일명이 달라졌습니다: %q", info.Name())
					}
					matches = append(matches, relativePath)
					return nil
				})
			if err != nil {
				t.Fatal(err)
			}
			var expected []string
			if test.wantMatch {
				expected = []string{test.fileName}
			}
			if !reflect.DeepEqual(matches, expected) {
				t.Fatalf("검색 결과 = %q, 기대 결과 = %q", matches, expected)
			}
			contents, err := afero.ReadFile(fs, filePath)
			if err != nil || string(contents) != "원본" {
				t.Fatalf("원본 파일이 변경되었습니다: %q, %v", contents, err)
			}
		})
	}
}

func TestSearchScopeAndRules(t *testing.T) {
	t.Parallel()
	fs := afero.NewMemMapFs()
	for _, name := range []string{"/선택/하위/Book.cbz", "/선택/차단/Book.cbz", "/다른/Book.cbz"} {
		if err := fs.MkdirAll(path.Dir(name), 0700); err != nil {
			t.Fatal(err)
		}
		if err := afero.WriteFile(fs, name, nil, 0600); err != nil {
			t.Fatal(err)
		}
	}
	var matches []string
	checker := searchChecker(func(name string) bool { return name != "/선택/차단/Book.cbz" })
	err := Search(context.Background(), fs, "/선택/", "book", checker, func(name string, _ os.FileInfo) error {
		matches = append(matches, name)
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(matches, []string{"하위/Book.cbz"}) {
		t.Fatalf("검색 범위 또는 접근 규칙이 달라졌습니다: %q", matches)
	}
}
