use super::api::{self, ApiError};
use super::live::Live;
use crate::application::storage::holidays::SavedHolidays;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use tauri::{AppHandle, Manager};
use uuid::Uuid;

const IMAGES_PATH: &str = "/api/v1/holidays/images/";
const TOPIC: &str = "holidays";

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

fn image_id(path: &str) -> Option<Uuid> {
    path.strip_prefix(IMAGES_PATH)?.parse().ok()
}

fn current_mark(app: &AppHandle) -> Option<String> {
    let mark = app.state::<Live>().state().topics.get(TOPIC)?.as_str()?.to_owned();
    mark.bytes().all(|byte| byte.is_ascii_alphanumeric()).then_some(mark)
}

#[tauri::command]
pub async fn get_holidays(app: AppHandle) -> Result<Vec<Holiday>, ApiError> {
    let saved = SavedHolidays::of(&app);
    let known: Option<KnownHolidays> = saved.as_ref().and_then(SavedHolidays::list);
    let Some(mark) = current_mark(&app).filter(|mark| known.as_ref().is_none_or(|known| known.mark != *mark)) else {
        return Ok(known.map(|known| known.holidays).unwrap_or_default());
    };
    match api::get::<HolidayList>(&format!("holidays?mark={mark}"), None).await {
        Ok(HolidayList { holidays }) => {
            if let Some(saved) = saved {
                let images: Vec<Uuid> = holidays.iter().flat_map(|holiday| &holiday.elements).filter_map(|element| image_id(&element.image)).collect();
                saved.save_list(&KnownHolidays { mark, holidays: holidays.clone() });
                saved.images().keep(&images);
            }
            Ok(holidays)
        }
        Err(error) => known.map(|known| known.holidays).ok_or(error)
    }
}

#[tauri::command]
pub async fn get_holiday_image(app: AppHandle, path: String) -> Result<String, ApiError> {
    let id = image_id(&path).ok_or_else(|| ApiError::local("not-found"))?;
    let images = SavedHolidays::of(&app).map(|saved| saved.images());
    if let Some(image) = images.as_ref().and_then(|images| images.read(id)) {
        return Ok(image);
    }
    let image = api::image(&format!("holidays/images/{id}")).await?;
    if let Some(images) = images {
        images.save(id, &image);
    }
    Ok(image)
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
        assert!(image_id("/api/v1/holidays/images/7f3c1b1e-54a5-4a63-9a53-0b1f6f0c9d11").is_some());
        assert!(image_id("/api/v1/news/images/7f3c1b1e-54a5-4a63-9a53-0b1f6f0c9d11").is_none());
    }
}