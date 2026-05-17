import { useParams } from "react-router-dom";
import { RealCourseWorkspace } from "@/components/course/RealCourseWorkspace";

export default function StudentCourseDetail() {
  const { courseId, lectureId, assignmentId } = useParams<{
    courseId: string;
    lectureId?: string;
    assignmentId?: string;
  }>();

  if (!courseId) return null;

  return (
    <RealCourseWorkspace
      courseSlug={courseId}
      mode="student"
      pathBase={`/student/courses/${courseId}`}
      listBackHref="/student/courses"
      listBackLabel="← Курсы"
      lectureId={lectureId}
      assignmentId={assignmentId}
    />
  );
}
