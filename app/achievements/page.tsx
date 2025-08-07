"use client"

import { useState, useEffect } from "react"
import { collection, query, onSnapshot, doc, updateDoc, arrayUnion, where, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/hooks/useAuth"
import AuthGuard from "@/components/AuthGuard"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Trophy, Star, Award, Target, BookOpen, MessageSquare, Users, Clock, CheckCircle, Lock, Zap, Crown, Medal, Gift } from 'lucide-react'
import toast from "react-hot-toast"

interface Achievement {
  id: string
  title: string
  description: string
  category: "learning" | "community" | "milestone" | "special"
  type: "progress" | "milestone" | "streak" | "collection"
  rarity: "common" | "rare" | "epic" | "legendary"
  icon: string
  points: number
  requirements: {
    type: string
    target: number
    current?: number
  }
  unlockedBy: string[]
  createdAt: Date
  isActive: boolean
}

interface UserProgress {
  questionsAsked: number
  questionsAnswered: number
  lessonsWatched: number
  studyGroupsJoined: number
  streakDays: number
  totalPoints: number
  level: number
  achievements: string[]
  certificates: string[]
}

const ACHIEVEMENT_CATEGORIES = [
  { id: "all", label: "All", icon: Trophy },
  { id: "learning", label: "Learning", icon: BookOpen },
  { id: "community", label: "Community", icon: Users },
  { id: "milestone", label: "Milestones", icon: Target },
  { id: "special", label: "Special", icon: Crown }
]

const RARITY_CONFIG = {
  common: { color: "bg-gray-100 text-gray-800", icon: Medal },
  rare: { color: "bg-blue-100 text-blue-800", icon: Star },
  epic: { color: "bg-purple-100 text-purple-800", icon: Award },
  legendary: { color: "bg-yellow-100 text-yellow-800", icon: Crown }
}

// Sample achievements data
const SAMPLE_ACHIEVEMENTS: Omit<Achievement, 'id' | 'createdAt' | 'unlockedBy'>[] = [
  {
    title: "First Steps",
    description: "Ask your first question",
    category: "learning",
    type: "milestone",
    rarity: "common",
    icon: "❓",
    points: 10,
    requirements: { type: "questionsAsked", target: 1 },
    isActive: true
  },
  {
    title: "Curious Mind",
    description: "Ask 10 questions",
    category: "learning", 
    type: "progress",
    rarity: "common",
    icon: "🤔",
    points: 50,
    requirements: { type: "questionsAsked", target: 10 },
    isActive: true
  },
  {
    title: "Helper",
    description: "Answer 5 questions",
    category: "community",
    type: "progress", 
    rarity: "rare",
    icon: "🤝",
    points: 75,
    requirements: { type: "questionsAnswered", target: 5 },
    isActive: true
  },
  {
    title: "Knowledge Seeker",
    description: "Watch 20 lessons",
    category: "learning",
    type: "progress",
    rarity: "rare", 
    icon: "📚",
    points: 100,
    requirements: { type: "lessonsWatched", target: 20 },
    isActive: true
  },
  {
    title: "Social Learner",
    description: "Join 3 study groups",
    category: "community",
    type: "progress",
    rarity: "epic",
    icon: "👥",
    points: 150,
    requirements: { type: "studyGroupsJoined", target: 3 },
    isActive: true
  },
  {
    title: "Dedicated Student",
    description: "Maintain a 7-day learning streak",
    category: "milestone",
    type: "streak",
    rarity: "epic",
    icon: "🔥",
    points: 200,
    requirements: { type: "streakDays", target: 7 },
    isActive: true
  },
  {
    title: "Scholar",
    description: "Reach level 10",
    category: "milestone", 
    type: "milestone",
    rarity: "legendary",
    icon: "🎓",
    points: 500,
    requirements: { type: "level", target: 10 },
    isActive: true
  },
  {
    title: "Point Master",
    description: "Earn 1000 points",
    category: "milestone",
    type: "milestone", 
    rarity: "legendary",
    icon: "💎",
    points: 300,
    requirements: { type: "totalPoints", target: 1000 },
    isActive: true
  }
]

export default function AchievementsPage() {
  const { user } = useAuth()
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [userProgress, setUserProgress] = useState<UserProgress>({
    questionsAsked: 0,
    questionsAnswered: 0,
    lessonsWatched: 0,
    studyGroupsJoined: 0,
    streakDays: 0,
    totalPoints: 0,
    level: 1,
    achievements: [],
    certificates: []
  })
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    // Initialize sample achievements if they don't exist
    const initializeAchievements = async () => {
      try {
        // For demo purposes, we'll use the sample data
        const achievementsWithIds = SAMPLE_ACHIEVEMENTS.map((achievement, index) => ({
          ...achievement,
          id: `achievement_${index}`,
          createdAt: new Date(),
          unlockedBy: []
        }))
        setAchievements(achievementsWithIds)
      } catch (error) {
        console.error("Error initializing achievements:", error)
      }
    }

    // Fetch user progress from various collections
    const fetchUserProgress = async () => {
      try {
        // This would normally fetch from multiple collections
        // For demo purposes, we'll simulate some progress
        const simulatedProgress: UserProgress = {
          questionsAsked: Math.floor(Math.random() * 15) + 1,
          questionsAnswered: Math.floor(Math.random() * 8),
          lessonsWatched: Math.floor(Math.random() * 25),
          studyGroupsJoined: Math.floor(Math.random() * 4),
          streakDays: Math.floor(Math.random() * 10),
          totalPoints: Math.floor(Math.random() * 800) + 100,
          level: Math.floor(Math.random() * 8) + 1,
          achievements: [],
          certificates: []
        }
        setUserProgress(simulatedProgress)
      } catch (error) {
        console.error("Error fetching user progress:", error)
      }
    }

    initializeAchievements()
    fetchUserProgress()
    setLoading(false)
  }, [user])

  const checkAndUnlockAchievements = async () => {
    if (!user) return

    const newlyUnlocked: Achievement[] = []

    achievements.forEach(achievement => {
      const isAlreadyUnlocked = userProgress.achievements.includes(achievement.id)
      if (isAlreadyUnlocked) return

      const { type, target } = achievement.requirements
      const currentValue = userProgress[type as keyof UserProgress] as number || 0

      if (currentValue >= target) {
        newlyUnlocked.push(achievement)
      }
    })

    if (newlyUnlocked.length > 0) {
      try {
        // Update user's achievements
        const userRef = doc(db, "users", user.uid)
        const newAchievementIds = newlyUnlocked.map(a => a.id)
        
        await updateDoc(userRef, {
          achievements: arrayUnion(...newAchievementIds),
          totalPoints: userProgress.totalPoints + newlyUnlocked.reduce((sum, a) => sum + a.points, 0)
        })

        // Show notifications
        newlyUnlocked.forEach(achievement => {
          toast.success(`🎉 Achievement Unlocked: ${achievement.title}!`)
        })

        // Update local state
        setUserProgress(prev => ({
          ...prev,
          achievements: [...prev.achievements, ...newAchievementIds],
          totalPoints: prev.totalPoints + newlyUnlocked.reduce((sum, a) => sum + a.points, 0)
        }))
      } catch (error) {
        console.error("Error updating achievements:", error)
      }
    }
  }

  useEffect(() => {
    if (achievements.length > 0 && user) {
      checkAndUnlockAchievements()
    }
  }, [achievements, userProgress.questionsAsked, userProgress.questionsAnswered, userProgress.lessonsWatched])

  const getFilteredAchievements = () => {
    if (selectedCategory === "all") return achievements
    return achievements.filter(achievement => achievement.category === selectedCategory)
  }

  const getAchievementProgress = (achievement: Achievement) => {
    const { type, target } = achievement.requirements
    const current = userProgress[type as keyof UserProgress] as number || 0
    return Math.min((current / target) * 100, 100)
  }

  const isAchievementUnlocked = (achievementId: string) => {
    return userProgress.achievements.includes(achievementId)
  }

  const getUnlockedCount = () => {
    return achievements.filter(a => isAchievementUnlocked(a.id)).length
  }

  const getTotalPoints = () => {
    return achievements
      .filter(a => isAchievementUnlocked(a.id))
      .reduce((sum, a) => sum + a.points, 0)
  }

  const getRarityStats = () => {
    const stats = { common: 0, rare: 0, epic: 0, legendary: 0 }
    achievements
      .filter(a => isAchievementUnlocked(a.id))
      .forEach(a => stats[a.rarity]++)
    return stats
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const filteredAchievements = getFilteredAchievements()
  const unlockedCount = getUnlockedCount()
  const totalPoints = getTotalPoints()
  const rarityStats = getRarityStats()

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                  <Trophy className="h-8 w-8 text-yellow-600" />
                  Achievements
                </h1>
                <p className="text-gray-600 mt-1">Track your learning progress and unlock rewards</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-yellow-600">{totalPoints}</div>
                <div className="text-sm text-gray-600">Total Points</div>
              </div>
            </div>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Achievements</CardTitle>
                <Trophy className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{unlockedCount}/{achievements.length}</div>
                <p className="text-xs text-muted-foreground">
                  {Math.round((unlockedCount / achievements.length) * 100) || 0}% complete
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Current Level</CardTitle>
                <Star className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{userProgress.level}</div>
                <p className="text-xs text-muted-foreground">
                  {userProgress.totalPoints} total points
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Learning Streak</CardTitle>
                <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{userProgress.streakDays}</div>
                <p className="text-xs text-muted-foreground">
                  Days in a row
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Rare Achievements</CardTitle>
                <Crown className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{rarityStats.epic + rarityStats.legendary}</div>
                <p className="text-xs text-muted-foreground">
                  Epic & Legendary
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Progress Overview */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Your Progress</CardTitle>
              <CardDescription>Track your learning journey across different activities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Questions Asked</span>
                      <span>{userProgress.questionsAsked}</span>
                    </div>
                    <Progress value={(userProgress.questionsAsked / 20) * 100} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Questions Answered</span>
                      <span>{userProgress.questionsAnswered}</span>
                    </div>
                    <Progress value={(userProgress.questionsAnswered / 15) * 100} className="h-2" />
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Lessons Watched</span>
                      <span>{userProgress.lessonsWatched}</span>
                    </div>
                    <Progress value={(userProgress.lessonsWatched / 30) * 100} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Study Groups Joined</span>
                      <span>{userProgress.studyGroupsJoined}</span>
                    </div>
                    <Progress value={(userProgress.studyGroupsJoined / 5) * 100} className="h-2" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Achievements */}
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              {ACHIEVEMENT_CATEGORIES.map(category => (
                <TabsTrigger key={category.id} value={category.id} className="flex items-center gap-2">
                  <category.icon className="h-4 w-4" />
                  {category.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={selectedCategory}>
              {filteredAchievements.length === 0 ? (
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center py-12">
                      <Trophy className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No achievements in this category</h3>
                      <p className="text-gray-600">Keep learning to unlock new achievements!</p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredAchievements.map((achievement) => {
                    const isUnlocked = isAchievementUnlocked(achievement.id)
                    const progress = getAchievementProgress(achievement)
                    const rarityConfig = RARITY_CONFIG[achievement.rarity]
                    const current = userProgress[achievement.requirements.type as keyof UserProgress] as number || 0

                    return (
                      <Card key={achievement.id} className={`relative overflow-hidden ${isUnlocked ? 'ring-2 ring-yellow-400' : ''}`}>
                        {isUnlocked && (
                          <div className="absolute top-2 right-2">
                            <CheckCircle className="h-6 w-6 text-green-500" />
                          </div>
                        )}
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`text-2xl p-2 rounded-lg ${isUnlocked ? 'bg-yellow-100' : 'bg-gray-100'}`}>
                                {isUnlocked ? achievement.icon : <Lock className="h-6 w-6 text-gray-400" />}
                              </div>
                              <div>
                                <CardTitle className={`text-lg ${!isUnlocked ? 'text-gray-500' : ''}`}>
                                  {achievement.title}
                                </CardTitle>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge className={rarityConfig.color}>
                                    <rarityConfig.icon className="h-3 w-3 mr-1" />
                                    {achievement.rarity}
                                  </Badge>
                                  <Badge variant="outline">
                                    {achievement.points} pts
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </div>
                          <CardDescription className={!isUnlocked ? 'text-gray-400' : ''}>
                            {achievement.description}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span>Progress</span>
                                <span>
                                  {Math.min(current, achievement.requirements.target)}/{achievement.requirements.target}
                                </span>
                              </div>
                              <Progress value={progress} className="h-2" />
                            </div>
                            {isUnlocked && (
                              <Alert>
                                <Gift className="h-4 w-4" />
                                <AlertDescription>
                                  🎉 Achievement unlocked! You earned {achievement.points} points.
                                </AlertDescription>
                              </Alert>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AuthGuard>
  )
}
