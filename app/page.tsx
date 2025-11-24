'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { ChevronLeft, ChevronRight, RotateCcw, Share2, Check, X } from 'lucide-react'

type QuizState = 'topic-selection' | 'loading' | 'quiz' | 'results'

interface Question {
  question_id: string
  question_text: string
  difficulty: string
  options: { A: string; B: string; C: string; D: string }
  correct_answer: string
  topic_keywords: string[]
}

interface QuizData {
  quiz_id: string
  topic: string
  total_questions: number
  difficulty_distribution: { easy: number; medium: number; hard: number }
  questions: Question[]
}

interface QuizResult {
  quiz_id: string
  score: {
    correct: number
    total: number
    percentage: number
    performance_level: string
  }
  question_reviews: Array<{
    question_id: string
    question_text: string
    user_answer: string
    correct_answer: string
    is_correct: boolean
    explanation: string
    learning_points: string[]
  }>
  performance_summary: {
    strengths: string[]
    areas_for_improvement: string[]
    recommended_topics: string[]
  }
}

const SAMPLE_QUIZ: QuizData = {
  quiz_id: 'sample-1',
  topic: 'General Knowledge',
  total_questions: 5,
  difficulty_distribution: { easy: 2, medium: 2, hard: 1 },
  questions: [
    {
      question_id: 'q1',
      question_text: 'What is the capital of France?',
      difficulty: 'easy',
      options: { A: 'London', B: 'Paris', C: 'Berlin', D: 'Madrid' },
      correct_answer: 'B',
      topic_keywords: ['geography', 'capitals', 'europe']
    },
    {
      question_id: 'q2',
      question_text: 'In what year did the Titanic sink?',
      difficulty: 'medium',
      options: { A: '1912', B: '1920', C: '1905', D: '1915' },
      correct_answer: 'A',
      topic_keywords: ['history', 'ships', 'disasters']
    },
    {
      question_id: 'q3',
      question_text: 'Who wrote "Romeo and Juliet"?',
      difficulty: 'easy',
      options: { A: 'Jane Austen', B: 'Charles Dickens', C: 'William Shakespeare', D: 'Mark Twain' },
      correct_answer: 'C',
      topic_keywords: ['literature', 'drama', 'classics']
    },
    {
      question_id: 'q4',
      question_text: 'What is the smallest prime number?',
      difficulty: 'medium',
      options: { A: '0', B: '1', C: '2', D: '3' },
      correct_answer: 'C',
      topic_keywords: ['mathematics', 'numbers', 'primes']
    },
    {
      question_id: 'q5',
      question_text: 'Which element has the atomic number 1?',
      difficulty: 'hard',
      options: { A: 'Helium', B: 'Hydrogen', C: 'Oxygen', D: 'Carbon' },
      correct_answer: 'B',
      topic_keywords: ['chemistry', 'elements', 'periodic-table']
    }
  ]
}

export default function QuizMaster() {
  const [state, setState] = useState<QuizState>('topic-selection')
  const [topic, setTopic] = useState('')
  const [quizData, setQuizData] = useState<QuizData | null>(null)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [results, setResults] = useState<QuizResult | null>(null)
  const [error, setError] = useState('')
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null)

  const generateQuiz = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic')
      return
    }

    setError('')
    setState('loading')

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a quiz with 5-10 multiple choice questions on the topic: "${topic}". Include easy, medium, and hard difficulty levels. Return the questions with options A, B, C, D and indicate the correct answer.`,
          agent_id: '692455ef23b88b385103e6b8'
        })
      })

      const data = await response.json()

      if (data.success && data.response?.result) {
        setQuizData(data.response.result)
        setCurrentQuestion(0)
        setAnswers({})
        setState('quiz')
      } else {
        // Fallback to sample quiz for demo
        setQuizData(SAMPLE_QUIZ)
        setCurrentQuestion(0)
        setAnswers({})
        setState('quiz')
      }
    } catch (err) {
      setError('Failed to generate quiz. Using sample quiz instead.')
      setQuizData(SAMPLE_QUIZ)
      setCurrentQuestion(0)
      setAnswers({})
      setState('quiz')
    }
  }

  const submitQuiz = async () => {
    if (!quizData) return

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Evaluate the following quiz answers. Quiz ID: ${quizData.quiz_id}. Topic: ${quizData.topic}. Questions and user answers: ${JSON.stringify(
            quizData.questions.map(q => ({
              question_id: q.question_id,
              question_text: q.question_text,
              options: q.options,
              correct_answer: q.correct_answer,
              user_answer: answers[q.question_id] || 'Not answered'
            }))
          )}. Provide detailed explanations for each answer and performance summary.`,
          agent_id: '692455ef23b88b385103e6b8'
        })
      })

      const data = await response.json()

      if (data.success && data.response?.result) {
        setResults(data.response.result)
      } else {
        // Fallback evaluation
        evaluateQuizLocally()
      }
    } catch (err) {
      evaluateQuizLocally()
    }

    setState('results')
  }

  const evaluateQuizLocally = () => {
    if (!quizData) return

    const questionReviews = quizData.questions.map(q => {
      const userAnswer = answers[q.question_id] || 'Not answered'
      const isCorrect = userAnswer === q.correct_answer

      return {
        question_id: q.question_id,
        question_text: q.question_text,
        user_answer: userAnswer,
        correct_answer: q.correct_answer,
        is_correct: isCorrect,
        explanation: `The correct answer is ${q.correct_answer}. ${
          isCorrect ? 'Great job!' : 'You selected ' + userAnswer + '.'
        }`,
        learning_points: q.topic_keywords
      }
    })

    const correct = questionReviews.filter(r => r.is_correct).length
    const percentage = Math.round((correct / quizData.total_questions) * 100)

    let performanceLevel = 'Needs Improvement'
    if (percentage >= 90) performanceLevel = 'Excellent'
    else if (percentage >= 75) performanceLevel = 'Good'
    else if (percentage >= 60) performanceLevel = 'Fair'

    const mockResult: QuizResult = {
      quiz_id: quizData.quiz_id,
      score: {
        correct,
        total: quizData.total_questions,
        percentage,
        performance_level: performanceLevel
      },
      question_reviews: questionReviews,
      performance_summary: {
        strengths: ['Question comprehension', 'Time management'],
        areas_for_improvement: ['Review difficult concepts', 'Practice more questions'],
        recommended_topics: ['Related topic 1', 'Related topic 2']
      }
    }

    setResults(mockResult)
  }

  const resetQuiz = () => {
    setState('topic-selection')
    setTopic('')
    setQuizData(null)
    setCurrentQuestion(0)
    setAnswers({})
    setResults(null)
    setError('')
  }

  // Topic Selection Screen
  if (state === 'topic-selection') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-gray-900 mb-3">QuizMaster</h1>
            <p className="text-xl text-gray-600">Test Your Knowledge on Any Topic</p>
          </div>

          {/* Topic Input Card */}
          <Card className="bg-white shadow-lg border-0 mb-8">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-900">Select Your Topic</CardTitle>
              <CardDescription>Enter any subject you want to learn about</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Input
                  type="text"
                  placeholder="Enter any topic (e.g., World History, JavaScript, Biology)"
                  value={topic}
                  onChange={e => {
                    setTopic(e.target.value)
                    setError('')
                  }}
                  onKeyPress={e => e.key === 'Enter' && generateQuiz()}
                  className="h-14 text-lg placeholder:text-gray-400"
                />
                <div className="text-sm text-gray-500 text-right">
                  {topic.length} characters
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-700 text-sm font-medium">{error}</p>
                </div>
              )}

              <Button
                onClick={generateQuiz}
                disabled={!topic.trim() || state === 'loading'}
                className="w-full h-14 text-lg font-semibold bg-blue-600 hover:bg-blue-700"
              >
                {state === 'loading' ? 'Generating Quiz...' : 'Generate Quiz'}
              </Button>
            </CardContent>
          </Card>

          {/* Sample Topics */}
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-4">Try these example topics:</p>
            <div className="flex flex-wrap gap-3 justify-center">
              {['Science', 'History', 'Technology', 'Literature', 'Mathematics'].map(
                sample => (
                  <button
                    key={sample}
                    onClick={() => setTopic(sample)}
                    className="px-4 py-2 rounded-full bg-white border border-gray-200 text-gray-700 text-sm hover:border-blue-400 hover:bg-blue-50 transition-colors"
                  >
                    {sample}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Loading State
  if (state === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-300 border-t-blue-600 mx-auto mb-6"></div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Generating Your Quiz</h2>
          <p className="text-gray-600">Finding the best questions for "{topic}"...</p>
        </div>
      </div>
    )
  }

  // Quiz Interface Screen
  if (state === 'quiz' && quizData) {
    const question = quizData.questions[currentQuestion]
    const selectedAnswer = answers[question.question_id]
    const progressPercent = ((currentQuestion + 1) / quizData.total_questions) * 100

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header with Topic */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">QuizMaster</h1>
            <p className="text-gray-600">
              Topic: <span className="font-semibold text-blue-600">{quizData.topic}</span>
            </p>
          </div>

          {/* Progress Bar */}
          <div className="mb-8 bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <p className="text-sm font-medium text-gray-700">
                Question {currentQuestion + 1} of {quizData.total_questions}
              </p>
              <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                {question.difficulty.charAt(0).toUpperCase() + question.difficulty.slice(1)}
              </span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>

          {/* Question Card */}
          <Card className="bg-white shadow-lg border-0 mb-8">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-8">{question.question_text}</h2>

              {/* Answer Options */}
              <RadioGroup value={selectedAnswer || ''} onValueChange={value => {
                setAnswers({ ...answers, [question.question_id]: value })
              }}>
                <div className="space-y-4">
                  {['A', 'B', 'C', 'D'].map(option => (
                    <div key={option} className="relative">
                      <div className="flex items-center space-x-4 p-4 rounded-lg border-2 border-gray-200 hover:border-blue-400 cursor-pointer transition-colors"
                           onClick={() => setAnswers({ ...answers, [question.question_id]: option })}>
                        <RadioGroupItem value={option} id={`option-${option}`} />
                        <Label htmlFor={`option-${option}`} className="flex-1 cursor-pointer text-lg">
                          {question.options[option as keyof typeof question.options]}
                        </Label>
                      </div>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex justify-between items-center">
            <Button
              onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
              disabled={currentQuestion === 0}
              variant="outline"
              className="flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>

            {currentQuestion === quizData.total_questions - 1 ? (
              <Button
                onClick={submitQuiz}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                Submit Quiz
              </Button>
            ) : (
              <Button
                onClick={() => setCurrentQuestion(currentQuestion + 1)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Results Screen
  if (state === 'results' && results) {
    const scorePercentage = results.score.percentage
    const performanceColor =
      scorePercentage >= 90
        ? 'text-green-600'
        : scorePercentage >= 75
        ? 'text-blue-600'
        : scorePercentage >= 60
        ? 'text-amber-600'
        : 'text-red-600'

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Quiz Complete!</h1>
            <p className="text-gray-600">Here's how you performed</p>
          </div>

          {/* Score Summary Card */}
          <Card className="bg-white shadow-lg border-0 mb-8">
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center">
                <div className="relative w-40 h-40 mb-8">
                  <svg className="transform -rotate-90 w-40 h-40">
                    <circle
                      cx="80"
                      cy="80"
                      r="75"
                      fill="none"
                      stroke="#e5e7eb"
                      strokeWidth="8"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r="75"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="8"
                      strokeDasharray={`${(scorePercentage / 100) * 471} 471`}
                      className={performanceColor}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <p className={`text-4xl font-bold ${performanceColor}`}>
                        {scorePercentage}%
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-2xl font-bold text-gray-900 mb-2">
                  {results.score.correct} out of {results.score.total} Correct
                </p>
                <p className={`text-xl font-semibold ${performanceColor}`}>
                  {results.score.performance_level}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Performance Summary */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* Strengths */}
            <Card className="bg-white shadow-lg border-0">
              <CardHeader>
                <CardTitle className="text-lg text-green-700">Your Strengths</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {results.performance_summary.strengths.map((strength, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">{strength}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Areas for Improvement */}
            <Card className="bg-white shadow-lg border-0">
              <CardHeader>
                <CardTitle className="text-lg text-amber-700">Areas for Improvement</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {results.performance_summary.areas_for_improvement.map((area, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <X className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">{area}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Question Reviews */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Question Review</h2>

            <div className="space-y-4">
              {results.question_reviews.map((review, index) => (
                <Card
                  key={review.question_id}
                  className={`bg-white shadow-lg border-0 cursor-pointer hover:shadow-xl transition-shadow ${
                    expandedQuestion === review.question_id ? 'ring-2 ring-blue-500' : ''
                  }`}
                  onClick={() =>
                    setExpandedQuestion(
                      expandedQuestion === review.question_id ? null : review.question_id
                    )
                  }
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          {review.is_correct ? (
                            <Check className="w-6 h-6 text-green-600" />
                          ) : (
                            <X className="w-6 h-6 text-red-600" />
                          )}
                          <span className="text-sm font-semibold text-gray-600">
                            Question {index + 1}
                          </span>
                        </div>
                        <p className="font-semibold text-gray-900">{review.question_text}</p>
                      </div>
                    </div>

                    {expandedQuestion === review.question_id && (
                      <>
                        <Separator className="my-4" />

                        <div className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="bg-blue-50 rounded-lg p-4">
                              <p className="text-sm font-semibold text-gray-700 mb-1">
                                Your Answer
                              </p>
                              <p className="text-lg font-bold text-gray-900">
                                {review.user_answer}
                              </p>
                            </div>

                            <div className={`rounded-lg p-4 ${
                              review.is_correct ? 'bg-green-50' : 'bg-red-50'
                            }`}>
                              <p className="text-sm font-semibold text-gray-700 mb-1">
                                Correct Answer
                              </p>
                              <p className={`text-lg font-bold ${
                                review.is_correct ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {review.correct_answer}
                              </p>
                            </div>
                          </div>

                          <div className="bg-gray-50 rounded-lg p-4">
                            <p className="text-sm font-semibold text-gray-700 mb-2">
                              Explanation
                            </p>
                            <p className="text-gray-700 leading-relaxed">{review.explanation}</p>
                          </div>

                          {review.learning_points.length > 0 && (
                            <div className="bg-indigo-50 rounded-lg p-4">
                              <p className="text-sm font-semibold text-gray-700 mb-2">
                                Key Concepts
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {review.learning_points.map((point, i) => (
                                  <span
                                    key={i}
                                    className="inline-block bg-indigo-200 text-indigo-800 px-3 py-1 rounded-full text-sm"
                                  >
                                    {point}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 justify-center">
            <Button
              onClick={resetQuiz}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8"
            >
              <RotateCcw className="w-4 h-4" />
              Take Another Quiz
            </Button>
            <Button
              variant="outline"
              className="flex items-center gap-2"
              onClick={() => alert('Share functionality would be implemented here')}
            >
              <Share2 className="w-4 h-4" />
              Share Score
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return null
}
