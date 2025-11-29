use crate::config::{APP_ID, VERSION};
use crate::window::FirmadorPdfWindow;
use libadwaita as adw;
use adw::prelude::*;
use adw::subclass::prelude::*;
use gtk4::{gio, glib};
use glib::WeakRef;
use std::cell::RefCell;

mod imp {
    use super::*;

    #[derive(Debug, Default)]
    pub struct FirmadorPdfApplication {
        pub window: RefCell<Option<WeakRef<FirmadorPdfWindow>>>,
    }

    #[glib::object_subclass]
    impl ObjectSubclass for FirmadorPdfApplication {
        const NAME: &'static str = "FirmadorPdfApplication";
        type Type = super::FirmadorPdfApplication;
        type ParentType = adw::Application;
    }

    impl ObjectImpl for FirmadorPdfApplication {}

    impl ApplicationImpl for FirmadorPdfApplication {
        fn activate(&self) {
            let app = self.obj();
            let window = if let Some(window) = self.window.borrow().as_ref() {
                window.upgrade()
            } else {
                None
            };

            let window = if let Some(window) = window {
                window
            } else {
                let window = FirmadorPdfWindow::new(&*app);
                self.window
                    .replace(Some(window.downgrade()));
                window
            };

            window.present();
        }

        fn open(&self, files: &[gio::File], _hint: &str) {
            self.activate();
            if let Some(window) = self.window.borrow().as_ref().and_then(|w| w.upgrade()) {
                for file in files {
                    window.open_pdf(file);
                    break; // Only open the first file for now
                }
            }
        }
    }

    impl GtkApplicationImpl for FirmadorPdfApplication {}
    impl AdwApplicationImpl for FirmadorPdfApplication {}
}

glib::wrapper! {
    pub struct FirmadorPdfApplication(ObjectSubclass<imp::FirmadorPdfApplication>)
        @extends gio::Application, gtk4::Application, adw::Application,
        @implements gio::ActionGroup, gio::ActionMap;
}

impl FirmadorPdfApplication {
    pub fn new(application_id: &str, flags: &gio::ApplicationFlags) -> Self {
        glib::Object::builder()
            .property("application-id", application_id)
            .property("flags", flags)
            .build()
    }

    fn setup_gactions(&self) {
        // Quit action
        let quit_action = gio::SimpleAction::new("quit", None);
        quit_action.connect_activate(glib::clone!(@weak self as app => move |_, _| {
            app.quit();
        }));
        self.add_action(&quit_action);

        // About action
        let about_action = gio::SimpleAction::new("about", None);
        about_action.connect_activate(glib::clone!(@weak self as app => move |_, _| {
            app.show_about_dialog();
        }));
        self.add_action(&about_action);

        // Set keyboard accelerators
        self.set_accels_for_action("app.quit", &["<primary>q"]);
        self.set_accels_for_action("win.open", &["<primary>o"]);
        self.set_accels_for_action("win.save", &["<primary>s"]);
    }

    fn show_about_dialog(&self) {
        let window = self.active_window().unwrap();
        let about = adw::AboutDialog::builder()
            .application_name("Signatron")
            .application_icon(APP_ID)
            .developer_name("oquinterol")
            .version(VERSION)
            .website("https://github.com/oquinterol/FirmadorPDF")
            .issue_url("https://github.com/oquinterol/FirmadorPDF/issues")
            .license_type(gtk4::License::Gpl30)
            .comments(&gettext("Sign PDF documents with image signatures"))
            .developers(vec!["oquinterol"])
            .copyright("© 2025 oquinterol")
            .build();

        about.present(Some(&window));
    }
}

impl Default for FirmadorPdfApplication {
    fn default() -> Self {
        let app = Self::new(APP_ID, &gio::ApplicationFlags::HANDLES_OPEN);
        app.setup_gactions();
        app
    }
}

// Gettext helper
fn gettext(s: &str) -> String {
    gettextrs::gettext(s)
}
