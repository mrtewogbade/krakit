// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, TrayIconBuilder, TrayIconEvent},
    Manager,
};

#[tauri::command]
fn toggle_window(window: tauri::Window) {
    if window.is_visible().unwrap_or(false) {
        window.hide().unwrap();
    } else {
        window.show().unwrap();
        window.set_focus().unwrap();
    }
}

#[tauri::command]
fn set_opacity(window: tauri::Window, opacity: f64) {
    // Tauri 2 supports set_window_effects on some platforms
    // For now we handle opacity via the frontend CSS
    let _ = window;
    let _ = opacity;
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            let window = app.get_webview_window("main").unwrap();

            // Build tray icon with quit option
            let quit = MenuItem::with_id(app, "quit", "Quit InterviewGhost", true, None::<&str>)?;
            let show = MenuItem::with_id(
                app,
                "show",
                "Show / Hide  (Ctrl+Shift+G)",
                true,
                None::<&str>,
            )?;
            let menu = Menu::with_items(app, &[&show, &quit])?;

            TrayIconBuilder::new()
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "quit" => app.exit(0),
                    "show" => {
                        if let Some(w) = app.get_webview_window("main") {
                            if w.is_visible().unwrap_or(false) {
                                w.hide().unwrap();
                            } else {
                                w.show().unwrap();
                                w.set_focus().unwrap();
                            }
                        }
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(w) = app.get_webview_window("main") {
                            if w.is_visible().unwrap_or(false) {
                                w.hide().unwrap();
                            } else {
                                w.show().unwrap();
                                w.set_focus().unwrap();
                            }
                        }
                    }
                })
                .build(app)?;

            // Start hidden — show on first tray click
            window.hide().unwrap();

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![toggle_window, set_opacity])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
