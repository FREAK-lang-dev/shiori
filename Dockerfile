FROM ubuntu:24.04 AS freak
# TARGETARCH comes from BuildKit (amd64 or arm64); the release names them x64 / arm64.
ARG TARGETARCH
ARG FREAK_VERSION=0.16.2
ARG FREAK_SHA256_X64=972c393a3984778b11831f41ef4b285304100b65a75b102e71155427c6e3c068
ARG FREAK_SHA256_ARM64=5aed3dab4136e195e4596de4b5833f43cc872671022badd206891dd31d4bef88
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl clang lld \
 && rm -rf /var/lib/apt/lists/*
RUN case "${TARGETARCH:-$(dpkg --print-architecture)}" in \
      amd64) arch=x64;   sum="${FREAK_SHA256_X64}" ;; \
      arm64) arch=arm64; sum="${FREAK_SHA256_ARM64}" ;; \
      *) echo "unsupported arch ${TARGETARCH}" >&2; exit 1 ;; \
    esac \
 && curl -fsSL -o /tmp/freak.tgz \
      "https://github.com/FREAK-lang-dev/Freak-lang/releases/download/v${FREAK_VERSION}/freak-linux-${arch}.tar.gz" \
 && echo "${sum}  /tmp/freak.tgz" | sha256sum -c - \
 && mkdir -p /opt && tar -xzf /tmp/freak.tgz -C /opt && rm /tmp/freak.tgz
ENV PATH=/opt/freak/bin:$PATH HOME=/root
WORKDIR /build
COPY hangar.toml vendor.sha256 ./
COPY vendor/ vendor/
COPY src/*.fk src/
COPY packages/ packages/
COPY designer.html designer.css designer.js blueprint.js studio.js motion.css shiori.css icons.svg favicon.svg dusk.png ./
RUN sha256sum --quiet -c vendor.sha256 && freak build --c --O0 \
 && install -D -m 0555 src/main /out/shiori \
 && install -D -m 0444 packages/irodori/FKlg2.png /out/packages/irodori/FKlg2.png \
 && install -D -m 0444 packages/kumiki/src/kumiki.fk /out/packages/kumiki/src/kumiki.fk \
 && install -m 0444 designer.html designer.css designer.js blueprint.js studio.js motion.css shiori.css icons.svg favicon.svg dusk.png /out/

FROM ubuntu:24.04
COPY --from=freak /out/ /srv/
ENV SHIORI_CONTAINER=1
USER 1000:1000
EXPOSE 8091
ENTRYPOINT ["/bin/sh", "-ec", "cd /srv && exec ./shiori"]
