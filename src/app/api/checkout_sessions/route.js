import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

import { auth } from '../../../lib/auth'
import { stripe } from '../../../lib/stripe'

export async function POST(request) {
  try {
    const headersList = await headers()
    const origin = headersList.get('origin') ?? request.nextUrl.origin

    // Get the signed-in user so the payment can be tied to their account.
    const authSession = await auth.api.getSession({ headers: headersList })

    if (!authSession?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = authSession.user
    const formData = await request.formData().catch(() => null)
    const appointmentId = formData
      ? String(formData.get('appointmentId') ?? '').trim()
      : ''

    const metadata = {
      userId: user.id,
      userName: user.name ?? '',
      userEmail: user.email ?? '',
      userPhone: user.phone ?? '',
      userRole: user.role ?? 'customer',
    }

    if (appointmentId) {
      metadata.appointmentId = appointmentId
    }

    // Create Checkout Sessions from body params.
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          // Provide the exact Price ID (for example, price_1234) of the product you want to sell
          price: 'price_1UhGBb3GDkaFmIJ3xm9nQZNa',
          quantity: 1,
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
      cancel_url: `${origin}/success?canceled=true`,
      // Provide a name (for example, hosted_web_0001) to label this Checkout integration and measure its conversion independently
      integration_identifier: 'salon_web',
    });

    if (!session.url) {
      throw new Error('Stripe did not return a checkout URL')
    }

    return NextResponse.redirect(session.url, 303)
  } catch (err) {
    return NextResponse.json(
      { error: err.message },
      { status: err.statusCode || 500 }
    )
  }
}
