# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Signatron (Firmatron in Spanish) is a GNOME application for signing PDF documents, built with Rust, GTK4, and libadwaita. The application allows users to load PDFs, add multiple signature images (PNG/JPG), position them via mouse drag-and-drop, and save the signed documents. Future versions will support cryptographic signing with modern standards (PAdES).

## Technology Stack

- **Language:** Rust (edition 2021)
- **UI Framework:** GTK4 0.9+ and libadwaita 0.7+
- **PDF Rendering:** poppler-rs for viewing
- **PDF Manipulation:** lopdf for embedding signatures
- **Build System:** Cargo for Rust, Meson for GNOME integration

## Build and Run Commands

### Development
```bash
# Build the project
cargo build

# Run the application
cargo run

# Run with logging
RUST_LOG=debug cargo run

# Check for errors
cargo check

# Run linter
cargo clippy

# Format code
cargo fmt
```

### Testing
```bash
# Run all tests
cargo test

# Run specific test
cargo test test_name

# Run with output
cargo test -- --nocapture
```

### Meson Build (for system integration)
```bash
# First time setup
meson setup builddir

# Build
meson compile -C builddir

# Install (requires sudo)
meson install -C builddir

# Uninstall
ninja uninstall -C builddir
```

### Release Build
```bash
# Optimized build
cargo build --release

# Meson release
meson setup --buildtype=release builddir
meson compile -C builddir
```

## Project Architecture

### Module Organization

- **main.rs**: Application entry point, GTK initialization
- **application.rs**: GtkApplication subclass, app lifecycle management
- **window.rs**: Main window UI, contains PDF view and signature management
- **pdf_view.rs**: Custom widget for PDF rendering using poppler
- **signature_manager.rs**: Manages loaded signature images (add, remove, list)
- **signature_widget.rs**: Draggable overlay widget for signature positioning
- **pdf_saver.rs**: Handles embedding signatures into PDF and saving
- **config.rs**: Application configuration and settings

### Key Design Patterns

1. **GTK4 Object Model**: Use `glib::Object` derive macros for custom widgets
2. **Builder Pattern**: Use GTK Builder XML files for complex UI layouts
3. **Signal-Based Communication**: Connect UI events to handlers using GTK signals
4. **Resource Management**: Use GResource for bundling UI files and assets

### PDF Workflow

1. Open PDF → Load with poppler-rs → Render to Cairo surface
2. Add signature → Load PNG/JPG with image crate → Store in SignatureManager
3. Position signature → GTK GestureDrag on overlay widget → Update position
4. Save → Read original PDF with lopdf → Embed images → Write new PDF

## GNOME Integration Requirements

### Following GNOME HIG
- Use libadwaita widgets (AdwApplicationWindow, AdwHeaderBar, AdwOverlaySplitView)
- Respect system theme (light/dark mode)
- Use symbolic icons where appropriate
- Follow GNOME keyboard shortcut conventions

### File Integration
- .desktop file: `data/io.github.oquinterol.FirmadorPDF.desktop.in`
- AppStream metadata: `data/io.github.oquinterol.FirmadorPDF.appdata.xml.in`
- GSchema settings: `data/io.github.oquinterol.FirmadorPDF.gschema.xml`
- Icons: SVG in `data/icons/hicolor/scalable/apps/io.github.oquinterol.FirmadorPDF.svg`

### Keyboard Shortcuts
All shortcuts should be documented in `resources/ui/shortcuts.ui`:
- Ctrl+O: Open PDF
- Ctrl+S: Save
- Ctrl+A: Add signature
- Delete: Remove selected signature
- Ctrl+Z/Shift+Z: Undo/Redo
- Ctrl+Plus/Minus: Zoom

## Dependencies and Versions

### Core Dependencies
```toml
gtk4 = { version = "0.9", features = ["v4_12"] }
libadwaita = { version = "0.7", features = ["v1_5"] }
poppler-rs = "0.23"
lopdf = "0.32"
image = "0.25"
cairo-rs = "0.20"
gdk4 = "0.9"
```

### When Adding Dependencies
- Prefer pure Rust crates when possible
- Check license compatibility (GPL-compatible for this project)
- Verify GNOME platform compatibility
- Document why the dependency is needed

## Code Style

### Rust Conventions
- Always run `cargo fmt` before committing
- Address all `cargo clippy` warnings
- Use meaningful variable names (no single letters except iterators)
- Add doc comments (`///`) for public APIs
- Use `Result<T, E>` for error handling, never `unwrap()` in production code

### GTK4 Specific
- Prefer `.ui` files over programmatic UI construction for complex layouts
- Use `glib::clone!` macro for signal handlers to avoid reference issues
- Always check GTK version features match deployment target
- Use `gtk::glib::MainContext` for async operations

### File Organization
- Keep files under 500 lines when possible
- Separate UI logic from business logic
- Put reusable components in separate modules
- Group related functionality together

## Common Development Tasks

### Adding a New UI Component
1. Create widget struct in new file (e.g., `src/widgets/my_widget.rs`)
2. Implement `glib::Object` with derive macro
3. Create `.ui` file in `resources/ui/` if complex
4. Register in `resources.gresource.xml`
5. Use in parent widget

### Working with PDFs
- Use poppler for rendering (read-only, fast)
- Use lopdf for manipulation (reading structure, embedding)
- Cache rendered pages to improve performance
- Handle errors gracefully (corrupted PDFs, unsupported features)

### Handling Images
- Validate format before loading (PNG, JPG only for phase 1)
- Resize large images to reasonable dimensions
- Convert to appropriate format for PDF embedding
- Show loading indicators for large files

## Debugging

### GTK Inspector
```bash
# Run with GTK Inspector
GTK_DEBUG=interactive cargo run
```

### Logging
Use `env_logger` or `tracing` crate:
```rust
env_logger::init();
log::debug!("Debug message");
log::error!("Error: {}", e);
```

### Common Issues
- **Segfaults**: Usually from incorrect GTK object lifecycle, check reference counting
- **UI not updating**: Ensure updates happen on main thread via `glib::MainContext`
- **PDF rendering issues**: Check poppler version and PDF compatibility
- **Slow performance**: Profile with `cargo flamegraph`, check page caching

## Testing Strategy

### Unit Tests
- Test business logic (PDF manipulation, signature positioning)
- Mock GTK dependencies when needed
- Use `#[cfg(test)]` modules

### Integration Tests
- Test with real PDF files (keep test files small)
- Test image loading with various formats
- Test end-to-end workflow (open → sign → save)

### Manual Testing Checklist
- [ ] Load various PDF types (simple, complex, multi-page)
- [ ] Add/remove/position signatures
- [ ] Save and verify output opens correctly
- [ ] Test with different image sizes and formats
- [ ] Verify keyboard shortcuts work
- [ ] Check light/dark theme switching
- [ ] Test with screen reader (accessibility)

## Internationalization (i18n)

### Setup
- Base language: English (en)
- Supported languages: English, Spanish (es)
- Use `gettext-rs` crate for Rust integration
- Use `gettext` macro for marking translatable strings

### Workflow
1. Mark all user-facing strings with gettext macros
2. Extract strings: `xgettext` or meson i18n tools
3. Update POT template: `po/firmador-pdf.pot`
4. Create/update Spanish translations: `po/es.po`
5. Test: `LANG=es_ES.UTF-8 cargo run`

### Translation Priority
- All UI strings (buttons, labels, tooltips)
- Error messages and dialogs
- .desktop file entries
- AppStream metadata
- Keyboard shortcut descriptions

### Files
- `po/LINGUAS`: Contains "en es"
- `po/POTFILES`: List of source files with translatable strings
- `po/es.po`: Spanish translations

## Future Development

### Phase 2: Cryptographic Signing
When implementing cryptographic signatures:
- Add `openssl` or `ring` dependency for cryptography
- Extend signature enum: `enum SignatureType { Image, Cryptographic }`
- Create certificate management UI
- Implement PAdES-compliant signing
- Add signature verification

### Extensibility Considerations
- Keep `SignatureManager` data structures flexible
- Abstract PDF operations behind traits
- Design UI to accommodate new signature types
- Plan for settings/preferences dialog

## Resources

- GTK4 Rust book: https://gtk-rs.org/gtk4-rs/stable/latest/book/
- GNOME HIG: https://developer.gnome.org/hig/
- libadwaita docs: https://gnome.pages.gitlab.gnome.org/libadwaita/
- Poppler API: https://poppler.freedesktop.org/
- Rust PDF libraries: https://lib.rs/search?q=pdf
