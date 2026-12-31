import { readFileSync } from "node:fs";
const BUTTONS_OFF_PIXEL_GRID = `[...document.querySelectorAll("button")]
	.map(button => ({ button, rect: button.getBoundingClientRect() }))
	.filter(({ rect }) => rect.width > 0 && (!Number.isInteger(rect.left) || !Number.isInteger(rect.top)))
	.map(({ button, rect }) => (button.getAttribute("aria-label") || button.textContent || "button").trim().slice(0, 16) + "@" + rect.left + "," + rect.top)
	.join(" ; ") || "all integer"`;
const WRAPPED_BUTTONS = `[...document.querySelectorAll("button")]
	.filter(button => button.getBoundingClientRect().height > 0 && [...button.querySelectorAll("span")].some(span => span.getClientRects().length > 1))
	.map(button => (button.getAttribute("aria-label") || button.textContent || "button").trim().slice(0, 16))
	.join(" ; ") || "none wrapped"`;
const KEEP_NOTES_EDITABLE = `["contextmenu", "keydown", "copy", "cut", "selectstart", "dragstart"].forEach(name => window.addEventListener(name, event => {
	if (event.target instanceof Element && event.target.localName === "webview-preview-annotate") Object.defineProperty(event, "preventDefault", { value: () => undefined });
}))`;

const showStage = (stage, progress, error = null, download = null) => [`js:__webviewPreview.emit("bootstrap:state", ${JSON.stringify({ stage, progress, download, error })})`];

const showGame = activity => [`js:__webviewPreview.emit("game:activities", { [location.href.split("/").pop()]: ${JSON.stringify(activity)} })`, "wait:400"];
const showLive = (status, maintenance = { isOn: false }) => [`js:__webviewPreview.emit("live:state", ${JSON.stringify({ status, topics: { maintenance, online: 1248 } })})`, "wait:400"];
const maintenanceOf = (until, message) => ({ isOn: true, until, messages: { ru: message, en: message, uk: message } });
const TONIGHT = new Date(new Date().setHours(23, 30, 0, 0)).toISOString();

const NEWS_TEXT = "Теперь друг может зайти в ваш мир **без сервера** и без настройки роутера.\n\n## Что ещё\n- Каталог модов, ресурспаков и шейдеров\n- Подсказка, какой мод уронил игру\n- Память для сборки выбирается ползунком\n\nПодробнее на [сайте](https://pufferly.net).";
const newsOf = (slug, kind, days, title, image = null) => ({
	slug, kind, version: null, image, publishedAt: new Date(Date.now() - days * 86_400_000).toISOString(), locale: "ru", title,
	summary: "Друзья заходят в ваш мир без сервера: одна кнопка «Пригласить».",
	text: NEWS_TEXT
});
const NEWS_IMAGE = `data:image/webp;base64,${readFileSync("src/assets/media/boat.webp").toString("base64")}`;
const NEWS = [
	newsOf("update-1-0-0", "update", 0, "Pufferly 1.0.0: друзья в одном мире", "/api/v1/news/images/preview"),
	newsOf("new-year", "event", 1, "Новогодняя стройка: лучшая ёлка получит значок"),
	newsOf("works", "important", 5, "Техработы в воскресенье с 10:00 до 11:00"),
	newsOf("catalog", "update", 14, "Каталог: моды, ресурспаки и шейдеры"),
	newsOf("skins", "update", 400, "Скины и плащи прямо в лаунчере")
];

const packOf = (slug, title, description, loader, minecraftVersion, isIcon = false) => ({
	source: "modrinth", slug, url: `https://modrinth.com/modpack/${slug}`, title, description, loader, minecraftVersion, image: NEWS_IMAGE, isIcon
});
const curseForgeOf = (slug, title, author, description, loader, minecraftVersion, downloads, icon, picture) => ({
	source: "curseforge", slug, url: `https://www.curseforge.com/minecraft/modpacks/${slug}`, title, author, description, loaders: [loader], minecraftVersion, downloads,
	updatedAt: "2026-12-19T10:32:34.997Z", icon: `https://media.forgecdn.net/avatars/thumbnails/${icon}`, image: `https://media.forgecdn.net/attachments/thumbnails/${picture}`
});
const CURSEFORGE_PACKS = [
	curseForgeOf("all-the-mods-10", "All the Mods 10 - ATM10", "ATMTeam", "The top pack of 2026 with around 500 mods!", "neoforge", "1.21.1", 23758017, "1182/438/256/256/638755918649288941.png", "980/939/310/172/2024-10-02_23.png"),
	curseForgeOf("deceasedcraft", "DeceasedCraft - Urban Zombie Apocalypse", "TqLxQuanZ", "Survive in the ruined cities.", "forge", "1.20.1", 10685208, "missing.png", "missing.png"),
	curseForgeOf("prominence-2-hasturian-era", "Prominence™ II: Hasturian Era", "LunaPixelStudios", "An RPG adventure with a story.", "fabric", "1.20.1", 5400000, "missing.png", "missing.png")
];
const PACKS = {
	isFresh: true,
	packs: [
		packOf("optimized", "Fabulously Optimized", "Beautiful graphics, speedy performance and familiar features in a simple package.", "Fabric", "26.4.1"),
		{ ...CURSEFORGE_PACKS[0], loader: "NeoForge", isIcon: false },
		packOf("cobblemon", "Cobblemon Official Modpack [Fabric]", "The official modpack of the Cobblemon mod, for Fabric!", "Fabric", "1.21.1"),
		packOf("vanilla", "Vanilla Perfected", "A compilation of Vanilla Plus mods & packs to perfect the Minecraft experience.", "NeoForge", "26.3", true),
		packOf("cobbleverse", "COBBLEVERSE", "A true Pokémon adventure.", "Fabric", "1.21.1"),
		packOf("better-mc", "Better MC", "A proper Vanilla+ modpack.", "Forge", "1.20.1"),
		packOf("sodium-plus", "Sodium Plus", "A client-side optimization modpack.", "Quilt", "26.3")
	]
}

const skinsOf = (title, skins) => ({ title, skins: skins.map(([name, ...ids]) => ({ name, variants: ids.map((id, index) => ({ id, model: ids.length > 1 && index === 0 ? "slim" : "classic" })) })) });
const SKINS = [
	skinsOf(null, [
		["Alex", "46acd06e8483b176e8ea39fc12fe105eb3a2a4970f5100057e9d84d4b60bdfa7", "1abc803022d8300ab7578b189294cce39622d9a404cdc00d3feacfdf45be6981"],
		["Ari", "6ac6ca262d67bcfb3dbc924ba8215a18195497c780058a5749de674217721892", "4c05ab9e07b3505dc3ec11370c3bdce5570ad2fb2b562e9b9dd9cf271f81aa44"],
		["Steve", "d5c4ee5ce20aed9e33e866c66caa37178606234b3721084bf01d13320fb2eb3f", "31f477eb1a7beee631c2ca64d06f8f68fa93a3386d04452ab27f43acdf1b60cb"]
	]),
	skinsOf("Striding Hero", [
		["Snowfeather", "721c05483a435d4362047ccb62e075ef5f001aa63a7e0e2afe03e60759bab91d"]
	])
];

const INSTANCES = [
	["Выживание с друзьями", "grass_block", "fabric", "26.4.1"],
	["Create: Arctic Adventure", "clock", "forge", "1.20.1"],
	["Ванилла", "diamond_sword", "vanilla", "26.4.1"],
	["Тестовый мир для модов и ресурспаков", "tnt", "neoforge", "1.21.1"],
	["Ферма", "oak_sapling", "quilt", "1.21.1"]
].map(([name, icon, loader, minecraftVersion], index) => ({ id: String(index), name, icon, loader, minecraftVersion, createdAt: 10 - index, lastPlayedAt: index === 2 ? null : Date.now() - index * 30 * 3_600_000 - 600_000, playedSeconds: [45_000, 1500, 0, 20, 7200][index] }));

const holidayOf = (theme, decor = null, elements = []) => ({ from: "01-01", to: "12-31", theme, color: null, decor, effect: null, elements });
const showHoliday = (mark, holidays) => [
	`js:window.__previewHolidays = ${JSON.stringify(holidays)}`,
	`js:__webviewPreview.emit("live:state", ${JSON.stringify({ status: "online", topics: { maintenance: { isOn: false }, online: 1248, holidays: mark } })})`,
	"wait:500"
];

export default {
	baseUrl: "http://localhost:5171",
	server: {
		command: "node node_modules/vite/bin/vite.js --port 5171 --strictPort --bypass-lock",
		port: 5171
	},
	tauri: {
		commands: {
			get_setup: { task: "install", version: "1.0.0", folder: "C:\\Users\\Builder42\\AppData\\Local\\Pufferly", dataFolder: "C:\\Users\\Builder42\\AppData\\Roaming\\net.pufferly.launcher", size: 14 * 1024 * 1024, found: null },
			close_setup: null,
			check_setup_folder: { free: 212 * 1024 ** 3, problem: null },
			choose_setup_folder: "D:\\Games\\Pufferly",
			install_launcher: null,
			open_installed: null,
			get_data_size: 14.6 * 1024 ** 3,
			is_launcher_open: false,
			uninstall_launcher: null,
			open_data_folder: null,
			get_bootstrap_state: { stage: "server-connecting", progress: 60, download: null, error: null },
			retry_bootstrap: null,
			open_offline: null,
			show_window_menu: null,
			get_account_state: { isKnown: true, profile: null, ended: null },
			sign_in: null,
			sign_out: null,
			get_account_details: { email: "builder42@gmail.com", createdAt: "2026-11-10T12:00:00.000Z" },
			delete_account: () => {
				if (window.__previewDeleteError) throw { code: window.__previewDeleteError };
				return null;
			},
			restore_account: null,
			open_panel: null,
			answer_panel: null,
			start_password_reset: { resetToken: "preview" },
			resend_password_reset: null,
			verify_password_reset: null,
			complete_password_reset: null,
			cancel_password_reset: null,
			get_terms_version: "2026-12-31",
			is_nickname_taken: false,
			start_sign_up: { pendingToken: "preview" },
			resend_sign_up: null,
			verify_sign_up: null,
			cancel_sign_up: null,
			start_microsoft_sign_in: { userCode: "K7QM2XPA" },
			open_microsoft_page: null,
			get_latest_news: NEWS[0],
			get_news: { notice: { slug: "works", locale: "ru", title: "Техработы в воскресенье с 10:00 до 11:00", summary: "Вход в аккаунт может не работать около часа." }, news: NEWS, hasMore: true },
			get_news_article: NEWS[0],
			get_news_image: NEWS_IMAGE,
			get_holidays: () => window.__previewHolidays ?? [],
			get_holiday_image: NEWS_IMAGE,
			set_holiday_icon: null,
			get_links: { discord: "https://discord.gg/pufferly", telegram: "https://t.me/pufferly", youtube: "https://www.youtube.com/@pufferly" },
			get_popular_packs: PACKS,
			search_packs: async ({ search: { source, text, minecraftVersion, loader, sort, page } }) => {
				if (source === "curseforge") {
					if (window.__previewCurseForgeError) throw { code: "curseforge-unavailable" };
					return { hasMore: false, packs: window.__previewCurseForge.filter(({ title }) => title.toLowerCase().includes(text.trim().toLowerCase())) };
				}
				const facets = ["project_type:modpack", minecraftVersion && `versions:${minecraftVersion}`, loader && `categories:${loader}`].filter(Boolean).map(facet => [facet]);
				const index = { popular: text.trim() ? "relevance" : "downloads", updated: "updated", newest: "newest" }[sort];
				const params = new URLSearchParams({ query: text.trim(), facets: JSON.stringify(facets), index, offset: page * 20, limit: 20 });
				const found = await (await fetch(`https://api.modrinth.com/v2/search?${params}`)).json();
				return {
					hasMore: (page + 1) * 20 < found.total_hits,
					packs: found.hits.map(hit => ({
						source, slug: hit.slug, url: `https://modrinth.com/modpack/${hit.slug}`, title: hit.title, author: hit.author, description: hit.description, icon: hit.icon_url,
						downloads: hit.downloads, updatedAt: hit.date_modified, loaders: ["fabric", "forge", "neoforge", "quilt"].filter(name => hit.categories.includes(name)),
						minecraftVersion: minecraftVersion ?? hit.versions.at(-1)
					}))
				}
			},
			get_pack: async ({ slug }) => {
				const project = await (await fetch(`https://api.modrinth.com/v2/project/${slug}`)).json();
				const gallery = project.gallery.map(({ url, raw_url, title }) => ({ url, fullUrl: raw_url, title }));
				return {
					slug: project.slug, url: `https://modrinth.com/modpack/${project.slug}`, title: project.title, author: "robotkoer", body: project.body, icon: project.icon_url,
					cover: gallery[0]?.fullUrl ?? null, gallery, downloads: project.downloads, updatedAt: project.updated, license: project.license.name, loaders: project.loaders,
					minecraftVersion: project.game_versions.at(-1)
				}
			},
			get_pack_versions: async ({ slug }) => {
				const versions = await (await fetch(`https://api.modrinth.com/v2/project/${slug}/version?include_changelog=false`)).json();
				return versions.map(version => ({
					id: version.id, number: version.version_number, kind: version.version_type, loader: version.loaders[0] ?? "vanilla", minecraftVersion: version.game_versions.at(-1),
					publishedAt: version.date_published, downloads: version.downloads
				}));
			},
			get_pack_installs: [],
			install_pack: ({ pack, cover }) => {
				window.__previewInstall = { ...pack, coverLength: cover?.length ?? 0 };
				window.__webviewPreview.emit("packs:installs", [{ id: "pack", slug: pack.slug, name: pack.name, loader: "fabric", minecraftVersion: "1.21.1" }]);
				window.__webviewPreview.emit("game:activities", { pack: { kind: "downloading", done: 214 * 1024 * 1024, total: 346 * 1024 * 1024 } });
				return null;
			},
			stop_pack_install: () => {
				window.__webviewPreview.emit("packs:installs", []);
				return null;
			},
			get_game_skins: SKINS,
			get_capes: () => {
				if (window.__previewCapeError) throw { code: window.__previewCapeError };
				return window.__previewCapes ?? { limit: null, capes: [] };
			},
			wear_cape: ({ id }) => new Promise((resolve, reject) => setTimeout(() => window.__previewWearError ? reject({ code: window.__previewWearError }) : resolve(id && null), 800)),
			add_cape: ({ image }) => ({ id: `cape-${Date.now()}`, image, isWorn: false }),
			delete_cape: null,
			get_own_skins: () => ({ limit: window.__previewSkinLimit ?? 20, skins: window.__previewOwnSkins ?? [] }),
			wear_own_skin: ({ id }) => new Promise((resolve, reject) => setTimeout(() => {
				if (window.__previewSkinError) return reject({ code: window.__previewSkinError });
				const { hash, model, image } = window.__previewOwnSkins.find(skin => skin.id === id);
				window.__previewWorn?.(hash, model, image);
				resolve(null);
			}, 1000)),
			add_skin: ({ image, model }) => {
				const id = `own-${Date.now()}`;
				const skin = { id, hash: id, textureId: null, model, image };
				window.__previewOwnSkins = [skin, ...window.__previewOwnSkins ?? []];
				return skin;
			},
			change_skin_arms: ({ id, model }) => {
				if (window.__previewSkinError) throw { code: window.__previewSkinError };
				window.__previewOwnSkins = window.__previewOwnSkins.map(skin => skin.id === id ? { ...skin, model } : skin);
				return null;
			},
			delete_skin: ({ id }) => {
				window.__previewOwnSkins = window.__previewOwnSkins.filter(skin => skin.id !== id);
				return null;
			},
			wear_skin: ({ id, model }) => new Promise((resolve, reject) => setTimeout(() => {
				if (window.__previewSkinError) return reject({ code: window.__previewSkinError });
				window.__previewWorn?.(id, model);
				resolve(null);
			}, 1500)),
			get_instances: () => window.__previewInstances ?? INSTANCES,
			create_instance: ({ instance, cover }) => {
				window.__previewCover = cover;
				return { ...instance, id: "new", hasCover: cover !== null, createdAt: 100, lastPlayedAt: null, playedSeconds: 0 }
			},
			update_instance: ({ id, instance, cover }) => {
				window.__previewCover = cover;
				window.__previewInstances = (window.__previewInstances ?? INSTANCES).map(known => known.id === id ? { ...known, ...instance, hasCover: cover !== null } : known);
				return window.__previewInstances.find(known => known.id === id);
			},
			delete_instance: ({ id }) => {
				window.__previewInstances = (window.__previewInstances ?? INSTANCES).filter(known => known.id !== id);
				return null;
			},
			get_game_activities: {},
			play_game: null,
			stop_game: null,
			open_game_logs: null,
			get_instance_cover: () => window.__previewCover ?? null,
			get_minecraft_versions: ["26.4.1", "26.4", "26.3.1", "26.3", "26.2", "26.1.2", "1.21.11", "1.21.4", "1.21.1", "1.20.1", "1.16.5", "1.12.2", "1.8.9"],
			get_loader_versions: ({ loader, minecraftVersion }) => loader === "forge" && minecraftVersion === "26.4.1"
				? { versions: [], recommended: null, nearest: "26.4" }
				: { versions: ["0.21.0-beta.1", "0.20.1", "0.20.0", "0.19.4"], recommended: "0.20.1", nearest: null },
			get_game_items: ["apple", "beacon", "bookshelf", "cake", "clock", "diamond_sword", "grass_block", "oak_sapling", "tnt"].map(id => ({ id, name: id })),
			get_item_icons: ({ items }) => items.map(() => null),
			save_item_icons: null,
			get_game_assets: ({ names }) => names.map(() => null),
			get_role_icons: Object.fromEntries([["moderator", "%233B9DFF"], ["administrator", "%23F0414A"], ["owner", "%23FFB72E"]].map(([role, color]) => [
				role, `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect x="2" y="2" width="12" height="12" fill="${color}"/></svg>`
			])),
			get_friends: () => window.__previewFriends ?? {
				isHidden: false,
				friends: [["1", "Notch_fan", "microsoft", "moderator"], ["2", "Kateryna", "pufferly", "administrator"], ["3", "SixteenLettersXX", "microsoft", "owner"], ["10", "Steve_2012", "microsoft", "user"]].map(([id, name, account, role]) => ({ id, name, account, role, skinUrl: null, isOnline: id !== "3" })),
				incoming: [{ id: "4", name: "RedstoneFox", account: "pufferly", skinUrl: null }, { id: "5", name: "Alex_2010", account: "microsoft", skinUrl: null }],
				sent: [{ id: "6", name: "BlockMaster", account: "pufferly", skinUrl: null }],
				blocked: [{ id: "7", name: "Griefer666", account: "microsoft", skinUrl: null }]
			},
			find_players: ({ name }) => name === "Twins" ? [
				{ id: "8", name, account: "microsoft", skinUrl: null, relation: "none" },
				{ id: "9", name, account: "pufferly", skinUrl: null, relation: "friend" }
			] : [],
			change_friends: null,
			hide_presence: null,
			get_unread_news: ["update-1-0-0", "new-year", "works", "catalog"],
			read_news: ["works", "catalog"],
			wait_microsoft_sign_in: null,
			finish_microsoft_sign_in: { name: "Notch_fan", email: "notch.fan@outlook.com", skinUrl: null },
			sign_up_with_microsoft: null,
			cancel_microsoft_sign_in: null,
			get_language: "ru",
			get_settings: {
				settings: { isRamAuto: true, ramMb: 4096, windowWidth: 1280, windowHeight: 720, isFullscreen: false, afterLaunch: "minimize", isDiscordStatusEnabled: true },
				mostRamMb: 16384,
				gameFolder: "C:\\Users\\Player\\AppData\\Roaming\\net.pufferly.launcher"
			},
			save_settings: null,
			get_cache_size: 760217600,
			clear_cache: null,
			find_update: null,
			restart_to_update: null,
			set_language: null,
			get_live_state: { status: "online", topics: { maintenance: { isOn: false }, online: 1248 } }
		}
	},
	init: [KEEP_NOTES_EDITABLE, `window.__previewCurseForge = ${JSON.stringify(CURSEFORGE_PACKS)}`],
	locale: "ru-RU",
	annotate: { keepOpen: true, mentions: { include: ["src/**/*.{ts,tsx}"] } },
	macros: {
		starting: showStage("starting", 0),
		checking: showStage("updates-checking", 85),
		downloading: showStage("updates-downloading", 45, null, { done: 8.6 * 1024 * 1024, total: 18 * 1024 * 1024 }),
		installing: showStage("updates-installing", 100),
		updateFailed: showStage("updates-downloading", 0, "update-failed"),
		opening: showStage("opening", 100),
		noConnection: showStage("server-connecting", 60, "no-connection"),
		serverUnavailable: showStage("server-connecting", 60, "server-unavailable"),
		signInEnded: [`js:__webviewPreview.emit("account:state", { isKnown: true, profile: null, ended: { code: "unauthorized" } })`, "wait:600"],
		signedIn: [`js:__webviewPreview.emit("account:state", { isKnown: true, profile: { id: "1", nickname: "Builder42", minecraftName: null }, ended: null })`, "wait:600"],
		gamePreparing: showGame({ kind: "preparing" }),
		gameDownloading: showGame({ kind: "downloading", done: 214 * 1024 * 1024, total: 612 * 1024 * 1024 }),
		gameRunning: showGame({ kind: "running" }),
		gameStopping: showGame({ kind: "stopping" }),
		gameNoConnection: showGame({ kind: "failed", code: "no-connection" }),
		gameCrashed: showGame({ kind: "failed", code: "crashed" }),
		liveOnline: showLive("online"),
		winterHoliday: showHoliday("winter", [holidayOf("winter")]),
		waterHoliday: showHoliday("water", [holidayOf("winter", { surface: "water", water: "#F2A03D", deep: "#A8431A", edge: "#E8C39A", cap: null }, [{ place: "boat", image: "/api/v1/holidays/images/preview" }])]),
		noHoliday: showHoliday("none", []),
		liveMaintenance: showLive("online", maintenanceOf(TONIGHT, "Обновляем сервер. Скоро всё заработает.")),
		liveMaintenanceLong: showLive("online", maintenanceOf("2027-01-02T10:00:00.000Z", "Переносим сервер на новое место. ".repeat(9).trim())),
		liveNoConnection: showLive("no-connection"),
		liveServerUnavailable: showLive("server-unavailable"),
		fractionalButtons: [`print:${BUTTONS_OFF_PIXEL_GRID}`],
		wrappedButtons: [`print:${WRAPPED_BUTTONS}`]
	},
	size: "1200x700",
	out: ".tmp/webview-preview",
	baseline: ".tmp/webview-preview-baseline"
}