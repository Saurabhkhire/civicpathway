/**
 * Inserts N synthetic residents (default 50) as if they completed public intake.
 *
 * Run: npm run seed:intake   or   npm run seed:local   (same script; local alias for clarity)
 *
 * - USE_SUPABASE=true  → needs SUPABASE_URL + SUPABASE_ANON_KEY
 * - USE_SUPABASE=false → needs DATABASE_URL (local Postgres)
 *
 * With local DB, the dev server wipes on each restart by default — run this after `npm run dev` when you want demo rows.
 * Override count: SEED_COUNT=100 npm run seed:local
 */

import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'

function useSupabase(): boolean {
  const v = process.env.USE_SUPABASE?.trim().toLowerCase()
  return !(v === 'false' || v === '0' || v === 'no' || v === 'off')
}

const ISSUES = [
  'Affordable Housing',
  'Public Safety',
  'Education',
  'Transit',
  'Climate',
  'Healthcare',
  'Jobs',
  'Parks',
  'Other',
] as const

const ENGAGEMENTS = ['Volunteer', 'Events', 'Outreach', 'Organizer']
const AVAILABILITIES = [
  'A few hours/month',
  'Several hours/week',
  'Part-time',
  'Full-time',
  'One-off',
]
const SKILLS = [
  'organizing',
  'data',
  'tech',
  'comms',
  'legal',
  'teaching',
  'translation',
  'fundraising',
  'events',
  'social',
  'spanish',
  'canvassing',
  'research',
]
const PATHWAYS = ['volunteer', 'advocate', 'leader', 'exploring'] as const

const FIRST = [
  'Aisha', 'Marcus', 'Elena', 'James', 'Priya', 'Diego', 'Yuki', 'Sam', 'Jordan', 'Taylor',
  'Riley', 'Chen', 'Amara', 'Omar', 'Nina', 'Leo', 'Fatima', 'Noah', 'Zoe', 'Hassan',
]
const LAST = [
  'Nguyen', 'Patel', 'Garcia', 'Okafor', 'Kim', 'Silva', 'Martinez', 'Brown', 'Lee', 'Johnson',
  'Williams', 'Singh', 'Hernandez', 'Davis', 'Thompson', 'Ali', 'Wright', 'Lopez', 'Hall', 'Adams',
]

/** Weighted index: more repeats on housing/education to mimic real clusters */
const ISSUE_WEIGHTS: (typeof ISSUES)[number][] = [
  ...Array(12).fill('Affordable Housing'),
  ...Array(8).fill('Education'),
  ...Array(6).fill('Transit'),
  ...Array(5).fill('Public Safety'),
  ...Array(5).fill('Climate'),
  ...Array(4).fill('Healthcare'),
  ...Array(4).fill('Jobs'),
  ...Array(3).fill('Parks'),
  ...Array(3).fill('Other'),
]

const DETAIL_BY_ISSUE: Record<string, string[]> = {
  'Affordable Housing': [
    'Landlord raised rent 40% this year; neighbors want to organize.',
    'Eviction notice — looking for tenant rights resources and community support.',
    'New luxury development displacing long-term renters on our block.',
    'Section 8 waitlist is years long; want to advocate for more vouchers.',
  ],
  'Public Safety': [
    'Speeding on our street near the elementary school crosswalk.',
    'Want more street lighting and a neighborhood watch program.',
    'Community-police forum idea — need help organizing.',
  ],
  Education: [
    'Class sizes too large; PTA needs volunteers for after-school tutoring.',
    'Library hours were cut; students need study space downtown.',
    'STEM fair for middle schoolers — looking for mentors.',
  ],
  Transit: [
    'Bus route was canceled; seniors can’t get to clinics easily.',
    'Bike lane gap on Main St feels unsafe for kids commuting.',
    'Advocating for later evening service on the 14 line.',
  ],
  Climate: [
    'Heat islands in our neighborhood — want tree planting drives.',
    'Recycling pickup inconsistent; pushing city for compost pilot.',
    'Community solar info session for renters.',
  ],
  Healthcare: [
    'Nearest clinic has 3-week wait for non-emergency visits.',
    'Mental health resources for teens — bilingual materials needed.',
    'Vaccine pop-up idea for evening workers.',
  ],
  Jobs: [
    'Youth summer job fair — need employers and resume workshops.',
    'Underemployment in our zip; skills training roundtable.',
    'Small business hiring fair at the community center.',
  ],
  Parks: [
    'Playground equipment broken; kids need a safe place to play.',
    'Weekend farmers market proposal for the empty lot.',
    'Trail cleanup and native planting day.',
  ],
  Other: [
    'Food pantry needs weekend volunteers and drivers.',
    'Neighborhood association restarting after the pandemic.',
    'Mutual aid network — coordinating rides and meals.',
  ],
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!
}

function pickManyUnique(arr: readonly string[], min: number, max: number): string[] {
  const n = min + Math.floor(Math.random() * (max - min + 1))
  const copy = [...arr]
  const out: string[] = []
  for (let i = 0; i < n && copy.length; i++) {
    const idx = Math.floor(Math.random() * copy.length)
    out.push(copy.splice(idx, 1)[0]!)
  }
  return out
}

const ZIPS = [
  '94110', '94112', '10001', '10002', '60614', '60640', '77002', '30303', '02111', '85001',
  '97205', '80202', '98101', '20001', '33139', '75201',
]

function randomZip(): string {
  return pick(ZIPS)
}

function buildRows(count: number, emailTag: string) {
  const stamp = Date.now()
  return Array.from({ length: count }, (_, i) => {
    const issue = pick(ISSUE_WEIGHTS)
    const details = DETAIL_BY_ISSUE[issue] ?? DETAIL_BY_ISSUE['Other']!
    const issue_detail = pick(details)

    return {
      name: `${pick(FIRST)} ${pick(LAST)}`,
      email: `seed.${emailTag}.${stamp}.${i}@intake.test`,
      phone: Math.random() > 0.35 ? `555${String(1000000 + i).slice(0, 7)}` : null,
      zip: randomZip(),
      issue,
      issue_detail,
      urgency: 1 + Math.floor(Math.random() * 5),
      engagement_types: pickManyUnique(ENGAGEMENTS, 1, 3),
      availability: pick(AVAILABILITIES),
      skills: pickManyUnique(SKILLS, 1, 4),
      pathway: pick(PATHWAYS),
      status: 'new' as const,
      tags: [] as string[],
    }
  })
}

async function main() {
  const count = Math.min(500, Math.max(1, Number(process.env.SEED_COUNT) || 50))
  const emailTag = (process.env.SEED_EMAIL_TAG || 'batch').replace(/[^a-zA-Z0-9._-]/g, '')
  const rows = buildRows(count, emailTag)

  if (useSupabase()) {
    const url = process.env.SUPABASE_URL
    const key = process.env.SUPABASE_ANON_KEY
    if (!url || !key) {
      console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY for USE_SUPABASE=true.')
      process.exit(1)
    }
    const supabase = createClient(url, key)
    const { data, error } = await supabase.from('residents').insert(rows).select('id')
    if (error) {
      console.error('Seed failed:', error.message)
      process.exit(1)
    }
    console.log(`Inserted ${data?.length ?? count} rows (Supabase).`)
  } else {
    const dbUrl = process.env.DATABASE_URL?.trim()
    if (!dbUrl) {
      console.error('USE_SUPABASE=false requires DATABASE_URL.')
      process.exit(1)
    }
    const pool = new pg.Pool({ connectionString: dbUrl })
    try {
      let n = 0
      for (const r of rows) {
        await pool.query(
          `INSERT INTO residents (
            name, email, phone, zip, issue, issue_detail, urgency, engagement_types,
            availability, skills, pathway, status, tags
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
          [
            r.name,
            r.email,
            r.phone,
            r.zip,
            r.issue,
            r.issue_detail,
            r.urgency,
            r.engagement_types,
            r.availability,
            r.skills,
            r.pathway,
            r.status,
            r.tags,
          ]
        )
        n++
      }
      console.log(`Inserted ${n} rows (local PostgreSQL).`)
    } finally {
      await pool.end()
    }
  }

  console.log('Open the admin residents table to verify. Emails: seed.<tag>.<timestamp>.N@intake.test')
}

main()
