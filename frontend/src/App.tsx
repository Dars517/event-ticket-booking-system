
import { useEffect, useState } from 'react'

const API = '/api'

type User = { id: number; email: string }
type EventItem = {
  id: number
  eventCode: string
  name: string
  description?: string
  venue: string
  category: string
  startsAt: string
  ticketPrice: string
  seatsAvailable: number
}
type Booking = {
  id: number
  bookingCode: string
  quantity: number
  totalPrice: string
  status: string
  event: EventItem
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })
  const [events, setEvents] = useState<EventItem[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [page, setPage] = useState<'events' | 'bookings' | 'admin'>('events')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [adminMode, setAdminMode] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState({
    eventCode: '', name: '', description: '', venue: '',
    category: '', startsAt: '', ticketPrice: '', seatsAvailable: '50',
  })

  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data.error?.message || data.message || 'Request failed')
    }
    return data as T
  }

  async function loadEvents() {
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (category.trim()) params.set('category', category.trim())
      const result = await request<{ events: EventItem[] }>(
        `/events${params.toString() ? `?${params}` : ''}`,
      )
      setEvents(result.events)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load events')
    }
  }

  async function loadBookings() {
    try {
      const result = await request<{ bookings: Booking[] }>('/bookings/me')
      setBookings(result.bookings)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load bookings')
    }
  }

  useEffect(() => {
    loadEvents()
  }, [])

  useEffect(() => {
    if (token) loadBookings()
  }, [token])

  async function authenticate(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      if (mode === 'register') {
        await request('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })
        setMessage('Registration successful. Please log in.')
        setMode('login')
      } else {
        const result = await request<{ token: string; user: User }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })
        setToken(result.token)
        setUser(result.user)
        localStorage.setItem('token', result.token)
        localStorage.setItem('user', JSON.stringify(result.user))
        setMessage('Login successful.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed')
    }
  }

  function logout() {
    setToken('')
    setUser(null)
    setBookings([])
    setAdminMode(false)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setPage('events')
    setMessage('You have logged out.')
  }

  async function book(eventId: number) {
    if (!token) {
      setError('Please log in before booking tickets.')
      return
    }
    const tickets = Number(prompt('How many tickets would you like to book?', '1'))
    if (!Number.isInteger(tickets) || tickets < 1) return
    try {
      await request(`/events/${eventId}/book`, {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      })
      setMessage('Your tickets have been booked successfully.')
      await loadEvents()
      await loadBookings()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Booking failed')
    }
  }

  async function cancelBooking(id: number) {
    if (!confirm('Are you sure you want to cancel this booking?')) return
    try {
      await request(`/bookings/${id}/cancel`, { method: 'POST' })
      setMessage('Booking cancelled successfully.')
      await loadBookings()
      await loadEvents()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Cancellation failed')
    }
  }

  function updateForm(field: string, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }))
  }

  function editEvent(event: EventItem) {
    setEditingId(event.id)
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      description: event.description || '',
      venue: event.venue,
      category: event.category,
      startsAt: new Date(event.startsAt).toISOString().slice(0, 16),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    })
    setPage('admin')
  }

  async function saveEvent(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    try {
      const payload = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        ticketPrice: form.ticketPrice,
        seatsAvailable: Number(form.seatsAvailable),
      }
      if (editingId) {
        const { eventCode: _unused, ...updatePayload } = payload
        await request(`/events/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(updatePayload),
        })
        setMessage('Event updated successfully.')
      } else {
        await request('/events', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setMessage('Event created successfully.')
      }
      setEditingId(null)
      setForm({
        eventCode: '', name: '', description: '', venue: '',
        category: '', startsAt: '', ticketPrice: '', seatsAvailable: '50',
      })
      await loadEvents()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save event')
    }
  }

  async function deleteEvent(id: number) {
    if (!confirm('Delete this event?')) return
    try {
      await request(`/events/${id}`, { method: 'DELETE' })
      setMessage('Event deleted.')
      await loadEvents()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete event')
    }
  }

  async function addSeats(id: number) {
    const seats = Number(prompt('How many additional seats?', '10'))
    if (!Number.isInteger(seats) || seats < 1) return
    try {
      await request(`/events/${id}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      })
      setMessage('Seats added successfully.')
      await loadEvents()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add seats')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-slate-900 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold">Event<span className="text-blue-400">Book</span></h1>
            <p className="text-xs text-slate-300">Discover. Book. Experience.</p>
          </div>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <button onClick={() => setPage('events')} className="rounded-lg px-3 py-2 hover:bg-slate-700">Events</button>
            {token && <button onClick={() => { setPage('bookings'); loadBookings() }} className="rounded-lg px-3 py-2 hover:bg-slate-700">My Bookings</button>}
            {token && <button onClick={() => { setPage('admin'); setEditingId(null) }} className="rounded-lg px-3 py-2 hover:bg-slate-700">Admin</button>}
            {token ? (
              <>
                <span className="hidden text-slate-300 sm:inline">{user?.email}</span>
                <button onClick={logout} className="rounded-lg bg-red-500 px-4 py-2 font-semibold hover:bg-red-600">Logout</button>
              </>
            ) : (
              <button onClick={() => document.getElementById('auth')?.scrollIntoView({ behavior: 'smooth' })} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-700">Login / Register</button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">

        {page === 'events' && (
          <>
            <section className="mb-8 rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-800 px-8 py-12 text-white">
              <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-blue-200">Your next experience starts here</p>
              <h2 className="mb-3 text-3xl font-bold sm:text-4xl">Find events worth remembering.</h2>
              <p className="max-w-xl text-blue-100">Explore upcoming events, reserve your tickets, and get ready for something special.</p>
            </section>

            <div className="mb-6 flex flex-wrap gap-3">
              <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadEvents()} placeholder="Search event, venue or category..." className="min-w-60 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500" />
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Filter category" className="w-48 rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500" />
              <button onClick={loadEvents} className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">Search</button>
              <button onClick={() => { setSearch(''); setCategory(''); setTimeout(loadEvents, 0) }} className="rounded-lg border border-slate-300 bg-white px-4 py-3 hover:bg-slate-100">Clear</button>
            </div>

            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Upcoming Events</h2>
              <span className="text-sm text-slate-500">{events.length} event(s)</span>
            </div>
            {events.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No upcoming events found. Try another search.</div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <article key={event.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                    <div className="bg-gradient-to-r from-indigo-600 to-blue-500 p-5 text-white">
                      <span className="rounded-full bg-white/20 px-3 py-1 text-xs">{event.category}</span>
                      <h3 className="mt-4 text-xl font-bold">{event.name}</h3>
                      <p className="mt-1 text-sm text-blue-100">{event.eventCode}</p>
                    </div>
                    <div className="space-y-3 p-5">
                      <p className="text-sm text-slate-600">{event.description || 'Join us for this upcoming event.'}</p>
                      <p className="text-sm">📍 {event.venue}</p>
                      <p className="text-sm">📅 {new Date(event.startsAt).toLocaleString()}</p>
                      <div className="flex items-center justify-between border-t pt-4">
                        <div><p className="text-xl font-bold text-blue-700">₹{Number(event.ticketPrice).toFixed(2)}</p><p className="text-xs text-slate-500">{event.seatsAvailable} seats available</p></div>
                        <button disabled={event.seatsAvailable < 1} onClick={() => book(event.id)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300">Book Tickets</button>
                      </div>
                      {adminMode && <div className="flex flex-wrap gap-2 border-t pt-3">
                        <button onClick={() => editEvent(event)} className="rounded bg-amber-100 px-3 py-2 text-xs text-amber-800">Edit</button>
                        <button onClick={() => addSeats(event.id)} className="rounded bg-green-100 px-3 py-2 text-xs text-green-800">Add seats</button>
                        <button onClick={() => deleteEvent(event.id)} className="rounded bg-red-100 px-3 py-2 text-xs text-red-800">Delete</button>
                      </div>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {page === 'bookings' && (
          <section>
            <h2 className="mb-6 text-2xl font-bold">My Bookings</h2> 
            {message && (
  <div className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-800">
    {message}
    <button type="button" className="float-right" onClick={() => setMessage('')}>✕</button>
  </div>
)}
{error && (
  <div className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
    {error}
    <button type="button" className="float-right" onClick={() => setError('')}>✕</button>
  </div>
)}
            {bookings.length === 0 ? <p className="rounded-xl bg-white p-8 text-slate-500">You haven't booked any events yet.</p> : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <article key={booking.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-5 shadow-sm">
                    <div>
                      <h3 className="text-lg font-bold">{booking.event.name}</h3>
                      <p className="text-sm text-slate-500">{booking.bookingCode} · {booking.event.venue}</p>
                      <p className="mt-1 text-sm">{new Date(booking.event.startsAt).toLocaleString()}</p>
                      <p className="mt-1 text-sm">Tickets: {booking.quantity} · Total: ₹{Number(booking.totalPrice).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${booking.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>{booking.status}</span>
                      {booking.status === 'CONFIRMED' && <button onClick={() => cancelBooking(booking.id)} className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700">Cancel</button>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {page === 'admin' && (
          <section className="max-w-3xl">
            <h2 className="mb-2 text-2xl font-bold">Admin Event Management</h2>
            {message && (
  <div className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-800">
    {message}
    <button type="button" className="float-right" onClick={() => setMessage('')}>✕</button>
  </div>
)}
{error && (
  <div className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
    {error}
    <button type="button" className="float-right" onClick={() => setError('')}>✕</button>
  </div>
)}
            <p className="mb-5 text-sm text-slate-500">Only accounts with the ADMIN role can perform these actions. The backend checks your permissions.</p>
            <form onSubmit={saveEvent} className="grid gap-4 rounded-xl border bg-white p-6 shadow-sm sm:grid-cols-2">
              <h3 className="text-lg font-semibold sm:col-span-2">{editingId ? 'Update Event' : 'Create New Event'}</h3>
              {!editingId && <input required placeholder="Event code (e.g. EVT001)" value={form.eventCode} onChange={(e) => updateForm('eventCode', e.target.value)} className="rounded-lg border p-3" />}
              <input required placeholder="Event name" value={form.name} onChange={(e) => updateForm('name', e.target.value)} className="rounded-lg border p-3" />
              <input required placeholder="Venue" value={form.venue} onChange={(e) => updateForm('venue', e.target.value)} className="rounded-lg border p-3" />
              <input required placeholder="Category" value={form.category} onChange={(e) => updateForm('category', e.target.value)} className="rounded-lg border p-3" />
              <input required type="datetime-local" value={form.startsAt} onChange={(e) => updateForm('startsAt', e.target.value)} className="rounded-lg border p-3" />
              <input required type="number" min="0" step="0.01" placeholder="Ticket price" value={form.ticketPrice} onChange={(e) => updateForm('ticketPrice', e.target.value)} className="rounded-lg border p-3" />
              <input required type="number" min="0" step="1" placeholder="Available seats" value={form.seatsAvailable} onChange={(e) => updateForm('seatsAvailable', e.target.value)} className="rounded-lg border p-3" />
              <textarea placeholder="Event description" value={form.description} onChange={(e) => updateForm('description', e.target.value)} className="rounded-lg border p-3 sm:col-span-2" />
              <div className="flex gap-3 sm:col-span-2">
                <button className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">{editingId ? 'Save Changes' : 'Create Event'}</button>
                {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ eventCode: '', name: '', description: '', venue: '', category: '', startsAt: '', ticketPrice: '', seatsAvailable: '50' }) }} className="rounded-lg border px-5 py-3">Cancel Edit</button>}
              </div>
            </form>
          </section>
        )}

        {!token && (
          <section id="auth" className="mx-auto mt-12 max-w-md rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-2xl font-bold">{mode === 'login' ? 'Welcome Back' : 'Create Your Account'}</h2>
            <div className="mb-5 flex gap-3 text-sm">
              <button onClick={() => setMode('login')} className={`rounded-lg px-4 py-2 ${mode === 'login' ? 'bg-blue-600 text-white' : 'bg-slate-100'}`}>Login</button>
              <button onClick={() => setMode('register')} className={`rounded-lg px-4 py-2 ${mode === 'register' ? 'bg-blue-600 text-white' : 'bg-slate-100'}`}>Register</button>
            </div>
            {message && (
  <div className="rounded-lg bg-green-100 p-3 text-sm text-green-800">
    {message}
    <button
      className="float-right font-bold"
      onClick={() => setMessage('')}
      type="button"
    >
      ✕
    </button>
  </div>
)}

{error && (
  <div className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
    {error}
    <button
      className="float-right font-bold"
      onClick={() => setError('')}
      type="button"
    >
      ✕
    </button>
  </div>
)}
            <form onSubmit={authenticate} className="space-y-4">
              <input required type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border p-3" />
              <input required type="password" minLength={8} placeholder="Password (minimum 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border p-3" />
              <button className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700">{mode === 'login' ? 'Login' : 'Create Account'}</button>
            </form>
          </section>
        )}

        {token && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
            <p className="text-sm text-slate-600">Admin tools are protected by backend role authorization.</p>
            <button onClick={() => setAdminMode(!adminMode)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${adminMode ? 'bg-amber-500 text-white' : 'border border-slate-300'}`}>{adminMode ? 'Hide event admin controls' : 'Show event admin controls'}</button>
          </div>
        )}
      </main>
      <footer className="mt-12 bg-slate-900 px-6 py-6 text-center text-sm text-slate-400">EventBook · Event Ticket Booking System</footer>
    </div>
  )
}
