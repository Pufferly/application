pub mod assets;
pub mod icons;

use super::client;
use super::items::assets::{jar, read_asset, unavailable, with_archive};
use super::items::icons::is_item;
use crate::application::storage::launcher::language::{self, Language};
use crate::backend::api::ApiError;
use serde::Serialize;
use serde_json::Value;
use std::collections::HashMap;
use std::fs::File;
use std::path::Path;
use tauri::async_runtime::spawn_blocking;
use tauri::{AppHandle, Manager};
use zip::ZipArchive;

const ITEMS_DIR: &str = "assets/minecraft/items/";
const SERVICE_ITEMS: [&str; 15] = [
    "air",
    "barrier",
    "chain_command_block",
    "command_block",
    "command_block_minecart",
    "debug_stick",
    "jigsaw",
    "knowledge_book",
    "light",
    "petrified_oak_slab",
    "repeating_command_block",
    "structure_block",
    "structure_void",
    "test_block",
    "test_instance_block"
];

type Names = HashMap<String, Value>;

#[derive(Serialize)]
pub struct Item {
    id: String,
    name: String
}

fn inventory_model(node: &Value) -> Option<&Value> {
    let is_inventory = |case: &&Value| match &case["when"] {
        Value::Array(contexts) => contexts.iter().any(|context| context == "gui"),
        context => context == "gui"
    };
    let case = node["cases"].as_array().filter(|_| node["property"] == "minecraft:display_context")?.iter().find(is_inventory)?;
    Some(&case["model"])
}

fn chosen_model(node: &Value) -> &Value {
    let first = || if node["cases"].is_array() { &node["cases"][0]["model"] } else { &node["entries"][0]["model"] };
    inventory_model(node).or_else(|| node.get("fallback")).unwrap_or_else(first)
}

fn is_drawable(node: &Value) -> bool {
    match node["type"].as_str() {
        Some("minecraft:model") => true,
        Some("minecraft:composite") => node["models"].as_array().is_some_and(|models| models.iter().any(is_drawable)),
        Some("minecraft:select" | "minecraft:range_dispatch") => is_drawable(chosen_model(node)),
        Some("minecraft:condition") => is_drawable(&node["on_false"]),
        _ => false
    }
}

fn words(id: &str) -> String {
    let text = id.replace("_", " ");
    text.get(..1).map(str::to_uppercase).unwrap_or_default() + text.get(1..).unwrap_or_default()
}

fn name_of(id: &str, names: &[Names]) -> String {
    let keys = [format!("item.minecraft.{id}"), format!("block.minecraft.{id}")];
    let known = names.iter().find_map(|names| keys.iter().find_map(|key| names.get(key)?.as_str()));
    known.map_or_else(|| words(id), str::to_string)
}

fn drawable_items(archive: &mut ZipArchive<File>) -> Vec<String> {
    let id_of = |name: &str| name.strip_prefix(ITEMS_DIR)?.strip_suffix(".json").map(str::to_string);
    let mut items: Vec<String> = archive.file_names().filter_map(|name| id_of(&name.ok()?)).collect();
    items.retain(|id| is_item(id) && !SERVICE_ITEMS.contains(&id.as_str()));
    items.retain(|id| {
        let definition = read_asset(archive, &format!("items/{id}.json")).and_then(|text| serde_json::from_str::<Value>(&text).ok());
        definition.is_some_and(|definition| is_drawable(&definition["model"]))
    });
    items.sort();
    items
}

fn list_items(jar: &Path, translated: Option<Vec<u8>>) -> Option<Vec<Item>> {
    let (english, items) = with_archive(jar, |archive| (read_asset(archive, "lang/en_us.json"), drawable_items(archive)))?;
    let translated = translated.and_then(|names| serde_json::from_slice(&names).ok());
    let english = english.and_then(|names| serde_json::from_str(&names).ok());
    let names: Vec<Names> = translated.into_iter().chain(english).collect();
    Some(items.into_iter().map(|id| Item { name: name_of(&id, &names), id }).collect())
}

#[tauri::command]
pub async fn get_game_items(app: AppHandle) -> Result<Vec<Item>, ApiError> {
    let jar = jar(&app).await?;
    let language = language::current(&app);
    let translated = match app.path().app_cache_dir() {
        Ok(dir) if language != Language::En => client::translated_names(&dir, language).await,
        _ => None
    };
    spawn_blocking(move || list_items(&jar, translated)).await.ok().flatten().ok_or_else(unavailable)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn offers_only_items_the_launcher_can_draw() {
        let plain = json!({ "type": "minecraft:model" });
        let special = json!({ "type": "minecraft:special" });
        let by_place = json!({
            "type": "minecraft:select", "property": "minecraft:display_context", "fallback": special, "cases": [{ "when": ["gui", "ground"], "model": plain }]
        });
        assert!(is_drawable(&plain) && is_drawable(&by_place) && !is_drawable(&special));
        assert!(is_drawable(&json!({ "type": "minecraft:condition", "on_false": plain, "on_true": special })));
        assert!(!is_drawable(&json!({ "type": "minecraft:select", "fallback": special, "cases": [{ "when": "x", "model": plain }] })));
        assert!(is_drawable(&json!({ "type": "minecraft:range_dispatch", "entries": [{ "model": plain }] })));
    }

    #[test]
    fn names_items_in_the_language_of_the_player() {
        let names = |entries: &[(&str, &str)]| entries.iter().map(|(key, name)| (key.to_string(), json!(name))).collect::<Names>();
        let known = [
            names(&[("block.minecraft.cake", "Торт (блок)"), ("item.minecraft.cake", "Торт")]),
            names(&[("item.minecraft.cake", "Cake"), ("block.minecraft.tnt", "TNT")])
        ];
        assert_eq!(name_of("cake", &known), "Торт");
        assert_eq!(name_of("tnt", &known), "TNT");
        assert_eq!(name_of("new_thing", &known), "New thing");
    }
}