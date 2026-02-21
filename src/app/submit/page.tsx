'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Star } from 'lucide-react'

interface Juice {
  id: string
  name: string
  brand: {
    name: string
  }
}

export default function SubmitPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const juiceId = searchParams.get('juiceId')

  const [juices, setJuices] = useState<Juice[]>([])
  const [selectedJuice, setSelectedJuice] = useState<string>(juiceId || '')
  const [rating, setRating] = useState(7)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [purchaseVerified, setPurchaseVerified] = useState(false)
  const [deviceUsed, setDeviceUsed] = useState('')
  const [nicStrength, setNicStrength] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/signin')
      return
    }

    // Fetch juices for dropdown
    fetch('/api/juices')
      .then(res => res.json())
      .then(data => setJuices(data))
      .catch(console.error)
  }, [status, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedJuice || body.length < 20) {
      setMessage('Please select a juice and write at least 20 characters.')
      return
    }

    setIsSubmitting(true)
    setMessage('')

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          juiceId: selectedJuice,
          rating,
          title: title || undefined,
          body,
          purchaseVerified,
          deviceUsed: deviceUsed || undefined,
          nicStrength: nicStrength ? parseInt(nicStrength) : undefined,
        }),
      })

      if (response.ok) {
        setMessage('Review submitted successfully!')
        // Reset form
        setTitle('')
        setBody('')
        setPurchaseVerified(false)
        setDeviceUsed('')
        setNicStrength('')
        setRating(7)
        // Redirect to juice page
        router.push(`/juices/${selectedJuice}`)
      } else {
        const error = await response.text()
        setMessage(`Error: ${error}`)
      }
    } catch (error) {
      setMessage('An error occurred while submitting your review.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (status === 'loading') {
    return <div>Loading...</div>
  }

  if (status === 'unauthenticated') {
    return null
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Write a Review</h1>
        <p className="text-muted-foreground">
          Share your experience with the vaping community
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Review Details</CardTitle>
          <CardDescription>
            Help others by sharing your honest opinion
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Juice Selection */}
            <div className="space-y-2">
              <Label htmlFor="juice">Select Juice *</Label>
              <select
                id="juice"
                value={selectedJuice}
                onChange={(e) => setSelectedJuice(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                required
              >
                <option value="">Choose a juice...</option>
                {juices.map((juice) => (
                  <option key={juice.id} value={juice.id}>
                    {juice.brand.name} — {juice.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Rating */}
            <div className="space-y-2">
              <Label>Rating *</Label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="focus:outline-none"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-medium">{rating}/10</span>
              </div>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Review Title (Optional)</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your experience..."
                maxLength={120}
              />
            </div>

            {/* Review Body */}
            <div className="space-y-2">
              <Label htmlFor="body">Review *</Label>
              <Textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share your detailed thoughts about this juice... (minimum 20 characters)"
                rows={6}
                minLength={20}
                maxLength={5000}
                required
              />
              <p className="text-sm text-muted-foreground">
                {body.length}/5000 characters
              </p>
            </div>

            {/* Additional Details */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="purchaseVerified"
                  checked={purchaseVerified}
                  onChange={(e) => setPurchaseVerified(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="purchaseVerified">
                  I purchased this juice myself
                </Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="deviceUsed">Device Used (Optional)</Label>
                <Input
                  id="deviceUsed"
                  value={deviceUsed}
                  onChange={(e) => setDeviceUsed(e.target.value)}
                  placeholder="e.g., Caliburn G2, Voopoo Drag 3"
                  maxLength={120}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nicStrength">Nicotine Strength (Optional)</Label>
                <Input
                  id="nicStrength"
                  type="number"
                  value={nicStrength}
                  onChange={(e) => setNicStrength(e.target.value)}
                  placeholder="e.g., 6"
                  min="0"
                  max="60"
                />
              </div>
            </div>

            {/* Submit Button */}
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </Button>

            {message && (
              <div className={`text-sm ${message.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>
                {message}
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
