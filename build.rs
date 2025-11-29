use glib_build_tools::compile_resources;

fn main() {
    compile_resources(
        &["data", "resources"],
        "data/resources.gresource.xml",
        "compiled.gresource",
    );
}
