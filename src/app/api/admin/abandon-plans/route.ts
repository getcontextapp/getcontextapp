import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({
    ok: true,
    abandoned: 0,
    disabled: true,
    message: 'Unfinished tasks stay on their original day until the person moves or removes them.',
  })
}
