import { NextResponse } from 'next/server';
// Local-only portfolio preview: no external data transmission or paid API calls.
export async function POST() {
  return NextResponse.json({fallback:true,error:'Tryb lokalny: korzystaj z wbudowanego wyjaśnienia. Integracja z modelem AI jest wyłączona w publicznym prototypie.'});
}
