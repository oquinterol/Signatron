use libadwaita as adw;
use adw::subclass::prelude::*;
use gtk4 as gtk;
use gtk::prelude::*;
use gtk::{gio, glib};
use std::cell::RefCell;

mod imp {
    use super::*;

    #[derive(Debug, Default, gtk::CompositeTemplate)]
    #[template(resource = "/io/github/oquinterol/FirmadorPDF/window.ui")]
    pub struct FirmadorPdfWindow {
        #[template_child]
        pub header_bar: TemplateChild<adw::HeaderBar>,
        #[template_child]
        pub toast_overlay: TemplateChild<adw::ToastOverlay>,

        pub current_file: RefCell<Option<gio::File>>,
    }

    #[glib::object_subclass]
    impl ObjectSubclass for FirmadorPdfWindow {
        const NAME: &'static str = "FirmadorPdfWindow";
        type Type = super::FirmadorPdfWindow;
        type ParentType = adw::ApplicationWindow;

        fn class_init(klass: &mut Self::Class) {
            klass.bind_template();
        }

        fn instance_init(obj: &glib::subclass::InitializingObject<Self>) {
            obj.init_template();
        }
    }

    impl ObjectImpl for FirmadorPdfWindow {
        fn constructed(&self) {
            self.parent_constructed();
            let obj = self.obj();

            // Setup window actions
            obj.setup_actions();
        }
    }

    impl WidgetImpl for FirmadorPdfWindow {}
    impl WindowImpl for FirmadorPdfWindow {}
    impl ApplicationWindowImpl for FirmadorPdfWindow {}
    impl AdwApplicationWindowImpl for FirmadorPdfWindow {}
}

glib::wrapper! {
    pub struct FirmadorPdfWindow(ObjectSubclass<imp::FirmadorPdfWindow>)
        @extends gtk::Widget, gtk::Window, gtk::ApplicationWindow, adw::ApplicationWindow,
        @implements gio::ActionGroup, gio::ActionMap;
}

impl FirmadorPdfWindow {
    pub fn new<P: IsA<gtk::Application>>(application: &P) -> Self {
        glib::Object::builder()
            .property("application", application)
            .build()
    }

    fn setup_actions(&self) {
        // Open action
        let open_action = gio::SimpleAction::new("open", None);
        open_action.connect_activate(glib::clone!(@weak self as window => move |_, _| {
            window.show_open_dialog();
        }));
        self.add_action(&open_action);

        // Save action
        let save_action = gio::SimpleAction::new("save", None);
        save_action.connect_activate(glib::clone!(@weak self as window => move |_, _| {
            window.save_pdf();
        }));
        self.add_action(&save_action);

        // Add signature action
        let add_sig_action = gio::SimpleAction::new("add-signature", None);
        add_sig_action.connect_activate(glib::clone!(@weak self as window => move |_, _| {
            window.add_signature();
        }));
        self.add_action(&add_sig_action);
    }

    fn show_open_dialog(&self) {
        let file_dialog = gtk4::FileDialog::builder()
            .title(gettext("Open PDF"))
            .modal(true)
            .build();

        // Create PDF filter
        let pdf_filter = gtk4::FileFilter::new();
        pdf_filter.add_mime_type("application/pdf");
        pdf_filter.set_name(Some(&gettext("PDF Documents")));

        let filters = gio::ListStore::new::<gtk4::FileFilter>();
        filters.append(&pdf_filter);
        file_dialog.set_filters(Some(&filters));

        file_dialog.open(
            Some(self),
            gio::Cancellable::NONE,
            glib::clone!(@weak self as window => move |result| {
                if let Ok(file) = result {
                    window.open_pdf(&file);
                }
            }),
        );
    }

    pub fn open_pdf(&self, file: &gio::File) {
        self.imp().current_file.replace(Some(file.clone()));

        if let Some(path) = file.path() {
            println!("Opening PDF: {}", path.display());
            // TODO: Load and display PDF
            self.show_toast(&format!("{} {}", gettext("Opened:"), path.display()));
        }
    }

    fn save_pdf(&self) {
        let imp = self.imp();
        if imp.current_file.borrow().is_none() {
            self.show_toast(&gettext("No PDF loaded"));
            return;
        }

        // TODO: Implement PDF saving with signatures
        self.show_toast(&gettext("Save functionality coming soon"));
    }

    fn add_signature(&self) {
        // TODO: Implement signature addition
        self.show_toast(&gettext("Add signature functionality coming soon"));
    }

    fn show_toast(&self, message: &str) {
        let toast = adw::Toast::new(message);
        self.imp().toast_overlay.add_toast(toast);
    }
}

// Gettext helper
fn gettext(s: &str) -> String {
    gettextrs::gettext(s)
}
