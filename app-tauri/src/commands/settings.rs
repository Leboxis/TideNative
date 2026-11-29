use crate::AppState;
use crate::login_window;
use tauri::State;
use tidal_app_engine::BootstrapState;
use tidal_app_engine::activity::{ActivityPeriod, LastFmAuthChallenge, LastFmStatus};
use tidal_core::{AppPreferences, AudioDeviceDescriptor, ListeningActivityStats};
use tidal_platform_win::{open_folder_in_explorer, open_url_in_browser};

#[tauri::command]
#[specta::specta]
pub async fn update_preferences(
    preferences: AppPreferences,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .engine
        .update_preferences(preferences)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn refresh_devices(
    state: State<'_, AppState>,
) -> Result<Vec<AudioDeviceDescriptor>, String> {
    state
        .engine
        .refresh_devices()
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn open_tidal_login(
    state: State<'_, AppState>,
) -> Result<Option<BootstrapState>, String> {
    let maybe_session = login_window::run_isolated_tidal_login().await?;
    match maybe_session {
        Some(session) => {
            let boot = state
                .engine
                .complete_web_login(session)
                .await
                .map_err(|e| e.to_string())?;
            Ok(Some(boot))
        }
        None => Ok(None),
    }
}

#[tauri::command]
#[specta::specta]
pub async fn logout(state: State<'_, AppState>) -> Result<(), String> {
    state.engine.logout().await.map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn begin_lastfm_auth(
    api_key: String,
    api_secret: String,
    state: State<'_, AppState>,
) -> Result<LastFmAuthChallenge, String> {
    state
        .engine
        .begin_lastfm_auth(api_key, api_secret)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn complete_lastfm_auth(
    api_key: String,
    api_secret: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<LastFmStatus, String> {
    state
        .engine
        .complete_lastfm_auth(api_key, api_secret, token)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub fn open_lastfm_auth_page(url: String) -> Result<(), String> {
    let parsed = reqwest::Url::parse(url.trim())
        .map_err(|_| "URL d'autorisation Last.fm invalide".to_string())?;
    if parsed.scheme() != "https"
        || parsed.host_str() != Some("www.last.fm")
        || !parsed.path().starts_with("/api/auth/")
    {
        return Err("URL d'autorisation Last.fm invalide".into());
    }
    open_url_in_browser(parsed.as_str()).map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn disconnect_lastfm(state: State<'_, AppState>) -> Result<LastFmStatus, String> {
    state
        .engine
        .disconnect_lastfm()
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn get_activity_stats(
    period: ActivityPeriod,
    state: State<'_, AppState>,
) -> Result<ListeningActivityStats, String> {
    state
        .engine
        .get_activity_stats(period)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn clear_activity_history(state: State<'_, AppState>) -> Result<(), String> {
    state
        .engine
        .clear_activity_history()
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn open_data_folder() -> Result<(), String> {
    let dir = tidal_cache::app_data_dir();
    open_folder_in_explorer(&dir).map_err(|e| e.to_string())
}
