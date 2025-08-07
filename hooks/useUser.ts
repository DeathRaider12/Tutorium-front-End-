"use client"

import { useState, useEffect } from "react"
import { doc, onSnapshot } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "./useAuth"

interface UserData {
  email: string
  displayName: string
  role: "admin" | "lecturer" | "student" | "pending"
  emailVerified: boolean
  createdAt: Date
  lastLoginAt: Date
  points: number
  level: number
  achievements: string[]
  studyGroups: string[]
  certificates: string[]
  isHardcodedAdmin?: boolean
}

export const useUser = () => {
  const { firebaseUser, loading: authLoading } = useAuth()
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading) return

    if (!firebaseUser) {
      setUserData(null)
      setLoading(false)
      setError(null)
      return
    }

    const userRef = doc(db, "users", firebaseUser.uid)
    
    const unsubscribe = onSnapshot(
      userRef,
      (doc) => {
        if (doc.exists()) {
          const data = doc.data()
          setUserData({
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
            lastLoginAt: data.lastLoginAt?.toDate() || new Date(),
          } as UserData)
        } else {
          setUserData(null)
        }
        setLoading(false)
        setError(null)
      },
      (error) => {
        console.error("Error fetching user data:", error)
        setError("Failed to fetch user data")
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [firebaseUser, authLoading])

  return { userData, loading, error }
}
