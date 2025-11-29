mod application;
mod config;
mod window;

use application::FirmadorPdfApplication;
use config::APP_ID;
use gtk4::prelude::*;
use gtk4::{gio, glib};

fn main() -> glib::ExitCode {
    // Initialize GTK
    gtk4::init().expect("Failed to initialize GTK");

    // Initialize gettext
    gettextrs::setlocale(gettextrs::LocaleCategory::LcAll, "");
    gettextrs::bindtextdomain("firmador-pdf", config::LOCALEDIR).expect("Failed to bind text domain");
    gettextrs::textdomain("firmador-pdf").expect("Failed to set text domain");

    // Load resources (compiled into the binary)
    let resources_bytes = include_bytes!(concat!(env!("OUT_DIR"), "/compiled.gresource"));
    let resource_data = glib::Bytes::from_static(resources_bytes);
    let resources = gio::Resource::from_data(&resource_data).expect("Could not load resources");
    gio::resources_register(&resources);

    // Create and run the application
    let app = FirmadorPdfApplication::new(APP_ID, &gio::ApplicationFlags::HANDLES_OPEN);
    app.run()
}
