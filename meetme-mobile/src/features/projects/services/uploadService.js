import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const uploadVideo = async (localUri) => {
  if (!localUri) {
    throw new Error('No video selected to upload.')
  }

  const sigResponse = await apiClient.post(ENDPOINTS.UPLOADS.SIGNATURE, {
    resourceType: 'video',
  })

  const sigData = sigResponse?.data?.data
  if (
    !sigData?.signature ||
    !sigData?.timestamp ||
    !sigData?.folder ||
    !sigData?.apiKey ||
    !sigData?.uploadUrl
  ) {
    throw new Error('Failed to get a valid upload signature from the server.')
  }

  const formData = new FormData()
  formData.append('file', {
    uri: localUri,
    type: 'video/mp4',
    name: 'demo.mp4',
  })
  formData.append('api_key', String(sigData.apiKey))
  formData.append('timestamp', String(sigData.timestamp))
  formData.append('folder', sigData.folder)
  formData.append('signature', sigData.signature)

  // Use fetch instead of apiClient so the Authorization header is not sent to Cloudinary
  // and fetch can automatically set the multipart/form-data boundary.
  const uploadResponse = await fetch(sigData.uploadUrl, {
    method: 'POST',
    body: formData,
  })

  const result = await uploadResponse.json().catch(() => null)
  if (!uploadResponse.ok || !result?.secure_url) {
    const cloudMessage = result?.error?.message
    throw new Error(cloudMessage || 'Video upload failed. Please try again.')
  }

  return result.secure_url
}

export default {
  uploadVideo,
}
