import AppError from '../utils/AppError.js'

const requireRole = (role) => {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return next(new AppError(
        'You do not have permission to perform this action',
        403
      ))
    }
    next()
  }
}

export default requireRole
