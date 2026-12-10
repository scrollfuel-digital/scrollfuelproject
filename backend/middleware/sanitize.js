// Express 5-safe MongoDB injection and input sanitizer

const stripUnsafeKeys = (value) => {
  if (Array.isArray(value)) {
    return value.map(stripUnsafeKeys);
  }
  if (value && typeof value === "object" && value.constructor === Object) {
    const cleaned = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      cleaned[key] = stripUnsafeKeys(val);
    }
    return cleaned;
  }
  if (typeof value === "string") {
    // Remove null bytes
    return value.replace(/\0/g, "");
  }
  return value;
};

export const sanitizeRequest = (req, _res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = stripUnsafeKeys(req.body);
  }
  if (req.params && typeof req.params === "object") {
    for (const key of Object.keys(req.params)) {
      if (typeof req.params[key] === "string") {
        req.params[key] = req.params[key].replace(/\0/g, "");
      }
    }
  }
  if (req.query && typeof req.query === "object") {
    for (const key of Object.keys(req.query)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete req.query[key];
      } else {
        req.query[key] = stripUnsafeKeys(req.query[key]);
      }
    }
  }
  next();
};
