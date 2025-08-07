"use client"

import { useState } from "react"
import { signInWithEmailAndPassword, signInWithPopup, createUserWithEmailAndPassword } from "firebase/auth"
import { doc, setDoc, getDoc } from "firebase/firestore"
import { auth, db, googleProvider } from "@/lib/firebase"
import { isAdminEmail, getAdminAccountInfo, ADMIN_PASSWORD } from "@/lib/adminConfig"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Eye, EyeOff, Mail, Lock, Shield, Chrome } from 'lucide-react'
import Link from "next/link"
import toast from "react-hot-toast"

export default function LoginPage() {
  const router = useRouter()
  const { firebaseUser } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isAdminMode, setIsAdminMode] = useState(false)

  // Check if email is admin email and switch to admin mode
  const handleEmailChange = (value: string) => {
    setEmail(value)
    setIsAdminMode(isAdminEmail(value))
    if (isAdminEmail(value)) {
      setPassword(ADMIN_PASSWORD)
    } else {
      setPassword("")
    }
  }

  const handleAdminLogin = async (email: string, password: string) => {
    const adminInfo = getAdminAccountInfo(email)
    if (!adminInfo || password !== ADMIN_PASSWORD) {
      throw new Error("Invalid admin credentials")
    }

    try {
      // Try to sign in first
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      return userCredential
    } catch (error: any) {
      if (error.code === "auth/user-not-found" || error.code === "auth/invalid-credential") {
        // Create admin account if it doesn't exist
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password)
          
          // Create admin user document
          await setDoc(doc(db, "users", userCredential.user.uid), {
            email: email,
            displayName: adminInfo.displayName,
            role: "admin",
            isHardcodedAdmin: true,
            emailVerified: true,
            createdAt: new Date(),
            lastLoginAt: new Date(),
            points: 0,
            level: 1,
            achievements: [],
            studyGroups: [],
            certificates: []
          })

          return userCredential
        } catch (createError) {
          console.error("Error creating admin account:", createError)
          throw new Error("Failed to create admin account")
        }
      }
      throw error
    }
  }

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error("Please fill in all fields")
      return
    }

    setIsLoading(true)
    try {
      let userCredential

      if (isAdminMode) {
        userCredential = await handleAdminLogin(email, password)
        toast.success("Admin login successful!")
      } else {
        userCredential = await signInWithEmailAndPassword(auth, email, password)
        toast.success("Login successful!")
      }

      // Update last login time
      if (userCredential.user) {
        const userRef = doc(db, "users", userCredential.user.uid)
        await setDoc(userRef, { lastLoginAt: new Date() }, { merge: true })
      }

      router.push("/dashboard")
    } catch (error: any) {
      console.error("Login error:", error)
      
      let errorMessage = "Login failed. Please try again."
      
      switch (error.code) {
        case "auth/user-not-found":
          errorMessage = "No account found with this email address."
          break
        case "auth/wrong-password":
        case "auth/invalid-credential":
          errorMessage = "Invalid email or password."
          break
        case "auth/too-many-requests":
          errorMessage = "Too many failed attempts. Please try again later."
          break
        case "auth/user-disabled":
          errorMessage = "This account has been disabled."
          break
        default:
          errorMessage = error.message || "Login failed. Please try again."
      }
      
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true)
    try {
      // Configure the provider to work with any domain
      googleProvider.setCustomParameters({
        prompt: 'select_account'
      })

      const result = await signInWithPopup(auth, googleProvider)
      const user = result.user

      // Check if user document exists
      const userRef = doc(db, "users", user.uid)
      const userDoc = await getDoc(userRef)

      if (!userDoc.exists()) {
        // Create new user document
        await setDoc(userRef, {
          email: user.email,
          displayName: user.displayName,
          role: "pending",
          emailVerified: user.emailVerified,
          createdAt: new Date(),
          lastLoginAt: new Date(),
          points: 0,
          level: 1,
          achievements: [],
          studyGroups: [],
          certificates: []
        })
      } else {
        // Update last login time
        await setDoc(userRef, { lastLoginAt: new Date() }, { merge: true })
      }

      toast.success("Google login successful!")
      router.push("/dashboard")
    } catch (error: any) {
      console.error("Google login error:", error)
      
      let errorMessage = "Google login failed. Please try again."
      
      // Handle specific Firebase Auth errors
      switch (error.code) {
        case "auth/unauthorized-domain":
          errorMessage = "This domain is not authorized for Google sign-in. Please contact support or try email login."
          break
        case "auth/popup-blocked":
          errorMessage = "Popup was blocked. Please allow popups and try again."
          break
        case "auth/popup-closed-by-user":
          errorMessage = "Sign-in was cancelled. Please try again."
          break
        case "auth/network-request-failed":
          errorMessage = "Network error. Please check your connection and try again."
          break
        default:
          errorMessage = error.message || "Google login failed. Please try again."
      }
      
      toast.error(errorMessage)
    } finally {
      setIsGoogleLoading(false)
    }
  }

  // Redirect if already logged in
  if (firebaseUser) {
    router.push("/dashboard")
    return null
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold flex items-center justify-center gap-2">
            {isAdminMode ? (
              <>
                <Shield className="h-6 w-6 text-red-600" />
                Admin Login
              </>
            ) : (
              <>
                <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center">
                  <span className="text-white font-bold text-sm">T</span>
                </div>
                Welcome Back
              </>
            )}
          </CardTitle>
          <CardDescription>
            {isAdminMode 
              ? "Sign in to your administrator account"
              : "Sign in to your Tutorium account"
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isAdminMode && (
            <Alert className="border-red-200 bg-red-50">
              <Shield className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <strong>Administrator Mode</strong><br />
                You are logging in as a system administrator.
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  required
                  disabled={isAdminMode} // Disable password field for admin
                />
                {!isAdminMode && (
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                )}
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Signing in...
                </div>
              ) : (
                <>
                  {isAdminMode ? <Shield className="h-4 w-4 mr-2" /> : <Mail className="h-4 w-4 mr-2" />}
                  Sign In
                </>
              )}
            </Button>
          </form>

          {!isAdminMode && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-gray-500">Or continue with</span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleLogin}
                disabled={isGoogleLoading}
                className="w-full"
              >
                {isGoogleLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                    Signing in...
                  </div>
                ) : (
                  <>
                    <Chrome className="h-4 w-4 mr-2" />
                    Continue with Google
                  </>
                )}
              </Button>

              <div className="text-center space-y-2">
                <Link href="/forgot-password" className="text-sm text-blue-600 hover:underline">
                  Forgot your password?
                </Link>
                <div className="text-sm text-gray-600">
                  Don't have an account?{" "}
                  <Link href="/signup" className="text-blue-600 hover:underline font-medium">
                    Sign up
                  </Link>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
