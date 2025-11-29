# Signatron / Firmatron

A modern GNOME application for signing PDF documents with image-based signatures.

![License](https://img.shields.io/badge/license-GPL--3.0--or--later-blue.svg)
![Rust](https://img.shields.io/badge/rust-edition%202021-orange.svg)

## Features

- 📄 Load and view PDF documents
- ✍️ Add multiple signature images (PNG, JPG)
- 🖱️ Drag and drop signature positioning
- 💾 Save PDFs with embedded signatures
- 🎨 Modern GNOME design with libadwaita
- 🌍 Internationalization support (English, Spanish)

## Screenshots

_Coming soon_

## Requirements

- GTK4 (>= 4.12)
- libadwaita (>= 1.5)
- Poppler-GLib
- Rust (>= 1.75)
- Meson (>= 0.59) - for system installation

## Building

### Development Build

```bash
# Install dependencies (Fedora/RHEL)
sudo dnf install gtk4-devel libadwaita-devel poppler-glib-devel rust cargo

# Install dependencies (Ubuntu/Debian)
sudo apt install libgtk-4-dev libadwaita-1-dev libpoppler-glib-dev cargo

# Build and run
cargo build
cargo run
```

### System Installation (with Meson)

```bash
meson setup builddir
meson compile -C builddir
sudo meson install -C builddir
```

## Usage

1. Click "Open PDF" or use Ctrl+O to load a PDF document
2. Add signature images using the "Add Signature" button (Ctrl+A)
3. Drag signatures onto the PDF to position them
4. Resize and adjust as needed
5. Save the signed PDF with Ctrl+S

## Keyboard Shortcuts

- **Ctrl+O**: Open PDF
- **Ctrl+S**: Save PDF
- **Ctrl+A**: Add signature image
- **Ctrl+Q**: Quit
- **Delete**: Remove selected signature

## Development

See [CLAUDE.md](CLAUDE.md) for detailed development guidelines.

### Code Style

```bash
# Format code
cargo fmt

# Run linter
cargo clippy

# Run tests
cargo test
```

## Internationalization

The application supports English and Spanish. To add a new language:

1. Add language code to `po/LINGUAS`
2. Create translation file: `msginit -i po/firmador-pdf.pot -o po/XX.po -l XX`
3. Translate strings in the .po file
4. Rebuild the application

## Roadmap

### Phase 1 (Current)
- [x] Basic GTK4 + libadwaita application
- [ ] PDF viewing with poppler
- [ ] Image signature loading
- [ ] Drag and drop positioning
- [ ] PDF saving with embedded signatures

### Phase 2 (Future)
- [ ] Cryptographic signing (PAdES standard)
- [ ] Digital certificate management
- [ ] Signature verification
- [ ] Batch signing

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the GNU General Public License v3.0 or later.
See [LICENSE](LICENSE) for details.

## Author

- oquinterol

## Acknowledgments

- GNOME project for GTK4 and libadwaita
- gtk-rs project for Rust bindings
- Poppler project for PDF rendering
