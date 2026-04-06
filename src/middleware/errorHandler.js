export default (err, req, res, _next) => {
    const isDev = process.env.NODE_ENV === 'development';
  
    console.error(
      `[ERROR] ${new Date().toISOString()} ${req.method} ${req.path}`,
      err.message
    );
  
    const status = err.statusCode ?? err.status ?? 500;
    const message = isDev ? err.message : 'Something went wrong';
  
    if (req.accepts('html')) {
      return res.status(status).render('error', { status, message });
    }
  
    res.status(status).json({
      error: message,
      ...(isDev && { stack: err.stack }),
    });
  };