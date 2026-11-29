const AppError = require('../utils/AppError');

// Rejects malformed ids (e.g. /tasks/abc) with a clean 404 instead of a Mongoose CastError.
module.exports = (param = 'id') => (req, res, next) => {
  if (!/^[0-9a-fA-F]{24}$/.test(req.params[param])) {
    return next(new AppError('Task not found.', 404));
  }
  next();
};
