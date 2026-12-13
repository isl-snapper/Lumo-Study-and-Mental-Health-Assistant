import { NextResponse } from 'next/server';
import { listCourses, getCourse, isSelectable } from '@/lib/courses';

export const dynamic = 'force-dynamic';

export async function GET() {
  const courses = listCourses().map((c) => {
    if (!c.available) return { id: c.id, name: c.name, available: false, weeks: [] };
    const course = getCourse(c.id);
    const weeks = Object.entries(course.weeks).map(([n, topics]) => ({
      week: Number(n),
      topics,
      selectable: isSelectable(topics),
    }));
    return { id: c.id, name: c.name, available: true, weeks };
  });
  return NextResponse.json({ courses });
}
