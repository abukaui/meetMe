import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const loginUser = async ({ email, password }) => {
  const response = await apiClient.post(ENDPOINTS.AUTH.LOGIN, {
    email,
    password,
  })
  return response.data.data
}

export const registerUser = async ({
  fullName,
  username,
  email,
  password,
  role,
}) => {
  const response = await apiClient.post(ENDPOINTS.AUTH.REGISTER, {
    full_name: fullName,
    username,
    email,
    password,
    role,
  })
  return response.data.data
}

export const fetchCurrentUser = async () => {
  const response = await apiClient.get(ENDPOINTS.USERS.ME)
  return response.data.data.user
}

export default {
  loginUser,
  registerUser,
  fetchCurrentUser,
}
