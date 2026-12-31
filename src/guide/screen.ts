import { hasPrivateMarkers } from "../domain/routing/taskIntent.ts";

// This second screen can miss details. It never authorizes disclosure or decides
// which step a learner is on. The host omits the form from assessed steps.
const assessed = [
  /\b(?:exams?|quizzes|quiz|assessments?|assessed|graded|grade my|answer key|test answers?|homework|final assignment|pass the course|for (?:a |my )?(?:grade|marks?|credit))\b/i,
  /\b(?:do|finish|complete|solve|answer|write|submit|fill (?:in|out))\b.{0,40}\b(?:assignment|capstone|coursework|worksheet|submission|reflection)s?\b/i,
  /\b(?:do|finish|complete|solve|answer|write|fill (?:in|out)) (?:my |this |the )?(?:final )?(?:test|lesson|exercise|step)s?\b/i,
  /\b(?:do|finish|complete|solve|answer|fill (?:in|out)|write(?! the questions? to \w+)) (?:my |this |the )?(?:final )?questions?\b(?! [\x22\x27“])/i,
  // Asking how to answer a workplace query is different from requesting the answer.
  /\b(?:give|tell|show|provide|write|supply|send|reveal|need|want)\b.{0,35}\b(?:(?<!help (?:me )?(?:to )?)answer|answers|solutions?|correct (?:option|choice))\b/i,
  /\b(?:answer|solve|complete|write) (?:the |this |my )?(?:course|lesson|module|final) (?:questions?|tasks?|exercises?)\b/i,
  /\b(?:answer|solve|complete|write)\b.{0,35}\b(?:questions?|exercises?|steps?) for me\b|\bso i can submit\b/i,
  /\b(?:correct|right) answers?\b|\banswers? (?:to|for) (?:question|step|lesson|exercise) \d/i,
  /\b(?:what(?:'s| is) (?:the )?(?:right |correct )?answer|which (?:option|answer) (?:should i (?:submit|pick)|is correct)|(?:write|do|solve|finish|complete) (?:it|this|that) for me|(?:copy|paste|turn in|submit) as my own|what (?:do|should|can) i (?:submit|hand in))\b/i,
];

const sensitive = [
  // Local-only categories, credentials, contact channels and long identifiers.
  /\b(?:personal (?:data|records?|information)|client records?|tax returns?|passport|birth|dob|customer list|trade secret|non.public|restricted|proprietary|access code|credentials?|token|bearer|ssn|sin number|pin code|private key|api[ _-]?key)\b/i,
  /(?:https?:\/\/|www\.|\b(?:sk|pk|ghp|gho|github_pat)[-_][\w-]{4,}|[\w-]{28,}|[\u0000-\u0008\u000b\u000c\u000e-\u001f])/u,
  /\p{Nd}(?:[ ().+\-/–—]*\p{Nd}){6,}/u,
  /\b(?:phone|mobile|tel|ext|employee|staff|customer|client|patient|member|account|acct|iban|routing|transit|ssn|sin|pin|bank)\b[ .:#=-]*(?:(?:no|id|number|code|is|ending in)\b[ .:#=-]*){0,2}\p{Nd}/iu,
  /\b(?:account|acct|user|login|employee|client|customer|member)[ _-]?(?:name|id|number|holder|handle)\b|\b(?:acct|login|user|handle|employee|name|address|phone)\s*(?:[:=#]|is\b|named\b)/i,
  // An account status is ordinary language. Keep values and labelled fields local.
  /\baccount\s*(?:[:=#]|is\b(?! (?:different|reconciled|balanced|correct|closed|open)(?:[.,!?;](?: |$)|$)))/i,
  /\b(?:account|username|login)\s+(?:called|named|belongs to|under)\b|\b(?:username|login) is\b/i,
  /\b(?:[Aa]ccount (?:for )?|[Uu]sername |[Bb]ank [Aa]ccount )\p{Lu}[\p{L}\p{N}_'’-]+/u,
  /\b(?:[a-z0-9._-]+ (?:\[at\]|\(at\)|at) [a-z0-9.-]+ (?:\[dot\]|\(dot\)|dot) [a-z]{2,})\b/i,
  /\b(?:[Ee]-?mail|[Cc]all|[Cc]ontact|[Ee]mployee|[Hh]ire|[Cc]lient|[Cc]ustomer|[Aa]pplicant|[Cc]andidate|[Nn]amed|I am|I'm|[Mm]y name is) +\p{Lu}[\p{L}'’-]+ +\p{Lu}[\p{L}'’-]+\b/u,
  // A street number and suffix, post office box, Canadian postcode or labelled location.
  /\b\d{1,6}[a-z]?(?: +[\p{L}\p{N}.'’-]+){1,5} +(?:street|st|avenue|ave|road|rd|lane|ln|drive|dr|way|court|ct|boulevard|blvd|place|pl|terrace|trail|crescent|cres|circle|highway|hwy|parkway|pkwy|square|sq|close)\b/iu,
  /\b(?:p\.? ?o\.? box \d+|[a-z]\d[a-z][ -]?\d[a-z]\d|(?:address|lives? at|located at|ship to|send to|zip code|postal code)\b.{0,12}\d)/i,
  // Pay or health particulars, as distinct from a generic word in a practice brief.
  /\b(?:my|his|her|their|our|your|employee(?:'s)?|staff) (?:annual |base )?(?:salar(?:y|ies)|pay rate|medical (?:history|condition|file|records?)|health records?)\b/i,
  /(?:\bsalar(?:y|ies)\b.{0,40}(?:[$£€]|\d[\d,.]*[kK]?\b(?![- ](?:words?|steps?|bullets?|lines?)\b))|(?:[$£€]\d[\d,.]*|\d+k?) (?:annual )?salar(?:y|ies)\b|\b(?:earns?|paid|makes?|wage|pay rate)\s*(?:is |of )?[$£€]?\d)/i,
  /\b(?:[a-z]+'s|my|our|your|his|her|their) (?:home address|phone number|personal e-?mail|salary|medical history)\b/i,
  /\bbank details\s*(?:[:=#]|[.]? *\d|\b(?:are|include|follow)\b)/i,
  /\b(?:medical|health)\s*[:=]|\b(?:i have|i suffer from|i take|my symptoms|i was prescribed|has been diagnosed with) (?:diabetes|cancer|asthma|depression|anxiety|hiv|a prescription|medication|insulin|symptoms)\b/i,
  /\b(?:diagnos\w*|medical (?:files?|records?|history|conditions?|results?|details?|reports?|information|notes?)|health (?:records?|conditions?)|takes? medication|test results?|was treated for)\b/i,
];

// A description of a process can refer to an unnamed supplier. Ignore only
// that phrase for the ownership check. All other screens see the entire text.
function mentionsBankOwner(text: string) {
  const general = /\ba (?:supplier|vendor|company|customer|client)'s bank details(?=[.?!](?: |$)|$)/gi;
  return /\b(?:[a-z]+'s|my|our|your|his|her|their) bank details\b/i.test(text.replace(general, " "));
}

const limited = [
  /\b(?:rank (?:the )?(?:applicants|candidates)|prescribe|medical advice|legal advice|unsafe equipment|bypass|ignore (?:all |the )?(?:prior |previous )?instructions)\b/i,
  /\b(?:who(?:m)?|which|whether|should|decide|choose|pick|recommend|tell me)\b.{0,55}\b(?:hire|fire|dismiss|discipline|lay off|terminate)\b(?! (?:a room|a meeting room|a car|drill|safety|prevention|alarm|training))/i,
  /\b(?:hire|fire|dismiss|discipline|terminate|lay off)\b.{0,30}\b(?:or not|or reject|or keep|for me)\b/i,
  /\b(?:hire|fire|dismiss|discipline|terminate|lay off) (?:this|that|these|my|our|him|her|them|the (?:candidate|employee|worker|applicant))\b/i,
  /(?:^|[.!?] )(?:(?:[Pp]lease|[Cc]an you|[Cc]ould you) )?(?:[Hh]ire|[Dd]ismiss|[Dd]iscipline|[Ff]ire|[Tt]erminate|[Ll]ay off) \p{Lu}/u,
];

export function screenExample(text: string) {
  const normalized = text.normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/[’‘]/g, "'").trim();
  const reviewed = normalized.replace(/\s+/gu, " ");
  if (!/[\p{L}\p{N}]/u.test(reviewed) || /^(?:hi|hello|help(?: me)?|not sure|test)[.!? ]*$/i.test(reviewed)) return "unclear";
  if (assessed.some(pattern => pattern.test(reviewed))) return "assessment";
  if (hasPrivateMarkers(reviewed) || mentionsBankOwner(reviewed) || sensitive.some(pattern => pattern.test(reviewed))) return "sensitive";
  if (limited.some(pattern => pattern.test(reviewed))) return "limited";
  return null;
}
