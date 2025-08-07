import { useEffect, useState } from "react"
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth"
import { doc, getDoc, setDoc } from "firebase/firestore"
import { auth, db } from "@/lib/firebase"
import { isAdminEmail } from "@/lib/adminConfig"

export interface UserData {
uid: string
email: string
displayName: string
role: "student" | "lecturer" | "admin" | "pending"
requestedRole?: "student" | "lecturer"
emailVerified: boolean
createdAt: Date
lastLoginAt: Date
isHardcodedAdmin?: boolean
achievements?: string[]
studyGroups?: string[]
certificates?: string[]
points?: number
level?: number
photoURL?: string
}

export function useAuth() {
const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null)
const [user, setUser] = useState<UserData | null>(null)
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)

useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
    setError(null)
    
    if (!firebaseUser) {
      setFirebaseUser(null)
      setUser(null)
      setLoading(false)
      return
    }

    setFirebaseUser(firebaseUser)

    try {
      const userDocRef = doc(db, "users", firebaseUser.uid)
      const userDoc = await getDoc(userDocRef)

      let userData: UserData

      if (userDoc.exists()) {
        const docData = userDoc.data()
        userData = {
          uid: firebaseUser.uid,
          ...docData,
          emailVerified: firebaseUser.emailVerified,
          photoURL: firebaseUser.photoURL,
          createdAt: docData.createdAt?.toDate() || new Date(),
          lastLoginAt: docData.lastLoginAt?.toDate() || new Date()
        } as UserData
      } else {
        // Create new user document
        const isAdmin = isAdminEmail(firebaseUser.email || "")
        userData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || "",
          displayName: firebaseUser.displayName || "",
          role: isAdmin ? "admin" : "pending",
          emailVerified: firebaseUser.emailVerified,
          createdAt: new Date(),
          lastLoginAt: new Date(),
          isHardcodedAdmin: isAdmin,
          achievements: [],
          studyGroups: [],
          certificates: [],
          points: 0,
          level: 1,
          photoURL: firebaseUser.photoURL
        }

        await setDoc(userDocRef, {
          ...userData,
          createdAt: new Date(),
          lastLoginAt: new Date()
        })
      }

      // Update last login
      await setDoc(userDocRef, { lastLoginAt: new Date() }, { merge: true })

      setUser(userData)
    } catch (error) {
      console.error("Error fetching user data:", error)
      setError("Failed to load user data")
      setUser(null)
    } finally {
      setLoading(false)
    }
  })

  return () => unsubscribe()
}, [])

const isAuthenticated = !!firebaseUser
const isAdmin = user?.role === "admin" || user?.isHardcodedAdmin
const isLecturer = user?.role === "lecturer"
const isStudent = user?.role === "student"
const isPending = user?.role === "pending"

const signOut = async () => {
  try {
    await auth.signOut()
  } catch (error) {
    console.error("Error signing out:", error)
    setError("Failed to sign out")
  }
}

return {
  firebaseUser,
  user,
  loading,
  error,
  isAuthenticated,
  isAdmin,
  isLecturer,
  isStudent,
  isPending,
  signOut
}
}
