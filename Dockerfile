# 수정: 실행 구성요소를 소스에서 빌드하고 대응 소스·설정을 동봉합니다.
FROM alpine:3.23@sha256:469c9ea410b9215eaee7976ba6c0639039b444be8e5d638f7abbada189971eb2 AS runtime-builder
RUN apk add --no-cache gcc make musl-dev linux-headers cmake perl
COPY docker/licenses /distribution
COPY docker/build-runtime.sh /build-runtime.sh
COPY docker/alpine /runtime-scripts
COPY Dockerfile /Dockerfile
RUN cd /distribution && sha256sum -c SHA256SUMS
RUN sh /build-runtime.sh

FROM scratch
COPY --from=runtime-builder /runtime/ /
COPY --chmod=755 filebrowser /bin/filebrowser
COPY docker/common/defaults /defaults
COPY --chmod=755 docker/alpine/ /
COPY frontend/public/licenses/ /licenses/

LABEL org.opencontainers.image.source="https://github.com/JoungSik/filebrowser"
LABEL org.opencontainers.image.description="File Browser 공개 포크"
ENV UID=1000 GID=1000
USER 1000:1000
VOLUME /srv /config /database
EXPOSE 80
HEALTHCHECK --start-period=10s --interval=10s --timeout=3s CMD /healthcheck.sh
ENTRYPOINT ["/bin/tini", "--", "/init.sh"]
