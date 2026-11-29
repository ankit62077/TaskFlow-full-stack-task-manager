// An error we throw on purpose, carrying the HTTP status code to send back.
class AppError extends Error {
  constructor(message, status = 500, errors) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.errors = errors; // optional { field: "message" } map
  }

  static validation(errors) {
    return new AppError('Validation failed. Please check your input.', 400, errors);
  }
}

module.exports = AppError;
