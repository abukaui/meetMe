const catchAsync = require('../../utils/catchAsync')
const authService = require('./auth.service')

const register = catchAsync(async (req, res, next) => {
  const { full_name, email, username, password, role } = req.body
  const result = await authService.register({
    full_name,
    email,
    username,
    password,
    role
  })

  res.status(201).json({
    data: {
      user: result.user,
      token: result.token
    }
  })
})

const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body
  const result = await authService.login({ email, password })

  res.status(200).json({
    data: {
      user: result.user,
      token: result.token
    }
  })
})

module.exports = {
  register,
  login
}
