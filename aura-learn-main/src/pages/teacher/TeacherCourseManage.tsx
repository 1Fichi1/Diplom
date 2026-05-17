import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { RealCourseWorkspace } from "@/components/course/RealCourseWorkspace";

export default function TeacherCourseManage() {
  const { courseId, lectureId, assignmentId, studentId } = useParams<{
    courseId: string;
    lectureId?: string;
    assignmentId?: string;
    studentId?: string;
  }>();
  const [slug, setSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!courseId) return;
    setLoading(true);
    void api
      .get("/api/teacher/courses/")
      .then((r) => {
        const list = asList<{ id: number | string; slug?: string }>(r.data);
        const hit = list.find((x: { id: number | string; slug?: string }) => String(x.id) === String(courseId));
        setSlug(hit?.slug ?? null);
      })
      .catch(() => {
        setSlug(null);
      })
      .finally(() => setLoading(false));
  }, [courseId]);

  if (!courseId || loading || !slug) return null;

  return (
    <RealCourseWorkspace
      courseSlug={slug}
      mode="teacher"
      pathBase={`/teacher/courses/${courseId}/manage`}
      listBackHref="/teacher/courses"
      listBackLabel="← Мои курсы"
      lectureId={lectureId}
      assignmentId={assignmentId}
      reviewStudentId={studentId}
    />
  );
}
