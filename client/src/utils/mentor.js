export function isMentorGreeting(message) {
  const cleaned = message.toLowerCase().replace(/[^\p{L}\p{N}_\s]/gu, ' ').trim().replace(/\s+/g, ' ');
  return /^(?:hi+|hey+|hello+|namaste|namaskar|good morning|good afternoon|good evening)(?:\s+(?:there|bro|bhai|mentor|pulsementor|sir))?$/.test(cleaned);
}

export function canSendMentorMessage(message, loading, retryUntil, now = Date.now()) {
  return Boolean(message.trim()) && !loading && (retryUntil <= now || isMentorGreeting(message));
}
