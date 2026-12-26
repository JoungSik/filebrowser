package files

import (
	"reflect"
	"slices"
	"testing"

	"golang.org/x/text/unicode/norm"
)

func TestListingNameOrder(t *testing.T) {
	t.Parallel()
	tests := []struct {
		name  string
		names []string
	}{
		{"한글 숫자 순서", []string{"가 1권", norm.NFD.String("가 2권"), "가 10권", "나 1권"}},
		{"영문 숫자 순서", []string{"book 1", "Book 2", "BOOK 10"}},
		{"악센트 문자", []string{"Cafe 1", norm.NFD.String("Café 2"), "Café 10", "Zebra"}},
		{"여러 문자 체계", []string{"ガイド1", norm.NFD.String("ガイド2"), "ガイド10"}},
		{"큰 정수", []string{"Book 2", "Book 9223372036854775808", "Book 18446744073709551616"}},
		{"정규화 동률", []string{norm.NFD.String("한글"), "한글"}},
		{"대소문자 동률", []string{"BOOK", "Book", "book"}},
		{"숫자 동률", []string{"Book 02", "Book 2"}},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			for _, asc := range []bool{true, false} {
				for offset := range test.names {
					listing := Listing{Sorting: Sorting{By: "name", Asc: asc}}
					for index := range test.names {
						listing.Items = append(listing.Items, &FileInfo{Name: test.names[(index+offset)%len(test.names)]})
					}
					listing.ApplySort()
					actual := make([]string, len(listing.Items))
					for index, item := range listing.Items {
						actual[index] = item.Name
					}
					expected := slices.Clone(test.names)
					if !asc {
						slices.Reverse(expected)
					}
					if !reflect.DeepEqual(actual, expected) {
						t.Fatalf("오름차순 %v: 결과 = %q, 기대 = %q", asc, actual, expected)
					}
				}
			}
		})
	}
}

func TestListingDirectoriesFirst(t *testing.T) {
	t.Parallel()
	for _, asc := range []bool{true, false} {
		listing := Listing{
			Sorting: Sorting{By: "name", Asc: asc},
			Items: []*FileInfo{
				{Name: "A 2"}, {Name: "Z 10", IsDir: true},
				{Name: "A 10"}, {Name: "Z 2", IsDir: true},
			},
		}
		listing.ApplySort()
		expected := []string{"Z 2", "Z 10", "A 2", "A 10"}
		if !asc {
			expected = []string{"Z 10", "Z 2", "A 10", "A 2"}
		}
		for index, item := range listing.Items {
			if item.Name != expected[index] {
				t.Fatalf("오름차순 %v: 위치 %d의 이름 = %q, 기대 = %q", asc, index, item.Name, expected[index])
			}
		}
	}
}
