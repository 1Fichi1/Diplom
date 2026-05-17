from django.http import FileResponse
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Certificate
from .serializers import CertificateSerializer


class CertificateListView(generics.ListAPIView):
    serializer_class = CertificateSerializer

    def get_queryset(self):
        return Certificate.objects.filter(student=self.request.user).select_related(
            "enrollment", "enrollment__course"
        )


class CertificateDetailView(generics.RetrieveAPIView):
    serializer_class = CertificateSerializer

    def get_queryset(self):
        return Certificate.objects.filter(student=self.request.user)


class CertificateDownloadView(APIView):
    def get(self, request, pk):
        cert = Certificate.objects.get(pk=pk, student=request.user)
        if not cert.pdf_file:
            return Response({"detail": "Not ready"}, status=404)
        return FileResponse(cert.pdf_file.open("rb"), as_attachment=True, filename=f"{cert.certificate_id}.pdf")


class VerifyCertificateView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, certificate_id):
        cert = Certificate.objects.filter(certificate_id=certificate_id).select_related("student").first()
        if not cert:
            return Response({"valid": False}, status=404)
        return Response(
            {
                "valid": True,
                "student": str(cert.student_id),
                "issued_at": cert.issued_at,
            }
        )
