"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Brain, BookOpen, Zap, Target, Trophy, Sparkles, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

interface Flashcard {
  id: number
  question: string
  answer: string
  created_at: string
  isFlipped?: boolean
  mastered?: boolean
}

interface StudyStats {
  totalCards: number
  masteredCards: number
  studyStreak: number
  todayStudied: number
}

export default function AIStudyBuddy() {
  const [mounted, setMounted] = useState(false)
  const [notes, setNotes] = useState("")
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [generatedCards, setGeneratedCards] = useState<Flashcard[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [studyStats, setStudyStats] = useState<StudyStats>({
    totalCards: 0,
    masteredCards: 0,
    studyStreak: 7,
    todayStudied: 12,
  })
  const [activeTab, setActiveTab] = useState("create")
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    setMounted(true)
  }, [])

  const generateFlashcards = async () => {
    if (!notes.trim()) return

    setIsGenerating(true)

    // Simulate AI processing with local fallback
    await new Promise((resolve) => setTimeout(resolve, 1500))

    const sentences = notes.split(/[.!?]+/).filter((s) => s.trim().length > 20)
    const newCards: Flashcard[] = []

    sentences.forEach((sentence, index) => {
      const trimmed = sentence.trim()
      if (trimmed.includes(" is ") || trimmed.includes(" are ")) {
        const parts = trimmed.split(/ is | are /)
        if (parts.length >= 2) {
          newCards.push({
            id: Date.now() + index,
            question: `What ${trimmed.includes(" are ") ? "are" : "is"} ${parts[0].trim()}?`,
            answer: parts.slice(1).join(" ").trim(),
            created_at: new Date().toISOString(),
            isFlipped: false,
            mastered: false,
          })
        }
      } else if (trimmed.length > 30) {
        newCards.push({
          id: Date.now() + index + 1000,
          question: `Explain: ${trimmed.substring(0, 50)}...`,
          answer: trimmed,
          created_at: new Date().toISOString(),
          isFlipped: false,
          mastered: false,
        })
      }
    })

    if (newCards.length === 0) {
      newCards.push({
        id: Date.now(),
        question: "What is the main topic of these notes?",
        answer: notes.substring(0, 200) + (notes.length > 200 ? "..." : ""),
        created_at: new Date().toISOString(),
        isFlipped: false,
        mastered: false,
      })
    }

    setGeneratedCards(newCards.slice(0, 8))
    setIsGenerating(false)
  }

  const saveFlashcards = () => {
    const newCards = [...flashcards, ...generatedCards]
    setFlashcards(newCards)
    setGeneratedCards([])
    setStudyStats((prev) => ({ ...prev, totalCards: newCards.length }))
    setActiveTab("study")
  }

  const flipCard = (id: number, isGenerated = false) => {
    if (isGenerated) {
      setGeneratedCards((prev) => prev.map((card) => (card.id === id ? { ...card, isFlipped: !card.isFlipped } : card)))
    } else {
      setFlashcards((prev) => prev.map((card) => (card.id === id ? { ...card, isFlipped: !card.isFlipped } : card)))
    }
  }

  const markAsMastered = (id: number) => {
    setFlashcards((prev) => prev.map((card) => (card.id === id ? { ...card, mastered: !card.mastered } : card)))
    setStudyStats((prev) => ({
      ...prev,
      masteredCards: flashcards.filter((c) => c.mastered).length + 1,
    }))
  }

  const FlashcardComponent = ({ card, isGenerated = false }: { card: Flashcard; isGenerated?: boolean }) => (
    <Card
      className={`cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg ${
        card.mastered ? "ring-2 ring-orange-500" : ""
      } ${card.isFlipped ? "transform" : ""}`}
      onClick={() => flipCard(card.id, isGenerated)}
    >
      <CardContent className="p-4 min-h-[120px] flex flex-col justify-between">
        <div className="text-sm font-medium">{card.isFlipped ? card.answer : card.question}</div>
        {!isGenerated && (
          <div className="flex justify-between items-center mt-3">
            <Badge variant={card.mastered ? "default" : "secondary"} className="text-xs">
              {card.mastered ? "Mastered" : "Learning"}
            </Badge>
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation()
                markAsMastered(card.id)
              }}
              className="text-xs"
            >
              {card.mastered ? "Unmark" : "Master"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-cyan-600 rounded-lg">
                <Brain className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold font-serif">AI Study Buddy</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">Smart Learning Companion</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <Trophy className="h-4 w-4 text-orange-500" />
                  <span>{studyStats.studyStreak} day streak</span>
                </div>
                <div className="flex items-center gap-1">
                  <Target className="h-4 w-4 text-cyan-600" />
                  <span>{studyStats.todayStudied} studied today</span>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="transform transition-transform hover:scale-105">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <BookOpen className="h-8 w-8 text-cyan-600" />
                <div>
                  <p className="text-2xl font-bold">{studyStats.totalCards}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Total Cards</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="transform transition-transform hover:scale-105">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Zap className="h-8 w-8 text-orange-500" />
                <div>
                  <p className="text-2xl font-bold">{studyStats.masteredCards}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Mastered</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="transform transition-transform hover:scale-105">
            <CardContent className="p-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progress</span>
                  <span>{Math.round((studyStats.masteredCards / Math.max(studyStats.totalCards, 1)) * 100)}%</span>
                </div>
                <Progress
                  value={(studyStats.masteredCards / Math.max(studyStats.totalCards, 1)) * 100}
                  className="h-2"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="create" className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Create
            </TabsTrigger>
            <TabsTrigger value="study" className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Study
            </TabsTrigger>
            <TabsTrigger value="review" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Review
            </TabsTrigger>
          </TabsList>

          <TabsContent value="create" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-cyan-600" />
                    Generate Flashcards
                  </CardTitle>
                  <CardDescription>Paste your study notes and let AI create interactive flashcards</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder="Paste your study notes here... The more detailed, the better the flashcards!"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={8}
                    className="resize-none"
                  />
                  <div className="flex gap-3">
                    <Button onClick={generateFlashcards} disabled={!notes.trim() || isGenerating} className="flex-1">
                      {isGenerating ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Brain className="h-4 w-4 mr-2" />
                          Generate Cards
                        </>
                      )}
                    </Button>
                    <Button variant="outline" onClick={() => setNotes("")} disabled={!notes.trim()}>
                      Clear
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Generated Preview</CardTitle>
                  <CardDescription>Review and save your AI-generated flashcards</CardDescription>
                </CardHeader>
                <CardContent>
                  {generatedCards.length > 0 ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-3 max-h-96 overflow-y-auto">
                        {generatedCards.map((card) => (
                          <FlashcardComponent key={card.id} card={card} isGenerated />
                        ))}
                      </div>
                      <Button onClick={saveFlashcards} className="w-full">
                        <BookOpen className="h-4 w-4 mr-2" />
                        Save All Cards ({generatedCards.length})
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-600 dark:text-slate-400">
                      <Brain className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>Generated flashcards will appear here</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="study" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Study Session</CardTitle>
                <CardDescription>
                  Click cards to flip and reveal answers. Mark cards as mastered when you know them well.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {flashcards.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {flashcards.map((card) => (
                      <FlashcardComponent key={card.id} card={card} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-600 dark:text-slate-400">
                    <BookOpen className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg mb-2">No flashcards yet</p>
                    <p>Create some flashcards to start studying!</p>
                    <Button onClick={() => setActiveTab("create")} className="mt-4" variant="outline">
                      Create Flashcards
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="review" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Mastered Cards</CardTitle>
                <CardDescription>Review the cards you've mastered to reinforce your learning</CardDescription>
              </CardHeader>
              <CardContent>
                {flashcards.filter((card) => card.mastered).length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {flashcards
                      .filter((card) => card.mastered)
                      .map((card) => (
                        <FlashcardComponent key={card.id} card={card} />
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-600 dark:text-slate-400">
                    <Trophy className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg mb-2">No mastered cards yet</p>
                    <p>Keep studying to master your flashcards!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
