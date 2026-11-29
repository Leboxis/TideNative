pub mod commands;
pub mod login_window;
pub mod protocol;
pub mod telemetry;
pub mod updater;

#[cfg(debug_assertions)]
use specta_typescript::{BigIntExportBehavior, Typescript};
use std::sync::atomic::{AtomicBool, AtomicIsize, Ordering};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager, WindowEvent};
use tauri_specta::{Builder as SpectaBuilder, Event, collect_commands, collect_events};
use tidal_app_engine::{AppEngine, EngineEvent, TrayUiAction};
use tidal_platform_win::{
    TrayCommand, TrayController, apply_windows11_styling, hide_window_to_tray,
    show_and_focus_window,
};
use tidal_platform_win::tray_icon_rgba_from_ico;
use tokio::sync::mpsc;

#[derive(Debug, Clone, serde::Serialize, specta::Type, tauri_specta::Event)]
pub struct EngineEventNotice(pub EngineEvent);

#[derive(Debug, Clone, Copy)]
pub struct SavedWindowState {
    pub width: u32,
    pub height: u32,
    pub maximized: bool,
}

pub struct AppState {
    pub engine: Arc<AppEngine>,
    pub window_visible: Arc<AtomicBool>,
    pub main_hwnd: AtomicIsize,
    pub has_tray: AtomicBool,
    pub telemetry_cancel: Mutex<Option<Arc<AtomicBool>>>,
    pub saved_window: Mutex<Option<SavedWindowState>>,
    pub updater: updater::UpdaterState,
}

pub fn build_specta() -> SpectaBuilder<tauri::Wry> {
    SpectaBuilder::<tauri::Wry>::new()
        .commands(collect_commands![
            commands::playback::get_bootstrap_state,
            commands::playback::play_tracks,
            commands::playback::play_queue_index,
            commands::playback::play_track_by_id,
            commands::playback::toggle_play_pause,
            commands::playback::next_track,
            commands::playback::prev_track,
            commands::playback::seek_ms,
            commands::playback::set_volume,
            commands::playback::toggle_mute,
            commands::playback::set_shuffle,
            commands::playback::cycle_repeat,
            commands::playback::queue_play_next,
            commands::playback::queue_add,
            commands::playback::queue_remove,
            commands::playback::queue_move,
            commands::playback::queue_clear,
            commands::playback::play_track_radio,
            commands::playback::play_artist_radio,
            commands::playback::play_album_radio,
            commands::library::refresh_library,
            commands::library::refresh_discover,
            commands::library::toggle_favorite_track,
            commands::library::toggle_favorite_album,
            commands::library::toggle_favorite_artist,
            commands::library::get_playlist_tracks,
            commands::library::create_playlist,
            commands::library::delete_playlist,
            commands::library::add_track_to_playlist,
            commands::library::remove_track_from_playlist,
            commands::library::update_playlist,
            commands::library::move_playlist_track,
            commands::library::duplicate_playlist,
            commands::library::export_playlist,
            commands::library::import_playlist,
            commands::catalog::search_hybrid,
            commands::catalog::search_suggestions,
            commands::catalog::get_explore_hub,
            commands::catalog::get_explore_category,
            commands::catalog::get_album,
            commands::catalog::get_artist,
            commands::catalog::get_mix_tracks,
            commands::catalog::get_lyrics,
            commands::catalog::get_credits,
            commands::catalog::get_track_artists,
            commands::settings::update_preferences,
            commands::settings::refresh_devices,
            commands::settings::open_tidal_login,
            commands::settings::logout,
            commands::settings::begin_lastfm_auth,
            commands::settings::complete_lastfm_auth,
            commands::settings::open_lastfm_auth_page,
            commands::settings::disconnect_lastfm,
            commands::settings::get_activity_stats,
            commands::settings::clear_activity_history,
            commands::settings::open_data_folder,
            commands::window::show_main_window,
            commands::window::minimize_window,
            commands::window::toggle_maximize_window,
            commands::window::close_main_window,
            commands::window::is_window_maximized,
            commands::window::set_always_on_top,
            commands::window::set_compact_mode,
            commands::window::quit_app,
            commands::updater::get_app_update_status,
            commands::updater::check_for_updates,
            commands::updater::download_update,
            commands::updater::apply_update_and_restart,
        ])
        .events(collect_events![EngineEventNotice, updater::UpdateProgressNotice])
}

const TRAY_ICON_ICO: &[u8] = include_bytes!("../../installer/TideNative.ico");

fn build_tray_icon_rgba() -> (Vec<u8>, u32, u32) {
    tray_icon_rgba_from_ico(TRAY_ICON_ICO, 32).expect("icône de notification TideNative (32x32)")
}

fn spawn_tray_and_event_bridge(
    app_handle: AppHandle,
    engine: Arc<AppEngine>,
    window_visible: Arc<AtomicBool>,
    hwnd_raw: isize,
) -> bool {
    let (tray_tx, mut tray_rx) = mpsc::unbounded_channel::<TrayCommand>();
    let (rgba, w, h) = build_tray_icon_rgba();
    let tray_controller = TrayController::spawn(rgba, w, h, tray_tx).ok();
    let has_tray = tray_controller.is_some();

    let engine_tray = Arc::clone(&engine);
    engine.runtime().spawn(async move {
        let _keep_tray_alive = tray_controller;
        while let Some(cmd) = tray_rx.recv().await {
            engine_tray.dispatch_tray_command(cmd).await;
        }
    });

    let mut events_rx = engine.subscribe_events();
    let app_for_events = app_handle.clone();
    let visible_flag = Arc::clone(&window_visible);
    engine.runtime().spawn(async move {
        while let Ok(event) = events_rx.recv().await {
            if let EngineEvent::TrayAction { action } = &event {
                match action {
                    TrayUiAction::ShowWindow => {
                        visible_flag.store(true, Ordering::Release);
                        if hwnd_raw != 0 {
                            show_and_focus_window(hwnd_raw as u64);
                        }
                        if let Some(win) = app_for_events.get_webview_window("main") {
                            let _ = win.show();
                            let _ = win.unminimize();
                            let _ = win.set_focus();
                        }
                    }
                    TrayUiAction::QuitApp => {
                        app_for_events.exit(0);
                    }
                }
            }
            let _ = EngineEventNotice(event).emit(&app_for_events);
        }
    });

    has_tray
}

pub fn run() {
    let specta_builder = build_specta();
    #[cfg(debug_assertions)]
    {
        let _ = specta_builder.export(
            Typescript::default().bigint(BigIntExportBehavior::Number),
            "../ui/src/bindings.ts",
        );
    }

    let engine = AppEngine::boot();
    let window_visible = Arc::new(AtomicBool::new(false));
    let app_state = AppState {
        engine: Arc::clone(&engine),
        window_visible: Arc::clone(&window_visible),
        main_hwnd: AtomicIsize::new(0),
        has_tray: AtomicBool::new(false),
        telemetry_cancel: Mutex::new(None),
        saved_window: Mutex::new(None),
        updater: updater::UpdaterState::default(),
    };

    fn raw_telemetry_handler() -> impl Fn(tauri::ipc::Invoke<tauri::Wry>) -> bool + Send + Sync + 'static {
        tauri::generate_handler![commands::playback::subscribe_telemetry]
    }

    let specta_handler = specta_builder.invoke_handler();
    let raw_handler = raw_telemetry_handler();
    let cover_engine = Arc::clone(&engine);

    tauri::Builder::default()
        .manage(app_state)
        .register_asynchronous_uri_scheme_protocol("tidal-cover", move |_ctx, req, responder| {
            let cache = cover_engine.cover_cache();
            let path = req.uri().path().to_string();
            cover_engine.runtime().spawn(async move {
                let response = protocol::resolve_cover_response(cache, &path).await;
                responder.respond(response);
            });
        })
        .invoke_handler(move |invoke| {
            if invoke.message.command() == "subscribe_telemetry" {
                raw_handler(invoke)
            } else {
                specta_handler(invoke)
            }
        })
        .setup(move |app| {
            specta_builder.mount_events(app);
            if let Some(window) = app.get_webview_window("main") {
                #[cfg(windows)]
                let hwnd_raw = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
                #[cfg(not(windows))]
                let hwnd_raw: isize = 0;

                let state = app.state::<AppState>();
                state.main_hwnd.store(hwnd_raw, Ordering::Release);

                if hwnd_raw != 0 {
                    let _ = apply_windows11_styling(hwnd_raw, false);
                    engine.attach_smtc(hwnd_raw);
                }

                let has_tray = spawn_tray_and_event_bridge(
                    app.handle().clone(),
                    Arc::clone(&engine),
                    Arc::clone(&window_visible),
                    hwnd_raw,
                );
                state.has_tray.store(has_tray, Ordering::Release);

                // Failsafe: ensure main window reveals even if WebView2 delays JS timers.
                let fallback_app = app.handle().clone();
                let fallback_visible = Arc::clone(&window_visible);
                engine.runtime().spawn(async move {
                    tokio::time::sleep(std::time::Duration::from_millis(350)).await;
                    if let Some(win) = fallback_app.get_webview_window("main") {
                        if !win.is_visible().unwrap_or(false) {
                            fallback_visible.store(true, Ordering::Release);
                            let _ = win.show();
                            let _ = win.set_focus();
                        }
                    }
                });
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            let state = window.state::<AppState>();
            match event {
                WindowEvent::CloseRequested { api, .. } => {
                    state.engine.persist_snapshot();
                    let hwnd = state.main_hwnd.load(Ordering::Acquire);
                    let has_tray = state.has_tray.load(Ordering::Acquire);
                    if state.engine.preferences().minimize_to_tray && hwnd != 0 && has_tray {
                        api.prevent_close();
                        state.window_visible.store(false, Ordering::Release);
                        hide_window_to_tray(hwnd as u64);
                    }
                }
                WindowEvent::Focused(focused) => {
                    if *focused {
                        state.window_visible.store(true, Ordering::Release);
                    }
                }
                WindowEvent::Destroyed => {
                    state.window_visible.store(false, Ordering::Release);
                    if let Ok(mut guard) = state.telemetry_cancel.lock() {
                        if let Some(flag) = guard.take() {
                            flag.store(true, Ordering::Release);
                        }
                    }
                    state.engine.persist_snapshot();
                }
                _ => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running TideNative Tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tauri_config_enforces_zero_flash_frameless_window() {
        let conf: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        let win = &conf["app"]["windows"][0];
        assert_eq!(win["visible"], false);
        assert_eq!(win["decorations"], false);
        assert_eq!(win["backgroundColor"], "#040406");
        assert_eq!(win["width"], 1380);
        assert_eq!(win["height"], 860);
    }

    #[test]
    fn export_typescript_bindings() {
        let out_dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../ui/src");
        std::fs::create_dir_all(&out_dir).expect("create ui/src");
        let target = out_dir.join("bindings.ts");
        build_specta()
            .export(
                Typescript::default().bigint(BigIntExportBehavior::Number),
                &target,
            )
            .expect("export tauri-specta TypeScript bindings");
        let content = std::fs::read_to_string(&target).expect("read generated bindings.ts");
        assert!(content.contains("getBootstrapState"));
        assert!(content.contains("EngineEventNotice"));
        assert!(content.contains("CoverPalette"));
    }
}
