use crate::application::storage::launcher::holidays::SavedIcon;
use crate::application::storage::saved::Saved;
use crate::application::ui::holiday_icon;
use crate::backend::api::{self, ApiError};
use crate::backend::images::ServerImages;
use crate::backend::live::Live;
use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use tauri::{AppHandle, Manager};
use uuid::Uuid;

const IMAGES: ServerImages = ServerImages::of("holidays/images");
const TOPIC: &str = "holidays";
const KNOWN_HOLIDAYS: Saved<KnownHolidays> = Saved::file("holidays/list.json");

#[derive(Clone, Deserialize, Serialize)]
struct HolidayElement {
    place: String,
    image: String
}

#[derive(Clone, Deserialize, Serialize)]
pub struct Holiday {
    elements: Vec<HolidayElement>,
    #[serde(flatten)]
    details: Map<String, Value>
}

#[derive(Deserialize)]
struct HolidayList {
    holidays: Vec<Holiday>
}

#[derive(Deserialize, Serialize)]
struct KnownHolidays {
    mark: String,
    holidays: Vec<Holiday>
}

fn current_mark(app: &AppHandle) -> Option<String> {
    let mark = app.state::<Live>().state().topics.get(TOPIC)?.as_str()?.to_owned();
    mark.bytes().all(|byte| byte.is_ascii_alphanumeric()).then_some(mark)
}

fn images_of(holidays: &[Holiday]) -> Vec<Uuid> {
    holidays.iter().flat_map(|holiday| &holiday.elements).filter_map(|element| IMAGES.id_of(&element.image)).collect()
}

#[tauri::command]
pub async fn get_holidays(app: AppHandle) -> Result<Vec<Holiday>, ApiError> {
    let known = KNOWN_HOLIDAYS.read(&app);
    let Some(mark) = current_mark(&app) else {
        return Ok(known.map(|known| known.holidays).unwrap_or_default());
    };
    if let Some(known) = known.as_ref().filter(|known| known.mark == mark) {
        IMAGES.prepare(&app, images_of(&known.holidays));
        return Ok(known.holidays.clone());
    }
    match api::get::<HolidayList>(&format!("holidays?mark={mark}"), None).await {
        Ok(HolidayList { holidays }) => {
            KNOWN_HOLIDAYS.save(&app, &KnownHolidays { mark, holidays: holidays.clone() });
            IMAGES.keep_only(&app, images_of(&holidays));
            Ok(holidays)
        }
        Err(error) => known.map(|known| known.holidays).ok_or(error)
    }
}

fn content_of(image: &str) -> Option<Vec<u8>> {
    BASE64_STANDARD.decode(image.split_once(";base64,")?.1).ok()
}

#[tauri::command]
pub async fn get_holiday_image(app: AppHandle, path: String) -> Result<String, ApiError> {
    IMAGES.load_path(&app, &path).await
}

#[tauri::command]
pub async fn set_holiday_icon(app: AppHandle, path: Option<String>, until: u64) -> Result<(), ApiError> {
    let icon = path.and_then(|path| IMAGES.id_of(&path)).map(|id| SavedIcon { id, until });
    if holiday_icon::is_shown(&app, icon.as_ref()) {
        return Ok(());
    }
    let icon = match icon {
        Some(icon) => {
            let image = IMAGES.load(&app, icon.id).await?;
            content_of(&image).map(|content| (icon, content))
        }
        None => None
    };
    let target = app.clone();
    app.run_on_main_thread(move || holiday_icon::change(&target, icon)).map_err(|_| ApiError::local("not-found"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn passes_the_look_through_unchanged() {
        let sent = json!({ "from": "12-15", "to": "01-07", "theme": "winter", "decor": null, "elements": [{ "place": "logo", "image": "/x" }] });
        let holiday: Holiday = serde_json::from_value(sent.clone()).unwrap();
        assert_eq!(serde_json::to_value(holiday).unwrap(), sent);
    }
}