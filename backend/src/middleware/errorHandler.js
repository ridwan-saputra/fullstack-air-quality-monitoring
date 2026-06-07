// =========================================
// src/middleware/errorHandler.js
// Global Error Handler Middleware untuk Express
// =========================================

/**
 * Middleware penanganan error global.
 * Dipasang sebagai middleware terakhir di server.js.
 * Mencegah server crash akibat unhandled error.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error('[ERROR]', err.stack || err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
};

export default errorHandler;
