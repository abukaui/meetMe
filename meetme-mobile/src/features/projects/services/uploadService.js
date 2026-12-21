import { Platform } from 'react-native'
import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

const UPLOAD_TIMEOUT_MS = 120000

const MIME_EXTENSIONS = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/3gpp': '3gp',
  'video/x-matroska': 'mkv',
  'video/mpeg': 'mpeg',
}

const getFileDetails = (videoInput) => {
  if (typeof videoInput === 'string') {
    return { uri: videoInput, type: 'video/mp4', name: 'demo.mp4' }
  }

  const uri = videoInput?.uri
  const type = videoInput?.mimeType || 'video/mp4'
  const ext = MIME_EXTENSIONS[type.toLowerCase()] || 'mp4'
  const rawName = (videoInput?.fileName || `demo.${ext}`).split('?')[0].split('#')[0].trim()
  const baseName = rawName || `demo.${ext}`
  const hasExtension = /\.[a-z0-9]+$/i.test(baseName)
  const name = hasExtension ? baseName : `${baseName}.${ext}`

  return { uri, type, name }
}

const parseJsonSafe = (text) => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const uploadWithXHR = (uploadUrl, formData, onProgress) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', uploadUrl)
    xhr.timeout = UPLOAD_TIMEOUT_MS

    if (typeof onProgress === 'function' && xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event?.lengthComputable && event.total > 0) {
          const percent = Math.min(100, Math.round((event.loaded / event.total) * 100))
          onProgress(`Uploading demo video... ${percent}%`)
        }
      }
    }

    xhr.onload = () => {
      const result = parseJsonSafe(xhr.responseText)
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        result,
      })
    }

    xhr.onerror = () => {
      reject(
        new Error(
          'Failed to upload video to Cloudinary. Check your internet connection and try again.'
        )
      )
    }

    xhr.ontimeout = () => {
      reject(
        new Error(
          'Video upload timed out. Please try again on a faster connection or pick a smaller clip.'
        )
      )
    }

    xhr.onabort = () => {
      reject(new Error('Video upload was cancelled. Please try again.'))
    }

    // Do NOT set Content-Type or Authorization headers here:
    // native NetworkingModule sets multipart/form-data boundary automatically
    // and Cloudinary must not receive the backend Bearer token.
    xhr.send(formData)
  })

const uploadOnWeb = async (uploadUrl, file, sigData) => {
  const localRes = await fetch(file.uri)
  const blob = await localRes.blob()

  const formData = new FormData()
  formData.append('file', blob, file.name)
  formData.append('api_key', String(sigData.apiKey))
  formData.append('timestamp', String(sigData.timestamp))
  formData.append('folder', sigData.folder)
  formData.append('signature', sigData.signature)

  const response = await fetch(uploadUrl, {
    method: 'POST',
    body: formData,
  })
  const result = await response.json().catch(() => null)
  return { ok: response.ok, status: response.status, result }
}

export const uploadVideo = async (videoInput, onProgress) => {
  const file = getFileDetails(videoInput)
  if (!file.uri) {
    throw new Error('No video selected to upload.')
  }

  if (typeof onProgress === 'function') {
    onProgress('Getting upload signature...')
  }

  let sigResponse
  try {
    sigResponse = await apiClient.post(ENDPOINTS.UPLOADS.SIGNATURE, {
      resourceType: 'video',
    })
  } catch (error) {
    if (error && typeof error === 'object') {
      error.step = 'Getting upload signature'
    }
    throw error
  }

  const sigData = sigResponse?.data?.data
  if (
    !sigData?.signature ||
    !sigData?.timestamp ||
    !sigData?.folder ||
    !sigData?.apiKey ||
    !sigData?.uploadUrl
  ) {
    const err = new Error('Failed to get a valid upload signature from the server.')
    err.step = 'Getting upload signature'
    throw err
  }

  if (typeof onProgress === 'function') {
    onProgress('Uploading demo video...')
  }

  let uploadOutcome
  try {
    if (Platform.OS === 'web') {
      uploadOutcome = await uploadOnWeb(sigData.uploadUrl, file, sigData)
    } else {
      // Expo SDK 58 replaces global fetch with expo/fetch, which rejects RN { uri, type, name }
      // FormData parts ("Unsupported FormDataPart implementation"). XMLHttpRequest streams native
      // content:// and file:// URIs directly without loading the whole video into JS memory.
      const formData = new FormData()
      formData.append('file', {
        uri: file.uri,
        type: file.type,
        name: file.name,
      })
      formData.append('api_key', String(sigData.apiKey))
      formData.append('timestamp', String(sigData.timestamp))
      formData.append('folder', sigData.folder)
      formData.append('signature', sigData.signature)

      uploadOutcome = await uploadWithXHR(sigData.uploadUrl, formData, onProgress)
    }
  } catch (uploadErr) {
    const err = new Error(
      uploadErr?.message ||
        'Failed to upload video to Cloudinary. Check your internet connection and try again.'
    )
    err.step = 'Uploading video'
    throw err
  }

  if (!uploadOutcome.ok || !uploadOutcome.result?.secure_url) {
    const cloudMessage = uploadOutcome.result?.error?.message
    const err = new Error(
      cloudMessage || `Video upload failed (HTTP ${uploadOutcome.status}). Please try again.`
    )
    err.step = 'Uploading video'
    throw err
  }

  return uploadOutcome.result.secure_url
}

export default {
  uploadVideo,
}
