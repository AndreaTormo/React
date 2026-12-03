export function notFound(req, res, next) {
  const error = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

export function errorHandler(error, req, res, next) {
  const status = error.code === 11000 ? 409 : Number.isInteger(error.status) ? error.status : 500;
  const message = error.code === 11000 ? "Ya existe una cuenta con ese email." : error.message;
  if (status >= 500) {
    console.error(error);
  }
  res.status(status).json({
    message: status >= 500 ? "Error interno del servidor." : message
  });
}
