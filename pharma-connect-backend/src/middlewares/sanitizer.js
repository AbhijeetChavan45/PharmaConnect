const xss = require('xss');

/**
 * Custom sanitizer for Express 5.x
 * Handles NoSQL Injection (Mongo) and XSS
 */
const sanitizer = (req, res, next) => {
  const sanitize = (obj) => {
    if (obj instanceof Object) {
      for (const key in obj) {
        // 1. NoSQL Injection Prevention (Mongo Sanitize)
        if (key.startsWith('$')) {
          delete obj[key];
          continue;
        }

        if (typeof obj[key] === 'string') {
          // 2. XSS Prevention
          obj[key] = xss(obj[key]);
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
          sanitize(obj[key]);
        }
      }
    }
  };

  if (req.body) sanitize(req.body);
  if (req.params) sanitize(req.params);
  
  // In Express 5, req.query is a getter. 
  // We sanitize the object it returns IN-PLACE.
  if (req.query) sanitize(req.query);

  next();
};

module.exports = sanitizer;
