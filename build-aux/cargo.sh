#!/bin/sh

export MESON_BUILD_ROOT="$1"
export MESON_SOURCE_ROOT="$2"
export CARGO_TARGET_DIR="$MESON_BUILD_ROOT"/target
export CARGO_HOME="$MESON_BUILD_ROOT"/cargo-home
export OUTPUT="$3"
export BUILDTYPE="$4"
export APP_ID="$5"

if [ "$BUILDTYPE" = "release" ]; then
    echo "RELEASE MODE"
    cargo build --manifest-path "$MESON_SOURCE_ROOT"/Cargo.toml --release
    cp "$CARGO_TARGET_DIR"/release/firmador-pdf "$OUTPUT"
else
    echo "DEBUG MODE"
    cargo build --manifest-path "$MESON_SOURCE_ROOT"/Cargo.toml
    cp "$CARGO_TARGET_DIR"/debug/firmador-pdf "$OUTPUT"
fi
