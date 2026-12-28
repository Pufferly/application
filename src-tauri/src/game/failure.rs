use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Failure {
    NoConnection,
    DownloadFailed,
    VersionUnavailable,
    JavaUnavailable,
    LoaderFailed,
    PackBroken,
    MicrosoftSignIn,
    MinecraftNotOwned,
    NotSaved,
    NotStarted,
    Crashed
}

impl From<reqwest::Error> for Failure {
    fn from(error: reqwest::Error) -> Self {
        if error.is_status() || error.is_decode() { Self::DownloadFailed } else { Self::NoConnection }
    }
}

impl From<std::io::Error> for Failure {
    fn from(_: std::io::Error) -> Self {
        Self::NotSaved
    }
}