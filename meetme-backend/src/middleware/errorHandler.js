const errorHandler = (err, req, res, next) => {
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message
      }
    })
  }

  console.error(err)
  return res.status(500).json({
    error: {
      message: 'Something went wrong'
    }
  })
}

module.exports = errorHandler
