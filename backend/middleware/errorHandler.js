export function notFound(req, _res, next) {
  const error = new Error(`Not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  console.error(error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: error.keyPattern?.email
        ? 'Email is already registered'
        : 'A record with a conflicting value already exists',
    });
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: _req.baseUrl === '/api/donations'
        ? 'Donation data is invalid'
        : 'Request data is invalid',
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Request body must contain valid JSON',
    });
  }

  const status = error.status || 500;
  const message =
    status < 500 ? error.message : 'Internal server error';

  res.status(status).json({
    success: false,
    message,
  });
}
