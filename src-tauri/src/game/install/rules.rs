use serde::Deserialize;
use std::collections::HashMap;

pub const OS: &str = if cfg!(windows) {
    "windows"
} else if cfg!(target_os = "macos") {
    "osx"
} else {
    "linux"
};

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(rename_all = "lowercase")]
enum Action {
    Allow,
    Disallow
}

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct System {
    name: Option<String>,
    arch: Option<String>,
    version: Option<String>,
    version_range: Option<serde_json::Value>
}

impl System {
    fn is(&self, os: &str) -> bool {
        self.name.as_deref().is_none_or(|name| name == os)
            && self.arch.as_deref().is_none_or(|arch| arch == std::env::consts::ARCH)
            && self.version.is_none()
            && self.version_range.is_none()
    }
}

#[derive(Clone, Debug, Deserialize)]
pub struct Rule {
    action: Action,
    #[serde(default)]
    os: System,
    #[serde(default)]
    features: HashMap<String, bool>
}

pub fn allow(rules: &[Rule], os: &str, features: &[&str]) -> bool {
    let fits = |rule: &&Rule| rule.os.is(os) && rule.features.iter().all(|(name, is_on)| features.contains(&name.as_str()) == *is_on);
    rules.is_empty() || rules.iter().rfind(fits).is_some_and(|rule| rule.action == Action::Allow)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn rules(value: serde_json::Value) -> Vec<Rule> {
        serde_json::from_value(value).unwrap()
    }

    #[test]
    fn the_last_fitting_rule_decides() {
        let not_mac = rules(json!([{ "action": "allow" }, { "action": "disallow", "os": { "name": "osx" } }]));
        assert!(allow(&not_mac, "windows", &[]) && !allow(&not_mac, "osx", &[]));
        let only_mac = rules(json!([{ "action": "allow", "os": { "name": "osx" } }]));
        assert!(allow(&only_mac, "osx", &[]) && !allow(&only_mac, "linux", &[]));
        assert!(allow(&[], "linux", &[]));
    }

    #[test]
    fn a_rule_for_one_old_system_does_not_touch_others() {
        let old_mac = rules(json!([{ "action": "allow" }, { "action": "disallow", "os": { "name": "osx", "version": "^10\\.5\\.\\d$" } }]));
        assert!(allow(&old_mac, "osx", &[]));
    }

    #[test]
    fn features_turn_arguments_on() {
        let sized = rules(json!([{ "action": "allow", "features": { "has_custom_resolution": true } }]));
        assert!(allow(&sized, "windows", &["has_custom_resolution"]) && !allow(&sized, "windows", &[]));
    }
}