package fbhttp

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"reflect"
	"testing"

	"github.com/filebrowser/filebrowser/v2/settings"
	"github.com/filebrowser/filebrowser/v2/users"
	"golang.org/x/text/unicode/norm"
)

func TestSearchUnicodePathRoundTrip(t *testing.T) {
	t.Parallel()
	root := t.TempDir()
	folderName := norm.NFD.String("한글 Café 2")
	fileName := norm.NFD.String("한글 Café #2.txt")
	if err := os.MkdirAll(filepath.Join(root, "선택", folderName), 0700); err != nil {
		t.Fatal(err)
	}
	contents := []byte("검색 후 원본 다운로드")
	for _, name := range []string{filepath.Join("선택", folderName, fileName), fileName} {
		if err := os.WriteFile(filepath.Join(root, name), contents, 0600); err != nil {
			t.Fatal(err)
		}
	}
	key := []byte("test-signing-key")
	permissions := users.Permissions{Download: true}
	store := scopedUserStorage(t, root, permissions, key)
	token := signToken(t, permissions, key)
	request := httptest.NewRequest(http.MethodGet, "/선택/?"+url.Values{"query": {`"한글 CAFÉ"`}}.Encode(), http.NoBody)
	request.Header.Set("X-Auth", token)
	response := httptest.NewRecorder()
	handle(searchHandler, "", store, &settings.Server{}).ServeHTTP(response, request)
	if response.Code != http.StatusOK {
		t.Fatalf("검색 응답 = %d: %s", response.Code, response.Body.String())
	}

	decoder := json.NewDecoder(response.Body)
	matches := map[string]bool{}
	for {
		var result struct {
			Path  string `json:"path"`
			IsDir bool   `json:"dir"`
		}
		if err := decoder.Decode(&result); err == io.EOF {
			break
		} else if err != nil {
			t.Fatal(err)
		}
		matches[result.Path] = result.IsDir
		if result.IsDir {
			continue
		}
		resourceURL := url.URL{Path: path.Join("/선택", result.Path)}
		download := httptest.NewRequest(http.MethodGet, resourceURL.String(), http.NoBody)
		download.Header.Set("X-Auth", token)
		downloadResponse := httptest.NewRecorder()
		handle(rawHandler, "", store, &settings.Server{}).ServeHTTP(downloadResponse, download)
		if downloadResponse.Code != http.StatusOK || downloadResponse.Body.String() != string(contents) {
			t.Fatalf("검색 결과의 원본 다운로드에 실패했습니다: %d, %q", downloadResponse.Code, downloadResponse.Body.String())
		}
	}
	expected := map[string]bool{folderName: true, path.Join(folderName, fileName): false}
	if !reflect.DeepEqual(matches, expected) {
		t.Fatalf("검색 경로와 폴더 정보 = %v, 기대 = %v", matches, expected)
	}
}
