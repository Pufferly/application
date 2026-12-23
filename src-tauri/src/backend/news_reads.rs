use super::account::Account;
use super::api::{self, ApiError};
use super::live::Live;
use crate::application::storage::news::SavedNews;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::{AppHandle, Manager};
use tokio::sync::Mutex;

const MOST_SENT: usize = 100;

#[derive(Default)]
pub struct NewsReads {
    queue: Mutex<()>
}

#[derive(Deserialize)]
struct UnreadNews {
    slugs: Vec<String>
}

#[derive(Default, Deserialize, Serialize)]
struct Reads {
    account: String,
    unread: Option<Vec<String>>,
    unsent: Vec<String>
}

impl Reads {
    fn of(app: &AppHandle, account: &str) -> Self {
        let saved = SavedNews::of(app).and_then(|saved| saved.reads::<Self>());
        saved.filter(|reads| reads.account == account).unwrap_or_else(|| Self { account: account.into(), ..Default::default() })
    }

    fn save(&self, app: &AppHandle) {
        if let Some(saved) = SavedNews::of(app) {
            saved.save_reads(self);
        }
    }

    fn mark(&mut self, slugs: Vec<String>) {
        if let Some(unread) = &mut self.unread {
            unread.retain(|slug| !slugs.contains(slug));
        }
        self.unsent.retain(|slug| !slugs.contains(slug));
        self.unsent.extend(slugs);
    }

    fn accept(&mut self, sent: &[String], unread: Vec<String>) {
        self.unsent.retain(|slug| !sent.contains(slug));
        self.unread = Some(unread.into_iter().filter(|slug| !self.unsent.contains(slug)).collect());
    }
}

async fn ask(app: &AppHandle, sent: &[String]) -> Result<Vec<String>, ApiError> {
    let token = app.state::<Account>().token().await?;
    let answer: UnreadNews = if sent.is_empty() {
        api::get("me/news/unread", Some(&token)).await?
    } else {
        api::post_signed("me/news/read", &token, json!({ "slugs": sent })).await?
    };
    Ok(answer.slugs)
}

async fn sync(app: &AppHandle, slugs: Vec<String>) -> Result<Vec<String>, ApiError> {
    let reads = app.state::<NewsReads>();
    let _turn = reads.queue.lock().await;
    let account = app.state::<Account>().profile_id().ok_or_else(|| ApiError::local("unauthorized"))?;
    let mut reads = Reads::of(app, &account);
    if !slugs.is_empty() {
        reads.mark(slugs);
        reads.save(app);
    }
    if reads.unread.is_none() || !app.state::<Live>().state().status.is_offline() {
        let sent: Vec<String> = reads.unsent.iter().take(MOST_SENT).cloned().collect();
        match ask(app, &sent).await {
            Ok(unread) => {
                reads.accept(&sent, unread);
                reads.save(app);
            }
            Err(error) if reads.unread.is_none() => return Err(error),
            Err(_) => {}
        }
    }
    Ok(reads.unread.unwrap_or_default())
}

#[tauri::command]
pub async fn get_unread_news(app: AppHandle) -> Result<Vec<String>, ApiError> {
    sync(&app, Vec::new()).await
}

#[tauri::command]
pub async fn read_news(app: AppHandle, slugs: Vec<String>) -> Result<Vec<String>, ApiError> {
    sync(&app, slugs).await
}

#[cfg(test)]
mod tests {
    use super::*;

    fn slugs(names: &[&str]) -> Vec<String> {
        names.iter().map(ToString::to_string).collect()
    }

    #[test]
    fn remembers_what_the_server_does_not_know_yet() {
        let mut reads = Reads { unread: Some(slugs(&["a", "b", "c"])), ..Default::default() };
        reads.mark(slugs(&["a"]));
        reads.mark(slugs(&["a", "b"]));
        assert_eq!((reads.unread.clone(), reads.unsent.clone()), (Some(slugs(&["c"])), slugs(&["a", "b"])));
        reads.accept(&slugs(&["a"]), slugs(&["b", "c", "d"]));
        assert_eq!((reads.unread, reads.unsent), (Some(slugs(&["c", "d"])), slugs(&["b"])));
    }
}