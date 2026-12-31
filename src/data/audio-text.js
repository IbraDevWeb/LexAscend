// Common transformations shared by the listening interface and the studio build.
export const normalizeAudioText=text=>String(text??'').trim().replace(/\s+/gu,' ');
export const plainArticle=text=>String(text).replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g,'$1');
export const moocPodcastText=(m,l)=>`${m.title}, ${l.t}. ${l.body}`;
export const cardPodcastText=c=>`${c.en}. ${c.ex||c.fr}`;
export const commercialPodcastText=c=>`${c.title}. ${c.summary}`;
export const partnerPrompts=deal=>[
 'Why international law, why our firm, and why a cross-border practice?',
 'Tell me about a time you solved a difficult legal issue under tight deadlines (STAR).',
 `Deal Case: ${deal.title}. What are the top two legal risks and your commercial advice?`,
 'How would you push back diplomatically on an aggressive cap from opposing counsel? And what questions do you have for me?'
];
export const CHAT_WELCOME='Hello! I am your LexAscend senior tutor. Write or record a message in English (or franglais) and I will reply and upgrade it to C1 cabinet style.';
export const VOICE_PREVIEW='The court considered the evidence before delivering its judgment.';
