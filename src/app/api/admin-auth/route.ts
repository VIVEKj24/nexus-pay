import { NextRequest, NextResponse } from 'next/server';
import * as mockDb from '@/lib/mock-data';
import { cookies } from 'next/headers';

// POST: admin login
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { email, password } = body;

  const admin = mockDb.validateAdminLogin(email, password);

  if (!admin) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  // Set httpOnly session cookie
  const cookieStore = await cookies();
  cookieStore.set('admin_session', JSON.stringify({ id: admin.id, email: admin.email, name: admin.name }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24, // 24 hours
    path: '/',
  });

  return NextResponse.json({ success: true, admin: { id: admin.id, email: admin.email, name: admin.name } });
}

// DELETE: admin logout
export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete('admin_session');
  return NextResponse.json({ success: true });
}

// GET: check admin session
export async function GET() {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session');

  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    const admin = JSON.parse(session.value);
    return NextResponse.json({ authenticated: true, admin });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
