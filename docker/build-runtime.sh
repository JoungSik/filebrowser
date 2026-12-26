#!/bin/sh
set -eu

source_dir=/distribution/sources
runtime_root=/runtime
build_records=$runtime_root/licenses/container/build
mkdir -p "$runtime_root" "$build_records" /work
cd /work

tar -xf "$source_dir/musl-1.2.5.tar.gz"
cd musl-1.2.5
./configure --prefix=/opt/musl --disable-shared --enable-wrapper=gcc
make -j2
make install
# Alpine GCC가 요구하는 스택 보호 심볼은 직접 빌드한 musl에서 제공합니다.
ln -s libc.a /opt/musl/lib/libssp_nonshared.a
for header_directory in linux asm asm-generic mtd scsi sound video rdma; do
  if [ -d "/usr/include/$header_directory" ]; then
    cp -R "/usr/include/$header_directory" /opt/musl/include/
  fi
done
cp config.mak "$build_records/musl-config.mak"
cp COPYRIGHT "$build_records/musl-COPYRIGHT"
cd /work

tar -xf "$source_dir/busybox-1.37.0.tar.bz2"
cd busybox-1.37.0
export SOURCE_DATE_EPOCH=1725494400
make defconfig
sed -i \
  -e 's/^# CONFIG_STATIC is not set/CONFIG_STATIC=y/' \
  -e 's/^CONFIG_EXTRA_LDFLAGS=""/CONFIG_EXTRA_LDFLAGS="-no-pie"/' \
  -e 's/^CONFIG_TC=y/# CONFIG_TC is not set/' \
  -e 's/^CONFIG_SHA1_HWACCEL=y/# CONFIG_SHA1_HWACCEL is not set/' \
  -e 's/^CONFIG_SHA256_HWACCEL=y/# CONFIG_SHA256_HWACCEL is not set/' \
  -e 's/^CONFIG_FEATURE_UTMP=y/# CONFIG_FEATURE_UTMP is not set/' \
  -e 's/^CONFIG_FEATURE_WTMP=y/# CONFIG_FEATURE_WTMP is not set/' \
  -e 's/^CONFIG_FEATURE_INETD_RPC=y/# CONFIG_FEATURE_INETD_RPC is not set/' \
  -e 's/^CONFIG_FEATURE_HAVE_RPC=y/# CONFIG_FEATURE_HAVE_RPC is not set/' \
  .config
make oldconfig </dev/null
make -j2 CC=/opt/musl/bin/musl-gcc
make CC=/opt/musl/bin/musl-gcc CONFIG_PREFIX="$runtime_root" install
cp .config "$build_records/busybox.config"
cp LICENSE "$build_records/busybox-LICENSE"
cd /work

tar -xf "$source_dir/tini-0.19.0.tar.gz"
cd tini-0.19.0
cmake -S . -B build -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \
  -DCMAKE_C_COMPILER=/opt/musl/bin/musl-gcc \
  -DCMAKE_EXE_LINKER_FLAGS=-no-pie \
  -DCMAKE_C_FLAGS=-include\ libgen.h
cmake --build build --target tini-static -j2
cp build/tini-static "$runtime_root/bin/tini"
cp build/tiniConfig.h "$build_records/tiniConfig.h"
cp build/CMakeCache.txt "$build_records/tini-CMakeCache.txt"
cp LICENSE "$build_records/tini-LICENSE"
cd /work

tar -xf "$source_dir/mailcap-2.1.54.tar.xz"
mkdir -p "$runtime_root/etc/ssl/certs"
cp mailcap-2.1.54/mime.types "$runtime_root/etc/mime.types"
tar -xf "$source_dir/ca-certificates-20260611.tar.bz2"
make -C ca-certificates-20260611 certdata.stamp
find ca-certificates-20260611 -name '*.crt' | LC_ALL=C sort | while IFS= read -r certificate; do
  cat "$certificate"
  printf '\n'
done > "$runtime_root/etc/ssl/certs/ca-certificates.crt"
test -s "$runtime_root/etc/ssl/certs/ca-certificates.crt"
cp mailcap-2.1.54/COPYING "$build_records/mailcap-COPYING"
cp "$source_dir/JSON.sh" "$runtime_root/JSON.sh"

printf 'user:x:1000:1000:File Browser:/srv:/bin/sh\n' > "$runtime_root/etc/passwd"
printf 'user:x:1000:\n' > "$runtime_root/etc/group"
mkdir -p "$runtime_root/config" "$runtime_root/database" "$runtime_root/srv" "$runtime_root/tmp"
chown 1000:1000 "$runtime_root/config" "$runtime_root/database" "$runtime_root/srv"
chmod 1777 "$runtime_root/tmp"
cp -R /distribution/. "$runtime_root/licenses/container/"
cp /build-runtime.sh /Dockerfile "$build_records/"
cp -R /runtime-scripts "$build_records/runtime-scripts"
gcc --version > "$build_records/compiler.txt"
apk info -v > "$build_records/builder-packages.txt"
sha256sum "$runtime_root/bin/busybox" "$runtime_root/bin/tini" > "$build_records/binaries.sha256"
