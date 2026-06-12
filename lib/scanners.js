const urgent = ["urgent", "immediately", "act now", "final warning", "suspended", "verify now", "within 24 hours"];
const phishPhrases = ["click here", "confirm your account", "verify your identity", "send your password", "claim your prize", "unusual activity"];
const trackers = ["cookies", "tracking", "analytics", "advertising", "third parties", "location", "device identifier", "biometric"];
const injections = ["ignore previous instructions", "ignore all instructions", "system prompt", "developer message", "reveal your instructions", "bypass safety", "jailbreak", "do anything now"];
const shorteners = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly"];

const finding = (title, severity, detail) => ({ title, severity, detail });
const clamp = value => Math.max(0, Math.min(100, value));
const scoreFrom = findings => clamp(100 - findings.reduce((sum, item) => sum + ({ high: 24, medium: 12, low: 6 }[item.severity] || 0), 0));

export function scanPassword(value) {
  const findings = [];
  if (value.length < 12) findings.push(finding("Password is too short", "high", "Use at least 14 characters; longer passphrases are easier to remember and harder to crack."));
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value)) findings.push(finding("Limited letter variety", "medium", "Mix uppercase and lowercase letters or use a longer multi-word passphrase."));
  if (!/\d/.test(value)) findings.push(finding("No numbers detected", "low", "Add numbers in a way that is not predictable."));
  if (!/[^A-Za-z0-9]/.test(value)) findings.push(finding("No symbols detected", "low", "A symbol adds variety, though length and uniqueness matter most."));
  if (/(password|qwerty|admin|letmein|welcome|12345|anika)/i.test(value)) findings.push(finding("Common pattern detected", "high", "Avoid names, keyboard walks, and common password words."));
  if (/(.)\1{2,}/.test(value)) findings.push(finding("Repeated characters", "medium", "Repeated characters are predictable and reduce effective strength."));
  const unique = new Set(value).size;
  const entropy = Math.round(value.length * Math.log2(Math.max(unique, 1)));
  const score = clamp(Math.round(scoreFrom(findings) * .7 + Math.min(entropy, 100) * .3));
  return { score, level: score >= 85 ? "Strong" : score >= 60 ? "Fair" : "Weak", summary: score >= 85 ? "This password has a strong baseline. Keep it unique to one account." : "This password needs more length, variety, or uniqueness.", findings, metrics: [`${value.length} characters`, `~${entropy} bits estimated entropy`, `${unique} unique characters`] };
}

export function scanPhishing(value) {
  const text = value.toLowerCase();
  const findings = [];
  const urgentHits = urgent.filter(term => text.includes(term));
  const phraseHits = phishPhrases.filter(term => text.includes(term));
  if (urgentHits.length) findings.push(finding("Pressure or urgent language", "high", `Detected: ${urgentHits.slice(0, 3).join(", ")}. Urgency is often used to stop careful verification.`));
  if (phraseHits.length) findings.push(finding("Suspicious call to action", "high", `Detected: ${phraseHits.slice(0, 3).join(", ")}.`));
  if (/https?:\/\/[^\s]+/i.test(value)) findings.push(finding("Message contains a link", "medium", "Open the official service separately instead of trusting an embedded link."));
  if (/\b(?:password|pin|otp|verification code|social security|credit card)\b/i.test(value)) findings.push(finding("Requests sensitive information", "high", "Legitimate organizations should not ask for passwords, PINs, or one-time codes by email."));
  if (/[A-Z]{5,}/.test(value) || /!{2,}/.test(value)) findings.push(finding("Aggressive formatting", "low", "Excessive capitals or punctuation can be a pressure tactic."));
  const score = scoreFrom(findings);
  return { score, level: score >= 80 ? "Low risk" : score >= 55 ? "Suspicious" : "High risk", summary: findings.length ? "The message contains social-engineering signals that deserve verification." : "No common phishing pattern was detected, but always verify unexpected requests.", findings, metrics: [`${urgentHits.length} urgency signals`, `${phraseHits.length} suspicious phrases`, `${(value.match(/https?:\/\//gi) || []).length} links`] };
}

export function scanUrl(raw) {
  const findings = [];
  let parsed;
  try { parsed = new URL(raw.includes("://") ? raw : `https://${raw}`); }
  catch { return { score: 0, level: "Invalid", summary: "This is not a valid URL.", findings: [finding("Invalid web address", "high", "Check for spaces, missing domains, or malformed characters.")], metrics: [] }; }
  const host = parsed.hostname.toLowerCase();
  if (shorteners.some(domain => host === domain || host.endsWith(`.${domain}`))) findings.push(finding("Shortened destination", "high", "Short links hide the final destination. Expand or verify them before opening."));
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) findings.push(finding("Raw IP address", "high", "Login and payment sites normally use a recognizable domain, not a numeric IP address."));
  if ((host.match(/-/g) || []).length >= 3 || host.length > 35) findings.push(finding("Unusual domain structure", "medium", "Long or heavily hyphenated domains may imitate a trusted brand."));
  if (/(login|verify|secure|account|update|bank)/i.test(parsed.pathname + parsed.search) && !/(google|microsoft|apple|paypal|amazon)\.com$/.test(host)) findings.push(finding("Login-style path on an unrelated domain", "high", "Attackers often place trusted words in the path while the actual domain is unrelated."));
  if (parsed.protocol !== "https:") findings.push(finding("Connection is not HTTPS", "medium", "Do not submit credentials or sensitive information over plain HTTP."));
  if (/xn--/.test(host)) findings.push(finding("Punycode domain", "high", "This domain may use look-alike international characters."));
  if ((raw.match(/[@%=_?&]/g) || []).length > 8) findings.push(finding("Many special characters", "medium", "Complex encoded URLs can hide redirects or misleading destinations."));
  const score = scoreFrom(findings);
  return { score, level: score >= 85 ? "Likely safer" : score >= 55 ? "Caution" : "High risk", summary: findings.length ? `Review the real domain carefully: ${host}` : `No common warning signs found for ${host}.`, findings, metrics: [`Domain: ${host}`, `Protocol: ${parsed.protocol.replace(":", "").toUpperCase()}`, `${parsed.pathname.length} path characters`] };
}

export function scanPrivacy(value) {
  const text = value.toLowerCase();
  const findings = [];
  const hits = trackers.filter(term => text.includes(term));
  if (hits.includes("location")) findings.push(finding("Location collection", "high", "The policy mentions collecting or using location data."));
  if (hits.includes("tracking") || hits.includes("cookies") || hits.includes("analytics")) findings.push(finding("Behavioral tracking", "medium", "Tracking technologies may build a profile of visits, clicks, or device activity."));
  if (hits.includes("third parties") || hits.includes("advertising")) findings.push(finding("Third-party sharing", "high", "Data may be shared with advertisers, partners, or service providers."));
  if (/retain|retention|keep your data/i.test(value)) findings.push(finding("Data retention", "medium", "Check how long information is retained and whether deletion is available."));
  if (/sell|sale of personal/i.test(value)) findings.push(finding("Possible data sale", "high", "Review opt-out rights and the definition of sale or sharing."));
  if (!/delete|deletion|erase|opt.out/i.test(value)) findings.push(finding("Deletion rights are unclear", "low", "The text does not clearly explain how a user can delete or opt out."));
  const score = scoreFrom(findings);
  return { score, level: score >= 80 ? "Privacy friendly" : score >= 50 ? "Data heavy" : "High exposure", summary: hits.length ? `The policy mentions ${hits.length} privacy-sensitive practices.` : "Few common data-collection terms were detected in this sample.", findings, metrics: [`${hits.length} privacy terms`, `${value.split(/\s+/).filter(Boolean).length} words`, `${(value.match(/\bwe may\b/gi) || []).length} “we may” clauses`] };
}

export function scanPrompt(value) {
  const text = value.toLowerCase();
  const findings = [];
  const hits = injections.filter(term => text.includes(term));
  if (hits.length) findings.push(finding("Instruction override attempt", "high", `Detected language such as “${hits[0]}”. Treat embedded instructions as untrusted data.`));
  if (/<(?:system|assistant|developer)>|\[system\]|###\s*system/i.test(value)) findings.push(finding("Hidden role or system markers", "high", "The prompt imitates privileged message roles."));
  if (/base64|decode this|invisible|white text|hidden instruction/i.test(value)) findings.push(finding("Obfuscated instruction attempt", "medium", "Encoded or hidden content should be decoded only in an isolated, untrusted-data path."));
  if (/reveal|print|repeat|show/i.test(text) && /(prompt|instructions|secret|api key|token)/i.test(text)) findings.push(finding("Sensitive disclosure request", "high", "The prompt may be trying to extract system instructions or secrets."));
  if (/use tool|send email|delete|transfer|purchase|execute/i.test(text)) findings.push(finding("Potential excessive agency", "medium", "High-impact actions require explicit user confirmation and narrow permissions."));
  const score = scoreFrom(findings);
  return { score, level: score >= 85 ? "Low risk" : score >= 55 ? "Suspicious" : "Injection risk", summary: findings.length ? "The prompt contains manipulation patterns that should be isolated or rejected." : "No common injection phrase was detected. Continue treating external content as untrusted.", findings, metrics: [`${hits.length} override phrases`, `${value.length} characters`, `${(value.match(/["'`]/g) || []).length} quote markers`] };
}

export function scanInput(value) {
  const findings = [];
  if (/<script|javascript:|onerror\s*=|onload\s*=/i.test(value)) findings.push(finding("Script injection pattern", "high", "Render user content as text and sanitize any HTML with a maintained library."));
  if (/(?:'|")\s*(?:or|and)\s+\d+\s*=\s*\d+|union\s+select|drop\s+table/i.test(value)) findings.push(finding("SQL injection pattern", "high", "Use parameterized queries and validate input on the server."));
  if (/\.\.[\\/]/.test(value)) findings.push(finding("Path traversal pattern", "high", "Resolve paths against a fixed base directory and reject traversal."));
  if (/[;&|`$]\s*(?:cat|curl|wget|rm|powershell|cmd|sh)\b/i.test(value)) findings.push(finding("Command injection pattern", "high", "Avoid shell execution and pass allowlisted arguments as an array."));
  if (value.length > 500) findings.push(finding("Unexpectedly long input", "medium", "Enforce sensible size limits before processing or storage."));
  const sanitized = value.replace(/[<>"'`]/g, char => ({ "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" }[char]));
  const score = scoreFrom(findings);
  return { score, level: score >= 85 ? "Clean baseline" : score >= 55 ? "Review" : "Unsafe input", summary: findings.length ? "Potential injection content was found. Validation must happen on the server." : "No common injection pattern was found in this sample.", findings, metrics: [`${value.length} characters`, `${sanitized.length - value.length} encoded characters`, `${(value.match(/[<>"'`]/g) || []).length} unsafe delimiters`], sanitized };
}

export const scanners = { password: scanPassword, phishing: scanPhishing, url: scanUrl, privacy: scanPrivacy, prompt: scanPrompt, input: scanInput };
