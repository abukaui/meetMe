import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

const extractAuthPayload = (response) => {
  const payload = response?.data?.data
  if (!payload?.token || !payload?.user) {
    throw new Error('Unexpected server response')
  }
  return payload
}

export const loginUser = async ({ email, password }) => {
  const response = await apiClient.post(ENDPOINTS.AUTH.LOGIN, {
    email,
    password,
  })
  return extractAuthPayload(response)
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
  return extractAuthPayload(response)
}

export const fetchCurrentUser = async (config = {}) => {
  const response = await apiClient.get(ENDPOINTS.USERS.ME, config)
  const user = response?.data?.data?.user
  if (!user) {
    throw new Error('Unexpected server response')
  }
  return user
}

export default {
  loginUser,
  registerUser,
  fetchCurrentUser,
}
