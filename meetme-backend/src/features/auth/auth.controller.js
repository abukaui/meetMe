import catchAsync from '../../utils/catchAsync.js'
import authService from './auth.service.js'

const register = catchAsync(async (req, res, next) => {
  const { full_name, email, username, password, role } = req.body
  const result = await authService.register({
    full_name, email, username, password, role
  })
  res.status(201).json({ data: result })
})

const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body
  const result = await authService.login({ email, password })
  res.status(200).json({ data: result })
})

export default { register, login }
