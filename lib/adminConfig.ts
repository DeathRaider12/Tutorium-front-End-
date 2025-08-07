interface AdminAccount {
  email: string
  displayName: string
  role: "admin"
}

// Hardcoded admin accounts for development/testing
const ADMIN_ACCOUNTS: AdminAccount[] = [
  {
    email: "admin@tutorium.edu",
    displayName: "System Administrator",
    role: "admin"
  },
  {
    email: "superadmin@tutorium.edu", 
    displayName: "Super Administrator",
    role: "admin"
  }
]

// Shared admin password (in production, use proper authentication)
export const ADMIN_PASSWORD = "TutoriumAdmin2024!"

export function isAdminEmail(email: string): boolean {
  return ADMIN_ACCOUNTS.some(admin => admin.email.toLowerCase() === email.toLowerCase())
}

export function getAdminAccountInfo(email: string): AdminAccount | null {
  return ADMIN_ACCOUNTS.find(admin => admin.email.toLowerCase() === email.toLowerCase()) || null
}

export function validateAdminCredentials(email: string, password: string): boolean {
  return isAdminEmail(email) && password === ADMIN_PASSWORD
}

// Function to check if user has admin privileges
export function hasAdminPrivileges(userRole: string, email: string): boolean {
  return userRole === "admin" || isAdminEmail(email)
}
