use wasm_bindgen::prelude::*;

const NSFW_TERMS: &[&str] = &[
    "nsfw", "18+", "porn", "porno", "hentai", "ecchi", "lewd", "nude",
    "nudes", "bikini", "sexy", "bokep", "jav", "xnxx", "xvideos",
    "rule34", "danbooru", "gelbooru", "nekopoi", "loli", "shota", "waifu", "cecan",
];

#[wasm_bindgen]
pub fn is_nsfw_input(input: &str) -> bool {
    let lower = input.to_lowercase();
    NSFW_TERMS.iter().any(|term| lower.contains(term))
}

#[wasm_bindgen]
pub fn validate_external_url(raw_url: &str) -> bool {
    let Ok(parsed) = url::Url::parse(raw_url.trim()) else {
        return false;
    };
    if !matches!(parsed.scheme(), "http" | "https") {
        return false;
    }
    let Some(host) = parsed.host_str() else {
        return false;
    };
    let h = host.to_lowercase();
    if h == "localhost"
        || h == "127.0.0.1"
        || h == "::1"
        || h == "0.0.0.0"
        || h == "169.254.169.254"
        || h.ends_with(".local")
        || h.ends_with(".internal")
        || h.starts_with("10.")
        || h.starts_with("192.168.")
    {
        return false;
    }
    true
}

#[wasm_bindgen]
pub fn contains_dangerous_pattern(input: &str) -> bool {
    let lower = input.to_lowercase();
    ["rm -rf", "/etc/passwd", "hosts.yml", ".env", "$(", "`"]
        .iter()
        .any(|pat| lower.contains(pat))
}
