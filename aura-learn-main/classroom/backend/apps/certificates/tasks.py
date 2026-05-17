import io

from celery import shared_task
from django.core.files.base import ContentFile
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

from apps.courses.models import Enrollment

from .models import Certificate


@shared_task
def generate_certificate_pdf(enrollment_id: str):
    enrollment = Enrollment.objects.filter(pk=enrollment_id).select_related("course", "student").first()
    if not enrollment or enrollment.status != Enrollment.Status.COMPLETED:
        return
    if Certificate.objects.filter(enrollment=enrollment).exists():
        return
    cert = Certificate.objects.create(student=enrollment.student, enrollment=enrollment)
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=letter)
    pdf.drawString(100, 750, "Certificate of Completion")
    pdf.drawString(100, 720, enrollment.course.title)
    pdf.drawString(100, 690, str(enrollment.student.full_name or enrollment.student.email))
    pdf.showPage()
    pdf.save()
    cert.pdf_file.save(f"{cert.certificate_id}.pdf", ContentFile(buffer.getvalue()), save=True)
    enrollment.certificate_issued = True
    enrollment.save(update_fields=["certificate_issued"])
