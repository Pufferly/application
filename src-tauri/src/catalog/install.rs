use super::is_slug;
use super::mrpack;
use super::project::{Version, version_of};
use crate::application::discord;
use crate::application::ui::windows;
use crate::backend::account::Account;
use crate::backend::api::ApiError;
use crate::game::activities::{self, Activities, Activity, Game};
use crate::game::cache::finish_clearing;
use crate::game::failure::Failure;
use crate::game::folders::Folders;
use crate::game::install::download::{self, Download, GameFile};
use crate::instances::{self, Instance, NewInstance, PackOrigin};
use crate::minecraft::loaders::{self, Loader};
use futures_util::FutureExt;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io;
use std::path::Path;
use std::sync::{Mutex, MutexGuard, PoisonError};
use tauri::async_runtime::{self, spawn_blocking};
use tauri::{AppHandle, Emitter, Manager, State};
use tokio::sync::Notify;
use uuid::Uuid;

const INSTALLS_EVENT: &str = "packs:installs";
const ADDED_EVENT: &str = "instances:added";

#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PackInstall {
    id: Uuid,
    slug: String,
    name: String,
    loader: Loader,
    minecraft_version: String
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChosenPack {
    slug: String,
    version_id: String,
    name: String
}

struct Order {
    id: Uuid,
    player: String,
    name: String,
    cover: Option<String>,
    archive: Download,
    origin: PackOrigin
}

#[derive(Default)]
pub struct PackInstalls {
    list: Mutex<Vec<PackInstall>>
}

impl PackInstalls {
    fn list(&self) -> MutexGuard<'_, Vec<PackInstall>> {
        self.list.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn begin(&self, install: PackInstall, activities: &Activities) -> bool {
        let mut list = self.list();
        if list.iter().any(|known| known.slug == install.slug && activities.is_busy(known.id)) {
            return false;
        }
        list.retain(|known| {
            let is_other = known.slug != install.slug;
            if !is_other {
                activities.end(known.id, Ok(()));
            }
            is_other
        });
        list.push(install);
        true
    }

    fn remove(&self, id: Uuid) {
        self.list().retain(|install| install.id != id);
    }
}

fn show(app: &AppHandle) {
    let _ = app.emit_to(windows::MAIN, INSTALLS_EVENT, app.state::<PackInstalls>().list().clone());
    activities::show(app);
}

fn is_stopped(stop: &Notify) -> bool {
    stop.notified().now_or_never().is_some()
}

async fn blocking<T: Send + 'static>(work: impl FnOnce() -> Result<T, Failure> + Send + 'static) -> Result<T, Failure> {
    spawn_blocking(work).await.map_err(|_| Failure::NotSaved)?
}

async fn download(order: &Order, archive: &Path, content: &Path, change: impl Fn(Activity)) -> Result<mrpack::Plan, Failure> {
    let size = order.archive.size;
    let show = |done, total| change(Activity::Downloading { done, total });
    download::all(&[GameFile::new(archive.into(), order.archive.clone())], show).await?;
    let (path, dir) = (archive.to_path_buf(), content.to_path_buf());
    let mut plan = blocking(move || mrpack::read(&path, &dir)).await?;
    plan.files = download::without_repeats(plan.files);
    download::all(&plan.files, |done, total| show(size + done, size + total)).await?;
    Ok(plan)
}

fn put(content: &Path, instance: &Path) -> io::Result<()> {
    if let Some(parent) = instance.parent() {
        fs::create_dir_all(parent)?;
    }
    fs::rename(content, instance)
}

async fn install(app: &AppHandle, folders: &Folders, order: &Order, stop: &Notify) -> Result<Option<Instance>, Failure> {
    let dir = folders.installing().join(order.id.to_string());
    let (archive, content) = (dir.join("pack.mrpack"), dir.join("content"));
    let change = |activity| activities::change(app, order.id, activity);
    let plan = tokio::select! {
        plan = download(order, &archive, &content, change) => plan?,
        () = stop.notified() => return Ok(None)
    };
    change(Activity::Installing);
    let loader_version = loaders::exact_version(plan.loader, &plan.minecraft_version, plan.loader_version).await;
    let draft = NewInstance::of_pack(&order.name, plan.loader, plan.minecraft_version, loader_version);
    let mut instance = draft.create(order.id, order.cover.is_some(), instances::now()).ok_or(Failure::PackBroken)?;
    instance.pack = Some(order.origin.clone());
    let (from, to) = (content.clone(), folders.instance(order.id));
    blocking(move || mrpack::unpack(&archive, &from)).await?;
    if is_stopped(stop) {
        return Ok(None);
    }
    put(&content, &to)?;
    instances::add(app, &order.player, &instance, order.cover.as_deref()).map_err(|_| {
        let _ = fs::remove_dir_all(&to);
        Failure::NotSaved
    })?;
    Ok(Some(instance))
}

async fn run(app: AppHandle, folders: Folders, order: Order, stop: &Notify) {
    let result = install(&app, &folders, &order, stop).await;
    let dir = folders.installing().join(order.id.to_string());
    let _ = spawn_blocking(move || fs::remove_dir_all(dir)).await;
    if let Ok(Some(instance)) = &result
        && app.state::<Account>().profile_id().as_ref() == Some(&order.player)
    {
        let _ = app.emit_to(windows::MAIN, ADDED_EVENT, instance);
    }
    if result.is_ok() {
        app.state::<PackInstalls>().remove(order.id);
    }
    app.state::<Activities>().end(order.id, result.map(|_| ()));
    show(&app);
    discord::refresh(&app);
}

pub fn clean(app: &AppHandle) {
    if let Some(folders) = Folders::of(app) {
        spawn_blocking(move || {
            let _ = fs::remove_dir_all(folders.installing());
            finish_clearing(&folders);
        });
    }
}

fn order_of(version: &Version, player: String, pack: ChosenPack, cover: Option<String>) -> Option<(Order, PackInstall)> {
    let id = Uuid::new_v4();
    let install = PackInstall { id, slug: pack.slug.clone(), name: pack.name.trim().into(), loader: version.loader(), minecraft_version: version.minecraft_version()? };
    let origin = PackOrigin { project_id: version.project_id.clone(), slug: pack.slug, version_id: pack.version_id, version: version.version_number.clone() };
    Some((Order { id, player, name: pack.name, cover, archive: version.archive()?, origin }, install))
}

#[tauri::command]
pub async fn install_pack(app: AppHandle, account: State<'_, Account>, pack: ChosenPack, cover: Option<String>) -> Result<(), ApiError> {
    let player = account.profile_id().ok_or_else(|| ApiError::local("unauthorized"))?;
    if !is_slug(&pack.slug) || !instances::is_name(&pack.name) {
        return Err(ApiError::local("invalid-input"));
    }
    instances::covers_of(&app, cover.as_deref())?;
    let folders = Folders::of(&app).ok_or_else(|| ApiError::local("not-saved"))?;
    let version = version_of(&pack.version_id).await?;
    let (order, install) = order_of(&version, player, pack, cover).ok_or_else(|| ApiError::local("not-found"))?;
    let game = Game { name: install.name.clone(), loader: install.loader, version: install.minecraft_version.clone() };
    let activities = app.state::<Activities>();
    if !app.state::<PackInstalls>().begin(install, &activities) {
        return Ok(());
    }
    let Some(stop) = activities.begin(order.id, game) else { return Ok(()) };
    show(&app);
    let app = app.clone();
    async_runtime::spawn(async move { run(app, folders, order, &stop).await });
    Ok(())
}

#[tauri::command]
pub fn stop_pack_install(app: AppHandle, activities: State<'_, Activities>, installs: State<'_, PackInstalls>, id: Uuid) {
    if activities.is_busy(id) {
        activities.stop(id);
        return;
    }
    installs.remove(id);
    activities.end(id, Ok(()));
    show(&app);
}

#[tauri::command]
pub fn get_pack_installs(installs: State<'_, PackInstalls>) -> Vec<PackInstall> {
    installs.list().clone()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_pack_installs_once_and_a_failed_try_gives_way_to_a_new_one() {
        let (activities, installs) = (Activities::default(), PackInstalls::default());
        let start = |number: u128, slug: &str| {
            let id = Uuid::from_u128(number);
            let install = PackInstall { id, slug: slug.into(), name: slug.into(), loader: Loader::Fabric, minecraft_version: "1.21.1".into() };
            let is_begun = installs.begin(install, &activities);
            if is_begun {
                activities.begin(id, Game { name: slug.into(), loader: Loader::Fabric, version: "1.21.1".into() });
            }
            is_begun
        };
        let known = || installs.list().iter().map(|install| install.id.as_u128()).collect::<Vec<_>>();
        assert!(start(1, "aged") && !start(2, "aged") && start(3, "sky"));
        activities.end(Uuid::from_u128(1), Err(Failure::NoConnection));
        assert!(start(4, "aged"));
        assert_eq!((known(), activities.list().len()), (vec![3, 4], 2));
    }

    #[test]
    fn moves_the_ready_files_to_the_instance() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let (content, instance) = (dir.join("installing").join("content"), dir.join("instances").join("1"));
        fs::create_dir_all(content.join("mods")).unwrap();
        put(&content, &instance).unwrap();
        assert!(instance.join("mods").exists() && !content.exists());
        fs::remove_dir_all(dir).unwrap();
    }
}