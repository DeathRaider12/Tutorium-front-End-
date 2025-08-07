"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/hooks/useAuth"
import { sendEmailVerification, reload } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Mail, CheckCircle, Clock, RefreshCw, ArrowLeft } from 'lucide-react'
import Link from "next/link"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"

export default function VerifyEmailPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [sending, setSending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [lastSent, setLastSent] = useState<Date | null>(null)
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    // If user is already verified, redirect to dashboard
    if (user?.emailVerified) {
      router.push("/dashboard")
      return
    }

    // If no user, redirect to login
    if (!loading && !user) {
      router.push("/login")
      return
    }
  }, [user, loading, router])

  useEffect(() => {
    // Countdown timer for resend button
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  const handleSendVerification = async () => {
    if (!user || sending) return

    try {
      setSending(true)
      await sendEmailVerification(user)
      setLastSent(new Date())
      setCountdown(60) // 60 second cooldown
      toast.success("Verification email sent! Check your inbox.")
    } catch (error: any) {
      console.error("Error sending verification email:", error)
      if (error.code === "auth/too-many-requests") {
        toast.error("Too many requests. Please wait before trying again.")
        setCountdown(120) // 2 minute cooldown for rate limiting
      } else {
        toast.error("Failed to send verification email. Please try again.")
      }
    } finally {
      setSending(false)
    }
  }

  const handleCheckVerification = async () => {
    if (!user || checking) return

    try {
      setChecking(true)
      await reload(user)
      
      // Force a refresh of the auth state
      if (user.emailVerified) {
        toast.success("Email verified successfully!")
        router.push("/dashboard")
      } else {
        toast.error("Email not verified yet. Please check your inbox and click the verification link.")
      }
    } catch (error) {
      console.error("Error checking verification status:", error)
      toast.error("Failed to check verification status. Please try again.")
    } finally {
      setChecking(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!user) {
    return null // Will redirect to login
  }

  if (user.emailVerified) {
    return null // Will redirect to dashboard
  }

  const canResend = countdown === 0

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <Mail className="mx-auto h-12 w-12 text-blue-600" />
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Verify your email
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            We sent a verification link to <strong>{user.email}</strong>
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-500" />
              Email Verification Required
            </CardTitle>
            <CardDescription>
              Please check your email and click the verification link to activate your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <Mail className="h-4 w-4" />
              <AlertDescription>
                <strong>Check your spam folder</strong> if you don't see the email in your inbox.
                The verification link will expire in 24 hours.
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <Button
                onClick={handleSendVerification}
                disabled={sending || !canResend}
                className="w-full"
                variant={canResend ? "default" : "outline"}
              >
                {sending ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : canResend ? (
                  <>
                    <Mail className="h-4 w-4 mr-2" />
                    Resend Verification Email
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4 mr-2" />
                    Resend in {countdown}s
                  </>
                )}
              </Button>

              <Button
                onClick={handleCheckVerification}
                disabled={checking}
                variant="outline"
                className="w-full"
              >
                {checking ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    I've Verified My Email
                  </>
                )}
              </Button>
            </div>

            {lastSent && (
              <div className="text-sm text-gray-600 text-center">
                Last sent: {lastSent.toLocaleTimeString()}
              </div>
            )}

            <div className="text-center">
              <Link href="/dashboard" className="inline-flex items-center text-sm text-blue-600 hover:text-blue-500">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Dashboard
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-sm text-gray-600">
            Need help?{" "}
            <Link href="/contact" className="font-medium text-blue-600 hover:text-blue-500">
              Contact Support
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
