// Express 4 does not catch errors from async functions by itself.
// This wrapper forwards any rejected promise to the error-handling middleware.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
