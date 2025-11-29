# Desktop file
desktop_file = i18n.merge_file(
  input: configure_file(
    input: 'io.github.oquinterol.FirmadorPDF.desktop.in.in',
    output: '@BASELINE@',
    configuration: {'BINDIR': bindir}
  ),
  output: '@0@.desktop'.format(application_id),
  type: 'desktop',
  po_dir: '../po',
  install: true,
  install_dir: datadir / 'applications'
)

# Validate desktop file
desktop_file_validate = find_program('desktop-file-validate', required: false)
if desktop_file_validate.found()
  test(
    'validate-desktop',
    desktop_file_validate,
    args: [desktop_file.full_path()]
  )
endif

# AppStream file
appstream_file = i18n.merge_file(
  input: 'io.github.oquinterol.FirmadorPDF.appdata.xml.in',
  output: '@0@.appdata.xml'.format(application_id),
  po_dir: '../po',
  install: true,
  install_dir: datadir / 'metainfo'
)

# Validate AppStream file
appstreamcli = find_program('appstreamcli', required: false)
if appstreamcli.found()
  test(
    'validate-appstream',
    appstreamcli,
    args: ['validate', '--no-net', '--explain', appstream_file.full_path()]
  )
endif

# GSchema
install_data(
  'io.github.oquinterol.FirmadorPDF.gschema.xml',
  install_dir: datadir / 'glib-2.0' / 'schemas'
)

# Compile schemas for development
compile_schemas = find_program('glib-compile-schemas', required: false)
if compile_schemas.found()
  test(
    'validate-gschema',
    compile_schemas,
    args: ['--strict', '--dry-run', meson.current_source_dir()]
  )
endif

# Icon
install_data(
  'icons/hicolor/scalable/apps/io.github.oquinterol.FirmadorPDF.svg',
  install_dir: datadir / 'icons' / 'hicolor' / 'scalable' / 'apps'
)

install_data(
  'icons/hicolor/symbolic/apps/io.github.oquinterol.FirmadorPDF-symbolic.svg',
  install_dir: datadir / 'icons' / 'hicolor' / 'symbolic' / 'apps'
)
