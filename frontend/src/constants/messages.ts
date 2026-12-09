export const ERROR_MESSAGES = {
  auth: {
    googleCredentialMissing: "Google did not return a credential.",
    googleSignInFailed: "Google sign in failed. Please try again.",
    loginFailed: "Login failed. Please try again.",
    emailNotVerified: "Your email address isn’t verified yet. Resend the verification email to continue.",
    resendVerificationFailed: "Unable to resend verification email.",
    signupFailed: "Signup failed. Please try again.",
    verificationFailed: "Email verification failed. Please request a new link.",
  },
  links: {
    createFailed: "Unable to create your link. Please try again.",
    loadFailed: "Your links could not be loaded. Please sign in again.",
    updateFailed: "That link could not be updated. Please try again.",
  },
  qr: {
    generateFailed: "Could not generate a QR code. Please try again.",
    imageLoadFailed: "Unable to load the QR code image",
    prepareFailed: "Unable to prepare the branded QR code",
  },
} as const;

export const STATUS_MESSAGES = {
  verificationMissingToken: "This verification link is missing its token.",
  verifyingEmail: "Verifying your email…",
} as const;
