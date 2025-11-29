project('firmador-pdf',
  version: '0.1.0',
  meson_version: '>= 0.59.0',
)

i18n = import('i18n')
gnome = import('gnome')

application_id = 'io.github.oquinterol.FirmadorPDF'
prefix = get_option('prefix')
bindir = prefix / get_option('bindir')
localedir = prefix / get_option('localedir')
datadir = prefix / get_option('datadir')

subdir('data')
subdir('po')

# Configure the build
cargo_script = find_program(join_paths(meson.project_source_root(), 'build-aux', 'cargo.sh'))
cargo_release = custom_target(
  'cargo-build',
  build_by_default: true,
  build_always_stale: true,
  output: 'firmador-pdf',
  console: true,
  install: true,
  install_dir: bindir,
  command: [
    cargo_script,
    meson.project_build_root(),
    meson.project_source_root(),
    '@OUTPUT@',
    get_option('buildtype'),
    application_id,
  ]
)

gnome.post_install(
  gtk_update_icon_cache: true,
  glib_compile_schemas: true,
  update_desktop_database: true,
)
