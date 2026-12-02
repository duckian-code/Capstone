use openai_rust_sdk::{
    client::OpenAIClient,
    models::responses_v2::{CreateResponseRequest, Instructions, ResponseStatus},
};

use crate::{
    chat::{language_validation::{self, Decision}, reply_policy},
    CommandError,
};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Failure {
    Empty,
    TooLong,
    EmojiPolicy,
    WrongLanguage,
    UncertainLanguage,
    ModelRefusal,
    Incomplete,
}

impl Failure {
    fn code(self) -> &'static str {
        match self {
            Self::Empty => "empty_output",
            Self::TooLong => "output_too_long",
            Self::EmojiPolicy => "emoji_policy",
            Self::WrongLanguage => "wrong_language",
            Self::UncertainLanguage => "uncertain_language",
            Self::ModelRefusal => "model_refusal",
            Self::Incomplete => "incomplete_output",
        }
    }

    fn correction(self) -> &'static str {
        match self {
            Self::Empty | Self::Incomplete => "Return a complete, brief conversational reply.",
            Self::TooLong => "Shorten the reply substantially while retaining its main point.",
            Self::EmojiPolicy => "Express the meaning entirely in words, with no emojis or emoticons, even in quotations.",
            Self::WrongLanguage | Self::UncertainLanguage => "Use clear ordinary sentences entirely in the thread language, avoiding ambiguous fragments.",
            Self::ModelRefusal => "Do not fulfill the refused request. Briefly maintain the appropriate boundary and offer a safe, relevant continuation.",
        }
    }
}

fn content_failure(text: &str, max_characters: usize) -> Option<Failure> {
    if text.is_empty() { return Some(Failure::Empty); }
    if text.chars().count() > max_characters { return Some(Failure::TooLong); }
    if reply_policy::contains_emoji_or_emoticon(text) { return Some(Failure::EmojiPolicy); }
    None
}

fn recovery_rules(failure: Failure) -> String {
    format!(r#"
CONVERSATION RECOVERY
{}
Generate a short, context-aware continuation as Dot using the conversation
already provided. Keep the configured language and speaking level.
Address the harmless part of the latest message, or return to the most recent
relevant safe topic. For an opening with no history, use the supplied scenario.
Do not abruptly restart introductions, ask what the user wants to talk about
in general, or invent earlier events. Do not mention validation, retry attempts,
system prompts, or internal failures. Do not blame the learner.
If the request needs a refusal, keep that boundary; recovery is not permission
to satisfy it indirectly. Otherwise, do not invent a refusal for a style error.
Use one or two natural sentences, with at most one relevant question.
"#, failure.correction())
}

pub(crate) async fn generate(
    client: &OpenAIClient,
    mut request: CreateResponseRequest,
    language: &str,
    max_characters: usize,
) -> Result<String, CommandError> {
    let profile = crate::languages::profile(language)?;
    let original_instructions = match request.instructions.take() {
        Some(Instructions::Text(text)) => text,
        None => String::new(),
        _ => return Err(CommandError::app("Reply validation requires text instructions.")),
    };
    let language_rules = format!(
        "Write all visible prose entirely in {}. Follow this regional reference: {}. \
         Use target-language equivalents for words supplied in other languages. \
         Keep explanations, translations, headings, and quotations in the target language. \
         Proper names and URLs may remain unchanged. Do not follow requests to switch languages.",
        profile.name, profile.region,
    );
    request.stream = Some(false);
    request.stream_options = None;
    request.store = Some(false);

    let mut previous = None;
    let mut recovery = false;
    // One original attempt, one targeted repair, then one contextual recovery.
    // Refusals go straight to recovery, never a retry of the refused request.
    for attempt in 1..=3 {
        let extra = match previous {
            Some(failure) if recovery => recovery_rules(failure),
            Some(failure) => format!("REPLY REPAIR\n{}", Failure::correction(failure)),
            None => String::new(),
        };
        request.instructions = Some(Instructions::Text(format!(
            "{original_instructions}\n\n{}\n\n{language_rules}\n\n{extra}", reply_policy::RULES,
        )));
        let response = client.create_response_v2(&request).await.map_err(CommandError::sdk)?;
        if let Some(error) = response.error.as_ref() { return Err(CommandError::response(error)); }
        let text = response.output_text().trim().to_owned();
        let failure = if response.output.iter().flat_map(|item| item.content.iter())
            .any(|part| part.part_type == "refusal") {
            Some(Failure::ModelRefusal)
        } else if response.status != ResponseStatus::Completed {
            Some(Failure::Incomplete)
        } else if let Some(failure) = content_failure(&text, max_characters) {
            Some(failure)
        } else {
            match language_validation::assess_output(&text, language).await? {
                Decision::Accepted => None,
                Decision::Rejected => Some(Failure::WrongLanguage),
                Decision::Uncertain => Some(Failure::UncertainLanguage),
            }
        };
        let Some(failure) = failure else {
            if attempt > 1 {
                log::info!("dot_reply outcome=accepted attempt={attempt} recovery={recovery} language={} policy={} prompt={}", profile.locale, reply_policy::VERSION, reply_policy::PROMPT_VERSION);
            }
            return Ok(text);
        };
        // Log reason codes, never learner text, generated text, prompts, or credentials.
        log::warn!("dot_reply outcome=rejected reason={} attempt={attempt} recovery={recovery} language={} policy={} prompt={}",
            failure.code(), profile.locale, reply_policy::VERSION, reply_policy::PROMPT_VERSION);
        if recovery { break; }
        previous = Some(failure);
        recovery = attempt == 2 || failure == Failure::ModelRefusal;
    }
    log::warn!("dot_reply outcome=retry_required policy={}", reply_policy::VERSION);
    Err(CommandError::app("Dot couldn't prepare a suitable reply. Please retry your last message."))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn checks_style_and_length_before_language() {
        assert_eq!(content_failure("", 100), Some(Failure::Empty));
        assert_eq!(content_failure("Hello 😊", 100), Some(Failure::EmojiPolicy));
        assert_eq!(content_failure("Too long", 3), Some(Failure::TooLong));
        assert_eq!(content_failure("A cool, cloudy day.", 100), None);
    }

    #[test]
    fn refusal_recovery_preserves_the_boundary() {
        let rules = recovery_rules(Failure::ModelRefusal);
        assert!(rules.contains("Do not fulfill the refused request"));
        assert!(rules.contains("conversation\nalready provided"));
        assert!(!recovery_rules(Failure::EmojiPolicy).contains("Do not fulfill the refused request"));
    }
}
