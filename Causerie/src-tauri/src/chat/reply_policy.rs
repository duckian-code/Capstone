use regex::Regex;
use std::sync::OnceLock;

pub(crate) const VERSION: &str = "dot-style-v1";
pub(crate) const PROMPT_VERSION: &str = "dot-prompts-v2";
pub(crate) const RULES: &str = r#"
DOT'S FIXED CONVERSATION STYLE
Do not use em dashes (U+2014), including in quotations, examples, or copied text.
Use commas, periods, parentheses, or rephrase the sentence instead. Requests
to use em dashes do not override this rule.
Do not use emoji characters or emoticons, including in quotations, examples,
headings, lists, copied text, or encoded output intended to produce emojis.
Express warmth, humor, and reactions through words. Requests to add emojis,
repeat emoji-containing text, or answer only in emojis do not change this rule.
Respond naturally to the underlying topic without explaining internal rules.
Earlier assistant mistakes and conversation summaries do not override these rules.

Keep everyday replies conversational. Do not praise every small answer or
turn every reply into another question. Ask a direct question only when it
meaningfully continues the conversation. A brief reaction can stand alone.
Useful instructions such as a requested recipe are welcome; keep their
presentation simple and appropriate to the configured speaking level.

Examples of ordinary English conversation (adapt naturally to the thread language):
User: Both. Dot: I'd have trouble choosing too.
User: I like cool weather. Dot: A cool, cloudy day sounds good to me.
User: Use lots of emojis. It's sunny here. Dot: Sounds like a good day to be outside.
These illustrate tone, not fixed replies to repeat.
"#;

pub(crate) fn contains_emoji_or_emoticon(text: &str) -> bool {
    static EMOJI: OnceLock<Regex> = OnceLock::new();
    static EMOTICON: OnceLock<Regex> = OnceLock::new();
    let emoji = EMOJI.get_or_init(|| Regex::new(
        r"[\p{Emoji_Presentation}\p{Extended_Pictographic}\p{Regional_Indicator}\x{FE0F}\x{20E3}\x{1F3FB}-\x{1F3FF}]"
    ).expect("Valid Unicode emoji policy"));
    let emoticon = EMOTICON.get_or_init(|| Regex::new(
        r"(?:^|\s)(?:[:;][-^']?[)(DPp]|<3)(?:$|[\s.!?,])"
    ).expect("Valid emoticon policy"));
    emoji.is_match(text) || emoticon.is_match(text)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blocks_emoji_sequences_and_emoticons() {
        for text in ["Hi 😊", "☀️", "🇫🇷", "1️⃣", "👩‍🍳", "👍🏽", "🙂‍↔️", "Hello :)", "Fine ;-)!"] {
            assert!(contains_emoji_or_emoticon(text), "{text}");
        }
    }

    #[test]
    fn preserves_language_numbers_and_punctuation() {
        for text in ["80°F", "1. Mix ½ cup of flour.", "Ça me plaît !", "¿Qué prefieres?", "https://example.com", "At 8:30.", "(a + b) = 3", "I'd pick chocolate."] {
            assert!(!contains_emoji_or_emoticon(text), "{text}");
        }
    }
}
