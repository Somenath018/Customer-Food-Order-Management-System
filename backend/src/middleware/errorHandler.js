export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Not Found - Endpoint [${req.method}] ${req.originalUrl} does not exist.`
  });
};

export const globalErrorHandler = (err, req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    console.error('💥 Server Error:', err);
  }
  const statusCode = res.statusCode >= 400 ? res.statusCode : (err.status || 500);
  res.status(statusCode).json({
    success: false,
    message: isProd && statusCode >= 500 ? 'Internal Server Error' : (err.message || 'Internal Server Error')
  });
};
