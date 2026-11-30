const SENSITIVE_KEYWORDS = [
  "password",
  "token",
  "secret",
  "private_key",
  "authorization",
  "cookie",
  "encryption_key",
];

const sanitize = (data) => {
  if (!data || typeof data !== "object") return data;
  if (Array.isArray(data)) return data.map(sanitize);

  const cleaned = {};
  for (const [key, value] of Object.entries(data)) {
    const isSensitive = SENSITIVE_KEYWORDS.some((kw) =>
      key.toLowerCase().includes(kw)
    );

    if (isSensitive) {
      cleaned[key] = "[REDACTED]";
    } else if (typeof value === "object" && value !== null) {
      cleaned[key] = sanitize(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

const formatLog = (level, message, meta) => {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
  };
  if (meta && Object.keys(meta).length > 0) {
    entry.meta = sanitize(meta);
  }
  return JSON.stringify(entry);
};

export const logger = {
  info: (message, meta) => console.log(formatLog("info", message, meta)),
  warn: (message, meta) => console.warn(formatLog("warn", message, meta)),
  error: (message, meta) => console.error(formatLog("error", message, meta)),
  debug: (message, meta) => {
    if (process.env.NODE_ENV !== "production") {
      console.debug(formatLog("debug", message, meta));
    }
  },
};
