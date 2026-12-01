export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const apiMessage = error?.response?.data?.error?.message
  if (apiMessage) {
    return apiMessage
  }

  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.'
  }

  if (error?.message === 'Network Error' || !error?.response) {
    return 'Unable to reach the server. Make sure the backend is running and EXPO_PUBLIC_API_URL is reachable from your device.'
  }

  return error?.message || fallback
}
