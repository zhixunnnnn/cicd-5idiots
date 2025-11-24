/**
 * Application-wide constants
 */

const APP_CONSTANTS = {
  VALIDATION: {
    MAX_FILE_SIZE: 2 * 1024 * 1024, // 2MB
    MIN_PASSWORD_LENGTH: 8,
  },
  MESSAGES: {
    FILE_SIZE_ERROR: "File size must be less than 2MB",
    PASSWORD_REQUIRED: "Please fill in all password fields",
    PASSWORD_MISMATCH: "New passwords do not match",
    PASSWORD_TOO_SHORT: "Password must be at least 8 characters",
    PASSWORD_UPDATED: "Password updated successfully",
    PROFILE_SAVED: "Profile updated successfully",
    PROFILE_RESET: "Profile reset to default values",
    EXPORT_PREPARING: "Preparing your data export...",
    EXPORT_READY: "Data export ready. Check your email.",
    DELETE_CONFIRM:
      "Are you sure you want to delete your account? This action cannot be undone.",
    DELETE_FINAL:
      "This will permanently delete all your data. Type 'DELETE' to confirm.",
    DELETE_PROCESSING: "Account deletion requested. Processing...",
  },
};
