import { PROJECT_CATEGORIES } from '../constants/api'

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const validateLoginForm = ({ email, password }) => {
  const errors = {}
  const trimmedEmail = (email || '').trim()

  if (!trimmedEmail) {
    errors.email = 'Email is required'
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address'
  }

  if (!password) {
    errors.password = 'Password is required'
  }

  return errors
}

export const validateRegisterForm = ({
  fullName,
  username,
  email,
  password,
  confirmPassword,
  role,
}) => {
  const errors = {}
  const trimmedFullName = (fullName || '').trim()
  const trimmedUsername = (username || '').trim()
  const trimmedEmail = (email || '').trim()

  if (!trimmedFullName) {
    errors.fullName = 'Full name is required'
  } else if (trimmedFullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters'
  }

  if (!trimmedUsername) {
    errors.username = 'Username is required'
  } else if (trimmedUsername.length < 3) {
    errors.username = 'Username must be at least 3 characters'
  } else if (/\s/.test(trimmedUsername)) {
    errors.username = 'Username cannot contain spaces'
  }

  if (!trimmedEmail) {
    errors.email = 'Email is required'
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address'
  }

  if (!password) {
    errors.password = 'Password is required'
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirm your password'
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match'
  }

  if (!role) {
    errors.role = 'Please select a role'
  }

  return errors
}

export const validateCreateProjectForm = ({
  title,
  description,
  category,
  videoUri,
}) => {
  const errors = {}
  const trimmedTitle = (title || '').trim()
  const trimmedDescription = (description || '').trim()

  if (!trimmedTitle) {
    errors.title = 'Project title is required'
  }

  if (!trimmedDescription) {
    errors.description = 'Project description is required'
  }

  if (!category || !PROJECT_CATEGORIES.includes(category)) {
    errors.category = 'Please choose a valid category'
  }

  if (!videoUri) {
    errors.video = 'Please pick a demo video'
  }

  return errors
}
