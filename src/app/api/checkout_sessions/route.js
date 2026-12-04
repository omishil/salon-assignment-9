import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

import { auth } from '../../../lib/auth'
import { stripe } from '../../../lib/stripe'

const API_URL = process.env.SALON_API_URL ?? 'http://localhost:5000'
const CURRENCY = (process.env.STRIPE_CURRENCY ?? 'usd').toLowerCase()

function redirectToBookings(origin, error) {
  const url = new URL('/dashboard/customer', origin)
  url.searchParams.set('view', 'bookings')

  if (error) {
    url.searchParams.set('paymentError', error)
  }

  return NextResponse.redirect(url, 303)
}

function redirectToSignIn(origin) {
  const url = new URL('/signin', origin)
  url.searchParams.set('redirectTo', '/dashboard/customer?view=bookings')
  return NextResponse.redirect(url, 303)
}

export async function POST(request) {
  const headersList = await headers()
  const origin = headersList.get('origin') ?? request.nextUrl.origin

  try {
    const authSession = await auth.api.getSession({ headers: headersList })

    if (!authSession?.user) {
      return redirectToSignIn(origin)
    }

    const user = authSession.user

    if ((user.role ?? 'customer') !== 'customer') {
      return redirectToBookings(origin, 'customer-only')
    }

    const formData = await request.formData().catch(() => null)
    const appointmentId = formData
      ? String(formData.get('appointmentId') ?? '').trim()
      : ''

    if (!appointmentId || !/^[0-9a-fA-F]{24}$/.test(appointmentId)) {
      return redirectToBookings(origin, 'invalid-appointment')
    }

    const token = authSession.session?.token

    if (!token) {
      return redirectToSignIn(origin)
    }

    // The amount is always read from the database, never from the browser.
    const response = await fetch(
      `${API_URL}/appointments?userId=${encodeURIComponent(user.id)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      },
    )

    if (!response.ok) {
      return redirectToBookings(origin, 'appointment-unavailable')
    }

    const payload = await response.json().catch(() => null)
    const appointments = Array.isArray(payload?.data) ? payload.data : []
    const appointment = appointments.find(
      (item) => String(item._id) === appointmentId,
    )

    if (!appointment) {
      return redirectToBookings(origin, 'appointment-not-found')
    }

    if (String(appointment.userId) !== String(user.id)) {
      return redirectToBookings(origin, 'appointment-forbidden')
    }

    if (appointment.appointmentStatus !== 'Confirmed') {
      return redirectToBookings(origin, 'appointment-not-confirmed')
    }

    if (String(appointment.paymentStatus).toLowerCase() === 'paid') {
      return redirectToBookings(origin, 'appointment-already-paid')
    }

    const rawAmount = Number(appointment.servicePrice ?? appointment.price)
    const unitAmount = Math.round(rawAmount * 100)

    if (
      !Number.isFinite(rawAmount) ||
      rawAmount <= 0 ||
      !Number.isFinite(unitAmount) ||
      unitAmount < 1
    ) {
      return redirectToBookings(origin, 'invalid-amount')
    }

    const metadata = {
      userId: user.id,
      userName: user.name ?? '',
      userEmail: user.email ?? '',
      userPhone: user.phone ?? '',
      userRole: user.role ?? 'customer',
      appointmentId,
    }

    const descriptionParts = [
      appointment.category,
      appointment.duration ? `${appointment.duration} min` : null,
      appointment.appointmentDate,
      appointment.startTime,
    ].filter(Boolean)

    // Create the Checkout Session using the appointment's own amount instead of
    // a fixed Stripe price, so every appointment is charged the correct price.
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: CURRENCY,
            unit_amount: unitAmount,
            product_data: {
              name: appointment.serviceName || 'Salon appointment',
              ...(descriptionParts.length
                ? { description: descriptionParts.join(' · ') }
                : {}),
            },
          },
        },
      ],
      mode: 'payment',
      customer_email: user.email,
      client_reference_id: user.id,
      metadata,
      payment_intent_data: {
        metadata,
      },
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cancel?appointmentId=${appointmentId}`,
      integration_identifier: 'salon_web',
    })

    if (!session.url) {
      throw new Error('Stripe did not return a checkout URL')
    }

    return NextResponse.redirect(session.url, 303)
  } catch (error) {
    console.error('Checkout session error:', error)
    return redirectToBookings(origin, 'checkout-failed')
  }
}
