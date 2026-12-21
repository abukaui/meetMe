export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const apiMessage = error?.response?.data?.error?.message
  if (apiMessage) {
    return apiMessage
  }

  const status = error?.response?.status
  if (status === 502 || status === 503 || status === 504) {
    return `Server is temporarily unavailable (HTTP ${status}). It may be waking up — please wait a few seconds and try again.`
  }

  if (status >= 400) {
    return `Request failed (HTTP ${status}). Please try again.`
  }

  if (
    error?.code === 'ECONNABORTED' ||
    error?.code === 'ETIMEDOUT' ||
    error?.name === 'AbortError'
  ) {
    return 'Request timed out. Please check your connection and try again.'
  }

  if (error?.isAxiosError && !error?.response) {
    const code = error?.code ? ` [${error.code}]` : ''
    return `Unable to reach the server${code}. Please check your internet connection and verify the backend URL is reachable.`
  }

  if (error?.message === 'Network Error' || error?.message === 'Network request failed') {
    return 'Network request failed. Please check your internet connection and try again.'
  }

  return error?.message || fallback
}
